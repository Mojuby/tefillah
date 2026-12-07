-- Tefillah schema, Row Level Security and server-side functions.
--
-- Reconstructed from what the app code reads and writes. It is written to be
-- safe to run against an existing project (IF NOT EXISTS / CREATE OR REPLACE /
-- DROP POLICY IF EXISTS / ADD COLUMN IF NOT EXISTS). On an existing project it:
--   * adds any column the app needs that an older table is missing,
--   * removes EVERY existing policy on these 8 tables and recreates only the
--     ones below (an old permissive "allow all" policy would otherwise keep
--     the tables open, because Postgres ORs permissive policies together),
--   * drops and recreates the RPC functions so changed return types or
--     parameter names don't make CREATE OR REPLACE fail.
-- CHECK constraints inside CREATE TABLE are only applied to tables this
-- script creates. The whole script runs in one transaction: if any statement
-- fails, nothing is changed and you can fix and re-run it.
--
-- Design:
--   * Every table has RLS on. Users can only touch their own rows directly.
--   * Anything that crosses users (circles, joining, nudges, leaving, deleting
--     an account) goes through SECURITY DEFINER functions that enforce the
--     rules atomically, instead of trusting multi-step client code.
--   * Circle-mates never read each other's prayer_sessions; they only get the
--     computed "prayed today" flag from get_circle_members().

begin;

create extension if not exists pg_net with schema extensions;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id                       uuid primary key references auth.users (id) on delete cascade,
  display_name             text check (display_name is null or char_length(trim(display_name)) between 1 and 50),
  display_name_updated_at  timestamptz,
  country_code             text check (country_code is null or char_length(country_code) <= 3),
  country_name             text check (country_name is null or char_length(country_name) <= 100),
  state_name               text check (state_name is null or char_length(state_name) <= 100),
  timezone                 text not null default 'UTC' check (char_length(timezone) <= 64),
  created_at               timestamptz not null default now()
);

create table if not exists public.prayer_sessions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  start_time  timestamptz not null,
  end_time    timestamptz not null,
  duration    integer not null check (duration between 60 and 86400),
  created_at  timestamptz not null default now(),
  check (end_time >= start_time)
);
create index if not exists prayer_sessions_user_start_idx
  on public.prayer_sessions (user_id, start_time desc);

create table if not exists public.goals (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null unique references auth.users (id) on delete cascade,
  daily_minutes  integer not null check (daily_minutes between 1 and 1440),
  weekly_days    integer not null check (weekly_days between 1 and 7),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table if not exists public.circles (
  id                  uuid primary key default gen_random_uuid(),
  name                text not null check (char_length(trim(name)) between 1 and 50),
  created_by          uuid references auth.users (id) on delete set null,
  invite_token        text not null unique,
  invite_expires_at   timestamptz not null,
  max_members         integer not null default 10 check (max_members between 2 and 50),
  new_owner_notified  boolean not null default true,
  created_at          timestamptz not null default now(),
  unique (created_by, name)
);

create table if not exists public.circle_members (
  circle_id  uuid not null references public.circles (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  joined_at  timestamptz not null default now(),
  primary key (circle_id, user_id)
);
create index if not exists circle_members_user_idx on public.circle_members (user_id);

create table if not exists public.nudges (
  id            uuid primary key default gen_random_uuid(),
  circle_id     uuid not null references public.circles (id) on delete cascade,
  from_user_id  uuid not null references auth.users (id) on delete cascade,
  to_user_id    uuid not null references auth.users (id) on delete cascade,
  nudge_date    date not null,
  created_at    timestamptz not null default now(),
  unique (circle_id, from_user_id, to_user_id, nudge_date),
  check (from_user_id <> to_user_id)
);

create table if not exists public.reminders (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users (id) on delete cascade,
  title             text not null default '' check (char_length(title) <= 100),
  time              text not null check (time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  days_of_week      integer[] not null default '{}' check (days_of_week <@ array[1,2,3,4,5,6,7]),
  is_enabled        boolean not null default true,
  timezone          text not null default 'UTC',
  notification_ids  text[] not null default '{}',
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index if not exists reminders_user_idx on public.reminders (user_id);

-- Push tokens live in their own owner-only table so they are never exposed
-- to other users through a profiles read.
create table if not exists public.push_tokens (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  token       text not null,
  updated_at  timestamptz not null default now()
);

-- Older projects: add any column the app needs that an existing table lacks.
-- No-ops on a fresh project.
alter table public.profiles
  add column if not exists display_name             text,
  add column if not exists display_name_updated_at  timestamptz,
  add column if not exists country_code             text,
  add column if not exists country_name             text,
  add column if not exists state_name               text,
  add column if not exists timezone                 text not null default 'UTC',
  add column if not exists created_at               timestamptz not null default now();
alter table public.prayer_sessions
  add column if not exists created_at  timestamptz not null default now();
alter table public.goals
  add column if not exists created_at  timestamptz not null default now(),
  add column if not exists updated_at  timestamptz not null default now();
alter table public.circles
  add column if not exists created_by          uuid references auth.users (id) on delete set null,
  add column if not exists invite_token        text,
  add column if not exists invite_expires_at   timestamptz,
  add column if not exists max_members         integer not null default 10,
  add column if not exists new_owner_notified  boolean not null default true,
  add column if not exists created_at          timestamptz not null default now();
update public.circles set invite_token = replace(gen_random_uuid()::text, '-', '') where invite_token is null;
update public.circles set invite_expires_at = now() + interval '48 hours' where invite_expires_at is null;
alter table public.circles alter column invite_token set not null, alter column invite_expires_at set not null;
create unique index if not exists circles_invite_token_key on public.circles (invite_token);
alter table public.circle_members
  add column if not exists joined_at  timestamptz not null default now();
alter table public.nudges
  add column if not exists nudge_date  date not null default current_date,
  add column if not exists created_at  timestamptz not null default now();
alter table public.reminders
  add column if not exists title             text not null default '',
  add column if not exists days_of_week      integer[] not null default '{}',
  add column if not exists is_enabled        boolean not null default true,
  add column if not exists timezone          text not null default 'UTC',
  add column if not exists notification_ids  text[] not null default '{}',
  add column if not exists created_at        timestamptz not null default now(),
  add column if not exists updated_at        timestamptz not null default now();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles        enable row level security;
alter table public.prayer_sessions enable row level security;
alter table public.goals           enable row level security;
alter table public.circles         enable row level security;
alter table public.circle_members  enable row level security;
alter table public.nudges          enable row level security;
alter table public.reminders       enable row level security;
alter table public.push_tokens     enable row level security;

-- Start clean: remove every existing policy on these tables (including ones an
-- older setup created under other names), then old versions of the functions
-- below, so their signatures can change.
do $$
declare r record;
begin
  for r in
    select schemaname, tablename, policyname from pg_policies
    where schemaname = 'public'
      and tablename in ('profiles','prayer_sessions','goals','circles',
                        'circle_members','nudges','reminders','push_tokens')
  loop
    execute format('drop policy %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

drop function if exists public.is_circle_member(uuid);
drop function if exists public.create_circle(text);
drop function if exists public.get_circle_invite(text);
drop function if exists public.join_circle_with_invite(text);
drop function if exists public.regenerate_circle_invite(uuid);
drop function if exists public.mark_circle_owner_notified(uuid);
drop function if exists public._remove_circle_member(uuid, uuid);
drop function if exists public.leave_circle(uuid);
drop function if exists public.transfer_circle_ownership(uuid, uuid);
drop function if exists public.get_circle_members(uuid);
drop function if exists public.send_nudge(uuid, uuid);
drop function if exists public.delete_own_account();

-- Helper used by policies. SECURITY DEFINER so it can read circle_members
-- without recursing into circle_members' own policy.
create or replace function public.is_circle_member(p_circle_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from circle_members
    where circle_id = p_circle_id and user_id = auth.uid()
  );
$$;

-- profiles: own row only. Circle-mates' names come from get_circle_members().
drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select to authenticated using (id = auth.uid());
create policy "profiles_insert_own" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "profiles_update_own" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- prayer_sessions: own rows only; sessions are immutable once saved.
drop policy if exists "sessions_select_own" on public.prayer_sessions;
drop policy if exists "sessions_insert_own" on public.prayer_sessions;
drop policy if exists "sessions_delete_own" on public.prayer_sessions;
create policy "sessions_select_own" on public.prayer_sessions for select to authenticated using (user_id = auth.uid());
create policy "sessions_insert_own" on public.prayer_sessions for insert to authenticated with check (user_id = auth.uid());
create policy "sessions_delete_own" on public.prayer_sessions for delete to authenticated using (user_id = auth.uid());

-- goals / reminders / push_tokens: fully owner-scoped.
drop policy if exists "goals_own" on public.goals;
create policy "goals_own" on public.goals for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "reminders_own" on public.reminders;
create policy "reminders_own" on public.reminders for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "push_tokens_own" on public.push_tokens;
create policy "push_tokens_own" on public.push_tokens for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- circles: members can read. All writes go through functions below.
drop policy if exists "circles_select_member" on public.circles;
create policy "circles_select_member" on public.circles for select to authenticated using (public.is_circle_member(id));

-- circle_members: members can see who else is in their circles. Writes via functions.
drop policy if exists "circle_members_select_member" on public.circle_members;
create policy "circle_members_select_member" on public.circle_members for select to authenticated using (public.is_circle_member(circle_id));

-- nudges: sender and recipient can read. Writes via send_nudge().
drop policy if exists "nudges_select_involved" on public.nudges;
create policy "nudges_select_involved" on public.nudges for select to authenticated
  using (from_user_id = auth.uid() or to_user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Profile creation at sign-up
-- ---------------------------------------------------------------------------
-- The app used to insert the profile from the client right after signUp, but
-- with email confirmation on there is no session yet, so that insert was
-- rejected and many users have no profile. This trigger creates it instead,
-- from the metadata the app passes to auth.signUp.

create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into profiles (id, country_code, country_name, state_name, timezone)
  values (
    new.id,
    nullif(new.raw_user_meta_data ->> 'country_code', ''),
    nullif(new.raw_user_meta_data ->> 'country_name', ''),
    nullif(new.raw_user_meta_data ->> 'state_name', ''),
    coalesce(nullif(new.raw_user_meta_data ->> 'timezone', ''), 'UTC')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Circle functions
-- ---------------------------------------------------------------------------

create or replace function public.new_invite_token()
returns text
language sql volatile
as $$ select replace(gen_random_uuid()::text, '-', '') $$;  -- 122 random bits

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

  -- Serialise per-user so two quick taps can't both pass the limit check.
  perform pg_advisory_xact_lock(hashtext('circle_membership:' || v_uid));
  if (select count(*) from circle_members where user_id = v_uid) >= 5 then
    raise exception 'You can only belong to 5 circles at a time.';
  end if;

  begin
    insert into circles (name, created_by, invite_token, invite_expires_at, max_members, new_owner_notified)
    values (trim(p_name), v_uid, new_invite_token(), now() + interval '48 hours', 10, true)
    returning * into v_circle;
  exception when unique_violation then
    raise exception 'You already have a circle with that name.';
  end;

  insert into circle_members (circle_id, user_id) values (v_circle.id, v_uid);
  return v_circle;
end;
$$;

-- Invite preview. Callable signed-out so the join screen can show the name.
create or replace function public.get_circle_invite(p_token text)
returns table (circle_id uuid, name text, member_count integer, max_members integer, expired boolean)
language sql stable security definer set search_path = public
as $$
  select c.id, c.name,
         (select count(*)::int from circle_members m where m.circle_id = c.id),
         c.max_members,
         c.invite_expires_at < now()
  from circles c
  where c.invite_token = p_token;
$$;

create or replace function public.join_circle_with_invite(p_token text)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_circle circles;
begin
  if v_uid is null then raise exception 'Not signed in.'; end if;

  select * into v_circle from circles where invite_token = p_token for update;
  if not found then raise exception 'Invalid or expired invite link.'; end if;

  if exists (select 1 from circle_members where circle_id = v_circle.id and user_id = v_uid) then
    return v_circle.id;  -- already a member; just open it
  end if;

  if v_circle.invite_expires_at < now() then raise exception 'This invite link has expired.'; end if;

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
  update circles
     set invite_token = v_token, invite_expires_at = now() + interval '48 hours'
   where id = p_circle_id and created_by = auth.uid();
  if not found then raise exception 'Only the circle owner can create a new invite link.'; end if;
  return v_token;
end;
$$;

create or replace function public.mark_circle_owner_notified(p_circle_id uuid)
returns void
language sql security definer set search_path = public
as $$
  update circles set new_owner_notified = true
  where id = p_circle_id and created_by = auth.uid();
$$;

-- Internal: remove a user from a circle, handing ownership to the
-- longest-standing member or deleting the circle when it becomes empty.
create or replace function public._remove_circle_member(p_circle_id uuid, p_user_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_owner uuid;
  v_next uuid;
begin
  select created_by into v_owner from circles where id = p_circle_id for update;
  if not found then return; end if;

  delete from nudges
   where circle_id = p_circle_id and (from_user_id = p_user_id or to_user_id = p_user_id);
  delete from circle_members where circle_id = p_circle_id and user_id = p_user_id;

  select user_id into v_next from circle_members
   where circle_id = p_circle_id order by joined_at asc limit 1;

  if v_next is null then
    delete from circles where id = p_circle_id;
  elsif v_owner is null or v_owner = p_user_id then
    update circles set created_by = v_next, new_owner_notified = false where id = p_circle_id;
  end if;
end;
$$;
revoke all on function public._remove_circle_member(uuid, uuid) from public, anon, authenticated;

create or replace function public.leave_circle(p_circle_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_circle_member(p_circle_id) then raise exception 'You are not a member of this circle.'; end if;
  perform public._remove_circle_member(p_circle_id, auth.uid());
end;
$$;

-- Kept for compatibility with older app builds that call it directly.
create or replace function public.transfer_circle_ownership(p_circle_id uuid, p_new_owner_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not exists (select 1 from circle_members where circle_id = p_circle_id and user_id = p_new_owner_id) then
    raise exception 'New owner must be a member of the circle.';
  end if;
  update circles set created_by = p_new_owner_id, new_owner_notified = false
   where id = p_circle_id and (created_by = auth.uid() or created_by is null
         or not exists (select 1 from circle_members where circle_id = p_circle_id and user_id = created_by));
  if not found then raise exception 'Only the circle owner can transfer ownership.'; end if;
end;
$$;

-- Members with only the minimal shared status (privacy principle).
create or replace function public.get_circle_members(p_circle_id uuid)
returns table (
  user_id uuid,
  joined_at timestamptz,
  display_name text,
  timezone text,
  prayed_today boolean,
  nudged_today boolean
)
language sql stable security definer set search_path = public
as $$
  select m.user_id,
         m.joined_at,
         p.display_name,
         coalesce(p.timezone, 'UTC'),
         exists (
           select 1 from prayer_sessions s
            where s.user_id = m.user_id
              and (s.start_time at time zone coalesce(p.timezone, 'UTC'))::date
                  = (now() at time zone coalesce(p.timezone, 'UTC'))::date
         ),
         exists (
           select 1 from nudges n
            where n.circle_id = p_circle_id
              and n.from_user_id = auth.uid()
              and n.to_user_id = m.user_id
              and n.nudge_date = (now() at time zone coalesce(p.timezone, 'UTC'))::date
         )
    from circle_members m
    left join profiles p on p.id = m.user_id
   where m.circle_id = p_circle_id
     and public.is_circle_member(p_circle_id)
   order by m.joined_at;
$$;

-- ---------------------------------------------------------------------------
-- Nudges (+ push notification)
-- ---------------------------------------------------------------------------

create or replace function public.send_nudge(p_circle_id uuid, p_to_user_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_tz text;
  v_today date;
begin
  if v_uid is null then raise exception 'Not signed in.'; end if;
  if p_to_user_id = v_uid then raise exception 'You cannot nudge yourself.'; end if;
  if not exists (select 1 from circle_members where circle_id = p_circle_id and user_id = v_uid)
     or not exists (select 1 from circle_members where circle_id = p_circle_id and user_id = p_to_user_id) then
    raise exception 'You can only nudge members of your circle.';
  end if;

  select coalesce(timezone, 'UTC') into v_tz from profiles where id = p_to_user_id;
  v_tz := coalesce(v_tz, 'UTC');
  v_today := (now() at time zone v_tz)::date;

  if exists (select 1 from prayer_sessions
              where user_id = p_to_user_id
                and (start_time at time zone v_tz)::date = v_today) then
    raise exception 'They have already prayed today.';
  end if;

  -- Unique constraint enforces one nudge per sender/recipient/circle/day.
  -- The client maps SQLSTATE 23505 to "already nudged".
  insert into nudges (circle_id, from_user_id, to_user_id, nudge_date)
  values (p_circle_id, v_uid, p_to_user_id, v_today);
end;
$$;

-- Sends the push via Expo's push service. Failures are swallowed so a push
-- problem never blocks the nudge itself. Inspect net._http_response to debug.
create or replace function public.notify_nudge()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_token text;
  v_sender text;
  v_circle text;
begin
  select token into v_token from push_tokens where user_id = new.to_user_id;
  if v_token is null then return new; end if;

  select display_name into v_sender from profiles where id = new.from_user_id;
  select name into v_circle from circles where id = new.circle_id;

  begin
    perform net.http_post(
      url     := 'https://exp.host/--/api/v2/push/send',
      headers := jsonb_build_object('Content-Type', 'application/json', 'Accept', 'application/json'),
      body    := jsonb_build_object(
        'to',    v_token,
        'title', 'A gentle nudge 🙏',
        'body',  coalesce(split_part(v_sender, ' ', 1), 'Someone') || ' from ' || coalesce(v_circle, 'your circle')
                   || ' is praying for you. Take a moment with God today.',
        'sound', 'default',
        'data',  jsonb_build_object('type', 'nudge', 'circleId', new.circle_id)
      )
    );
  exception when others then
    raise warning 'notify_nudge failed: %', sqlerrm;
  end;
  return new;
end;
$$;

drop trigger if exists on_nudge_created on public.nudges;
create trigger on_nudge_created
  after insert on public.nudges
  for each row execute function public.notify_nudge();

-- ---------------------------------------------------------------------------
-- Account deletion (required by Google Play for apps with sign-up)
-- ---------------------------------------------------------------------------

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
  for r in select circle_id from circle_members where user_id = v_uid loop
    perform public._remove_circle_member(r.circle_id, v_uid);
  end loop;

  -- Cascades to profiles, prayer_sessions, goals, reminders, nudges, push_tokens.
  delete from auth.users where id = v_uid;
end;
$$;

-- ---------------------------------------------------------------------------
-- Function privileges
-- ---------------------------------------------------------------------------

revoke all on function public.handle_new_user()  from public, anon, authenticated;
revoke all on function public.notify_nudge()      from public, anon, authenticated;
revoke execute on function public.create_circle(text)                  from public, anon;
revoke execute on function public.join_circle_with_invite(text)        from public, anon;
revoke execute on function public.regenerate_circle_invite(uuid)       from public, anon;
revoke execute on function public.mark_circle_owner_notified(uuid)     from public, anon;
revoke execute on function public.leave_circle(uuid)                   from public, anon;
revoke execute on function public.transfer_circle_ownership(uuid, uuid) from public, anon;
revoke execute on function public.get_circle_members(uuid)             from public, anon;
revoke execute on function public.send_nudge(uuid, uuid)               from public, anon;
revoke execute on function public.delete_own_account()                 from public, anon;

grant execute on function public.create_circle(text)                   to authenticated;
grant execute on function public.join_circle_with_invite(text)         to authenticated;
grant execute on function public.regenerate_circle_invite(uuid)        to authenticated;
grant execute on function public.mark_circle_owner_notified(uuid)      to authenticated;
grant execute on function public.leave_circle(uuid)                    to authenticated;
grant execute on function public.transfer_circle_ownership(uuid, uuid) to authenticated;
grant execute on function public.get_circle_members(uuid)              to authenticated;
grant execute on function public.send_nudge(uuid, uuid)                to authenticated;
grant execute on function public.delete_own_account()                  to authenticated;
grant execute on function public.get_circle_invite(text)               to anon, authenticated;

commit;
