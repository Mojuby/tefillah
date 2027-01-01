-- Security hardening. Run AFTER 20261207000000_schema_and_rls.sql.
--
-- Safe on a project in any of these states: fresh, already migrated, or
-- migrated on top of older hand-made tables. Safe to run more than once. Runs
-- in one transaction: if anything fails, nothing is changed.
--
-- If you ever re-run the older migration, run this one again afterwards,
-- because the older one restores earlier versions of some functions.
--
-- What it does:
--   * re-applies RLS and the access rules on every app table,
--   * makes invites owner-only (new circle_invites table) and adds
--     remove_circle_member(),
--   * keeps invalid timezones out of profiles,
--   * limits how much one account can store,
--   * enforces the 14-day display name rule in the database,
--   * restricts who can hand over a circle,
--   * adds unique rules and account-deletion steps that tables created before
--     the first migration may lack.

begin;

do $$
begin
  if to_regclass('public.push_tokens') is null
     or to_regprocedure('public._remove_circle_member(uuid, uuid)') is null
     or to_regprocedure('public.send_nudge(uuid, uuid)') is null then
    raise exception 'Run 20261207000000_schema_and_rls.sql first, then run this file again. Nothing was changed.';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Owner-only invites
-- ---------------------------------------------------------------------------
-- Invite tokens used to sit on circles, which every member can read. They now
-- live in their own table that only the circle owner can read.

create table if not exists public.circle_invites (
  circle_id   uuid primary key references public.circles (id) on delete cascade,
  token       text not null unique,
  expires_at  timestamptz not null
);

-- Move existing invites across (links already shared keep working until they
-- expire), then retire the value members can read. circles.invite_token stays
-- as a column only because earlier app builds and the older migration expect it.
with moved as (
  insert into public.circle_invites (circle_id, token, expires_at)
  select id, invite_token, invite_expires_at from public.circles
  on conflict do nothing
  returning circle_id
)
update public.circles c
   set invite_token = 'retired' || replace(gen_random_uuid()::text, '-', '')
  from moved where c.id = moved.circle_id;

-- ---------------------------------------------------------------------------
-- RLS: same rules as the first migration, re-applied so the result doesn't
-- depend on which version of it was run.
-- ---------------------------------------------------------------------------

do $$
declare r record;
begin
  for r in
    select c.relname as t from pg_class c
    where c.relnamespace = 'public'::regnamespace
      and c.relname in ('profiles','prayer_sessions','goals','circles','circle_members',
                        'nudges','reminders','push_tokens','circle_invites')
  loop
    execute format('alter table public.%I enable row level security', r.t);
  end loop;
  for r in
    select tablename, policyname from pg_policies
    where schemaname = 'public'
      and tablename in ('profiles','prayer_sessions','goals','circles','circle_members',
                        'nudges','reminders','push_tokens','circle_invites')
  loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

create policy "profiles_select_own" on public.profiles for select to authenticated using (id = auth.uid());
create policy "profiles_insert_own" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "profiles_update_own" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "sessions_select_own" on public.prayer_sessions for select to authenticated using (user_id = auth.uid());
create policy "sessions_insert_own" on public.prayer_sessions for insert to authenticated with check (user_id = auth.uid());
create policy "sessions_delete_own" on public.prayer_sessions for delete to authenticated using (user_id = auth.uid());
create policy "goals_own" on public.goals for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "reminders_own" on public.reminders for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "push_tokens_own" on public.push_tokens for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "circles_select_member" on public.circles for select to authenticated using (public.is_circle_member(id));
create policy "circle_members_select_member" on public.circle_members for select to authenticated using (public.is_circle_member(circle_id));
create policy "nudges_select_involved" on public.nudges for select to authenticated
  using (from_user_id = auth.uid() or to_user_id = auth.uid());
create policy "circle_invites_select_owner" on public.circle_invites for select to authenticated
  using (exists (select 1 from public.circles c where c.id = circle_id and c.created_by = auth.uid()));

grant select on public.circle_invites to authenticated;

-- ---------------------------------------------------------------------------
-- Unique rules older tables may lack
-- ---------------------------------------------------------------------------
-- Exact repeats are removed first, keeping the earliest nudge and membership
-- and the most recently updated goal.

delete from public.nudges n using (
  select ctid, row_number() over (partition by circle_id, from_user_id, to_user_id, nudge_date order by created_at, ctid) as rn
  from public.nudges) d where n.ctid = d.ctid and d.rn > 1;
delete from public.circle_members m using (
  select ctid, row_number() over (partition by circle_id, user_id order by joined_at, ctid) as rn
  from public.circle_members) d where m.ctid = d.ctid and d.rn > 1;
delete from public.goals g using (
  select ctid, row_number() over (partition by user_id order by updated_at desc, ctid desc) as rn
  from public.goals) d where g.ctid = d.ctid and d.rn > 1;

create unique index if not exists nudges_once_a_day_key on public.nudges (circle_id, from_user_id, to_user_id, nudge_date);
create unique index if not exists circle_members_circle_user_key on public.circle_members (circle_id, user_id);
create unique index if not exists goals_user_key on public.goals (user_id);

-- ---------------------------------------------------------------------------
-- Profiles: valid timezones and the 14-day name rule
-- ---------------------------------------------------------------------------

create or replace function public.safe_timezone(p_timezone text)
returns text
language plpgsql stable set search_path = public
as $$
begin
  if p_timezone is null or char_length(p_timezone) > 64 then return 'UTC'; end if;
  perform now() at time zone p_timezone;
  return p_timezone;
exception when others then
  return 'UTC';
end;
$$;

update public.profiles set timezone = public.safe_timezone(timezone)
 where timezone is distinct from public.safe_timezone(timezone);

create or replace function public.guard_profile()
returns trigger
language plpgsql set search_path = public
as $$
begin
  -- Fall back to UTC rather than reject, so an unusual phone setting can never
  -- block a sign-up.
  new.timezone := public.safe_timezone(new.timezone);

  -- The name rule is for app users. Edits made in the dashboard have no
  -- auth.uid() and are left alone.
  if auth.uid() is null then return new; end if;

  if new.display_name is not null and (tg_op = 'INSERT' or new.display_name is distinct from old.display_name)
     and char_length(trim(new.display_name)) not between 1 and 50 then
    raise exception 'Your display name must be between 1 and 50 characters.';
  end if;

  if tg_op = 'INSERT' then
    new.display_name_updated_at := case when new.display_name is null then null else now() end;
    return new;
  end if;

  if new.display_name is not distinct from old.display_name then
    new.display_name_updated_at := old.display_name_updated_at;
    return new;
  end if;
  if old.display_name is not null and old.display_name_updated_at > now() - interval '14 days' then
    raise exception 'You can only change your display name once every 14 days.';
  end if;
  if new.display_name is null then raise exception 'Please enter a display name.'; end if;
  new.display_name_updated_at := now();
  return new;
end;
$$;

drop trigger if exists guard_profile on public.profiles;
create trigger guard_profile before insert or update on public.profiles
  for each row execute function public.guard_profile();

-- ---------------------------------------------------------------------------
-- Storage limits per account
-- ---------------------------------------------------------------------------

create index if not exists prayer_sessions_user_created_idx on public.prayer_sessions (user_id, created_at);

-- Largest row any screen in the app can produce is well under this.
create or replace function public.guard_row_size()
returns trigger
language plpgsql set search_path = public
as $$
begin
  if octet_length(new::text) > 4000 then raise exception 'That is too long to save.'; end if;
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['profiles','prayer_sessions','goals','reminders','push_tokens'] loop
    execute format('drop trigger if exists guard_row_size on public.%I', t);
    execute format('create trigger guard_row_size before insert or update on public.%I for each row execute function public.guard_row_size()', t);
  end loop;
end $$;

create or replace function public.guard_prayer_session()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  new.created_at := now();
  if new.duration not between 60 and 86400
     or new.end_time < new.start_time
     or not isfinite(new.start_time) or not isfinite(new.end_time) then
    raise exception 'This prayer session has an invalid time.';
  end if;
  perform pg_advisory_xact_lock(hashtext('prayer_sessions:' || new.user_id));
  if (select count(*) from prayer_sessions
       where user_id = new.user_id and created_at > now() - interval '24 hours') >= 100 then
    raise exception 'You have reached the limit of 100 saved sessions a day.';
  end if;
  return new;
end;
$$;

drop trigger if exists guard_prayer_session on public.prayer_sessions;
create trigger guard_prayer_session before insert on public.prayer_sessions
  for each row execute function public.guard_prayer_session();

create or replace function public.guard_reminder_count()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  perform pg_advisory_xact_lock(hashtext('reminders:' || new.user_id));
  if (select count(*) from reminders where user_id = new.user_id) >= 50 then
    raise exception 'You can have up to 50 reminders.';
  end if;
  return new;
end;
$$;

drop trigger if exists guard_reminder_count on public.reminders;
create trigger guard_reminder_count before insert on public.reminders
  for each row execute function public.guard_reminder_count();

-- Checked only when a title is set or changed, so a reminder saved earlier with a
-- longer title keeps working and can still be switched on or off.
create or replace function public.guard_reminder_title()
returns trigger
language plpgsql set search_path = public
as $$
begin
  if char_length(new.title) > 100 and (tg_op = 'INSERT' or new.title is distinct from old.title) then
    raise exception 'Reminder titles can be up to 100 characters.';
  end if;
  return new;
end;
$$;

drop trigger if exists guard_reminder_title on public.reminders;
create trigger guard_reminder_title before insert or update on public.reminders
  for each row execute function public.guard_reminder_title();

-- ---------------------------------------------------------------------------
-- Circle functions
-- ---------------------------------------------------------------------------

create or replace function public.create_circle(p_name text)
returns public.circles
language plpgsql security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_circle circles;
begin
  if v_uid is null then raise exception 'Not signed in.'; end if;
  if char_length(trim(coalesce(p_name, ''))) = 0 then raise exception 'Please enter a name for your circle.'; end if;
  if char_length(trim(p_name)) > 50 then raise exception 'Circle names can be up to 50 characters.'; end if;

  -- Serialise per-user so two quick taps can't both pass the limit check.
  perform pg_advisory_xact_lock(hashtext('circle_membership:' || v_uid));
  if (select count(*) from circle_members where user_id = v_uid) >= 5 then
    raise exception 'You can only belong to 5 circles at a time.';
  end if;

  -- Checked here too: tables made before the first migration have no unique rule.
  if exists (select 1 from circles where created_by = v_uid and name = trim(p_name)) then
    raise exception 'You already have a circle with that name.';
  end if;

  insert into circles (name, created_by, invite_token, invite_expires_at, max_members, new_owner_notified)
  values (trim(p_name), v_uid, 'retired' || new_invite_token(), now() + interval '48 hours', 10, true)
  returning * into v_circle;

  insert into circle_invites (circle_id, token, expires_at)
  values (v_circle.id, new_invite_token(), v_circle.invite_expires_at);
  insert into circle_members (circle_id, user_id) values (v_circle.id, v_uid);
  return v_circle;
end;
$$;

create or replace function public.get_circle_invite(p_token text)
returns table (circle_id uuid, name text, member_count integer, max_members integer, expired boolean)
language sql stable security definer set search_path = public
as $$
  select c.id, c.name,
         (select count(*)::int from circle_members m where m.circle_id = c.id),
         c.max_members,
         i.expires_at < now()
  from circle_invites i
  join circles c on c.id = i.circle_id
  where i.token = p_token;
$$;

create or replace function public.join_circle_with_invite(p_token text)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_circle circles;
  v_expires timestamptz;
begin
  if v_uid is null then raise exception 'Not signed in.'; end if;

  -- Lock the circle before reading the invite, so a join can't slip in with a
  -- link that is being replaced (for example while this person is being removed).
  select c.* into v_circle from circles c
   where c.id = (select circle_id from circle_invites where token = p_token) for update;
  if not found then raise exception 'Invalid or expired invite link.'; end if;
  select expires_at into v_expires from circle_invites where circle_id = v_circle.id and token = p_token;
  if not found then raise exception 'Invalid or expired invite link.'; end if;

  if exists (select 1 from circle_members where circle_id = v_circle.id and user_id = v_uid) then
    return v_circle.id;  -- already a member; just open it
  end if;

  if v_expires < now() then raise exception 'This invite link has expired.'; end if;

  perform pg_advisory_xact_lock(hashtext('circle_membership:' || v_uid));
  if (select count(*) from circle_members where user_id = v_uid) >= 5 then
    raise exception 'You can only belong to 5 circles at a time.';
  end if;
  if (select count(*) from circle_members where circle_id = v_circle.id) >= v_circle.max_members then
    raise exception 'This circle is full (max % members).', v_circle.max_members;
  end if;

  insert into circle_members (circle_id, user_id) values (v_circle.id, v_uid);
  return v_circle.id;
end;
$$;

create or replace function public.regenerate_circle_invite(p_circle_id uuid)
returns text
language plpgsql security definer set search_path = public
as $$
declare v_token text := new_invite_token();
begin
  perform 1 from circles where id = p_circle_id and created_by = auth.uid() for update;
  if not found then raise exception 'Only the circle owner can create a new invite link.'; end if;
  insert into circle_invites (circle_id, token, expires_at)
  values (p_circle_id, v_token, now() + interval '48 hours')
  on conflict (circle_id) do update set token = excluded.token, expires_at = excluded.expires_at;
  update circles set invite_expires_at = now() + interval '48 hours' where id = p_circle_id;
  return v_token;
end;
$$;

-- Owner removes someone. The invite link is replaced so they can't walk back in.
create or replace function public.remove_circle_member(p_circle_id uuid, p_user_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  perform 1 from circles where id = p_circle_id and created_by = auth.uid() for update;
  if not found then raise exception 'Only the circle owner can remove members.'; end if;
  if p_user_id = auth.uid() then raise exception 'To leave your own circle, use Leave.'; end if;
  if not exists (select 1 from circle_members where circle_id = p_circle_id and user_id = p_user_id) then
    raise exception 'They are no longer in this circle.';
  end if;
  perform public._remove_circle_member(p_circle_id, p_user_id);
  perform public.regenerate_circle_invite(p_circle_id);
end;
$$;

-- Kept for compatibility with older app builds that call it directly.
create or replace function public.transfer_circle_ownership(p_circle_id uuid, p_new_owner_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_circle_member(p_circle_id) then raise exception 'You are not a member of this circle.'; end if;
  if not exists (select 1 from circle_members where circle_id = p_circle_id and user_id = p_new_owner_id) then
    raise exception 'New owner must be a member of the circle.';
  end if;
  update circles set created_by = p_new_owner_id, new_owner_notified = false
   where id = p_circle_id and (created_by = auth.uid() or created_by is null
         or not exists (select 1 from circle_members where circle_id = p_circle_id and user_id = created_by));
  if not found then raise exception 'Only the circle owner can transfer ownership.'; end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Account deletion: erase rows explicitly, so it is complete even where an
-- older table has no "on delete cascade", and never take other people's circle
-- with it.
-- ---------------------------------------------------------------------------

-- Left over from an early setup. No version of the app in this repository calls
-- it, and it deleted circles the person owned instead of handing them over.
drop function if exists public.delete_user_account();

-- A circle outlives the person who made it. An older circles table may link to
-- its creator or owner in a way that deletes the circle with their account.
do $$
declare r record;
begin
  for r in
    select k.conname, a.attname, k.confrelid::regclass as target, t.attname as target_column
      from pg_constraint k
      join pg_attribute a on a.attrelid = k.conrelid and a.attnum = k.conkey[1]
      join pg_attribute t on t.attrelid = k.confrelid and t.attnum = k.confkey[1]
     where k.contype = 'f' and k.conrelid = 'public.circles'::regclass
       and k.confrelid in ('auth.users'::regclass, 'public.profiles'::regclass)
       and array_length(k.conkey, 1) = 1 and k.confdeltype <> 'n'
  loop
    execute format('alter table public.circles drop constraint %I', r.conname);
    execute format('alter table public.circles alter column %I drop not null', r.attname);
    execute format('alter table public.circles add constraint %I foreign key (%I) references %s (%I) on delete set null',
                   r.conname, r.attname, r.target, r.target_column);
  end loop;
end $$;

create or replace function public.delete_own_account()
returns void
language plpgsql security definer set search_path = public, auth
as $$
declare
  v_uid uuid := auth.uid();
  r record;
begin
  if v_uid is null then raise exception 'Not signed in.'; end if;

  -- Leave every circle first so ownership is handed over (or empty circles deleted).
  -- Includes circles they own without being listed as a member.
  for r in select circle_id from circle_members where user_id = v_uid
           union select id from circles where created_by = v_uid loop
    perform public._remove_circle_member(r.circle_id, v_uid);
  end loop;

  delete from public.nudges where from_user_id = v_uid or to_user_id = v_uid;
  delete from public.push_tokens where user_id = v_uid;
  delete from public.reminders where user_id = v_uid;
  delete from public.goals where user_id = v_uid;
  delete from public.prayer_sessions where user_id = v_uid;
  delete from public.profiles where id = v_uid;
  delete from auth.users where id = v_uid;
end;
$$;

-- ---------------------------------------------------------------------------
-- Function privileges (CREATE OR REPLACE keeps existing ones; set them again so
-- the result doesn't depend on what was there)
-- ---------------------------------------------------------------------------

do $$
declare f text;
begin
  foreach f in array array[
    'create_circle(text)', 'join_circle_with_invite(text)', 'regenerate_circle_invite(uuid)',
    'mark_circle_owner_notified(uuid)', 'leave_circle(uuid)', 'remove_circle_member(uuid, uuid)',
    'transfer_circle_ownership(uuid, uuid)', 'get_circle_members(uuid)', 'send_nudge(uuid, uuid)',
    'delete_own_account()'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
  foreach f in array array[
    '_remove_circle_member(uuid, uuid)', 'guard_prayer_session()', 'guard_reminder_count()'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
end $$;
grant execute on function public.get_circle_invite(text) to anon, authenticated;

commit;
