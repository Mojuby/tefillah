-- Checks for 20270101000000_security_hardening.sql. Every check raises on
-- failure, so scripts/test-db.sh exits non-zero. Runs after 10_rls_smoke.sql.
\set ON_ERROR_STOP 1
\set QUIET 1
grant all on all tables in schema public to anon, authenticated;
truncate auth.users cascade;
truncate profiles, prayer_sessions, goals, circles, circle_members, nudges, reminders, push_tokens, circle_invites;
insert into auth.users (id, email) values
 ('00000000-0000-0000-0000-00000000000a','a@x'), ('00000000-0000-0000-0000-00000000000b','b@x'),
 ('00000000-0000-0000-0000-00000000000c','c@x');
insert into auth.users (id, email, raw_user_meta_data) values
 ('00000000-0000-0000-0000-00000000000d','d@x','{"timezone":"Not/AZone"}');

create or replace function pg_temp.be(p text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000' || p, false) $$;
create or replace function pg_temp.ok(p boolean, what text) returns void language plpgsql as $$
  begin if p is not true then raise exception 'FAILED: %', what; end if; raise notice 'ok %', what; end $$;
create or replace function pg_temp.blocked(p_sql text, p_like text, what text) returns void language plpgsql as $$
  begin
    begin execute p_sql; exception when others then
      if sqlerrm not ilike p_like then raise exception 'FAILED: % (wrong error: %)', what, sqlerrm; end if;
      raise notice 'ok %', what; return;
    end;
    raise exception 'FAILED: % (was allowed)', what;
  end $$;
create temp table v (circle uuid, token text); grant all on v to public;

select pg_temp.ok((select timezone = 'UTC' from profiles where id::text like '%d'), 'bad timezone at sign-up becomes UTC');
set role authenticated;

-- invites
select pg_temp.be('a');
insert into v(circle) select id from create_circle('Morning');
update v set token = (select token from circle_invites);
select pg_temp.ok((select token ~ '^[a-f0-9]{32}$' from v), 'owner reads the invite');
select pg_temp.be('b');
select pg_temp.ok((select not expired from get_circle_invite((select token from v))), 'invite preview works');
select join_circle_with_invite((select token from v));
select pg_temp.ok((select count(*) = 0 from circle_invites), 'member cannot read the invite');
select pg_temp.ok((select invite_token like 'retired%' from circles), 'circle row holds no usable invite');
select pg_temp.blocked($q$select join_circle_with_invite((select invite_token from circles))$q$, '%Invalid%', 'retired value does not work as an invite');
select pg_temp.blocked($q$select regenerate_circle_invite((select circle from v))$q$, '%Only the circle owner%', 'member cannot make a new invite');
select pg_temp.blocked($q$select remove_circle_member((select circle from v), '00000000-0000-0000-0000-00000000000a')$q$, '%Only the circle owner%', 'member cannot remove people');
select pg_temp.blocked($q$insert into circle_invites values ((select circle from v), 'mine', now())$q$, '%row-level security%', 'invites cannot be written directly');

-- timezone
update profiles set timezone = 'not/real';
select pg_temp.be('a');
select pg_temp.ok((select count(*) = 2 from get_circle_members((select circle from v))), 'circle still opens after a bad timezone');

-- remove
select pg_temp.blocked($q$select remove_circle_member((select circle from v), auth.uid())$q$, '%use Leave%', 'owner cannot remove themselves');
select remove_circle_member((select circle from v), '00000000-0000-0000-0000-00000000000b');
select pg_temp.ok((select count(*) = 1 from circle_members), 'owner removes a member');
select pg_temp.be('b');
select pg_temp.ok((select count(*) = 0 from circles), 'removed member no longer sees the circle');
select pg_temp.blocked($q$select join_circle_with_invite((select token from v))$q$, '%Invalid%', 'removed member cannot reuse the old link');

-- ownership
reset role; insert into circle_members select circle, '00000000-0000-0000-0000-00000000000b' from v; update circles set created_by = null; set role authenticated;
select pg_temp.be('c');
select pg_temp.blocked($q$select transfer_circle_ownership((select circle from v), '00000000-0000-0000-0000-00000000000b')$q$, '%not a member%', 'outsider cannot hand over a circle');
select pg_temp.be('a');
select transfer_circle_ownership((select circle from v), auth.uid());
select pg_temp.ok((select created_by = auth.uid() from circles), 'member can claim an ownerless circle');

-- display name
select pg_temp.be('b');
update profiles set display_name = 'One';
select pg_temp.blocked($q$update profiles set display_name = 'Two'$q$, '%14 days%', 'name locks for 14 days');
update profiles set display_name_updated_at = null, country_name = 'Ghana';
select pg_temp.ok((select display_name_updated_at is not null and country_name = 'Ghana' from profiles), 'name clock cannot be reset; location still saves');
reset role; select set_config('request.jwt.claim.sub', '', false);
update profiles set display_name_updated_at = now() - interval '15 days' where display_name = 'One';
set role authenticated; select pg_temp.be('b');
update profiles set display_name = 'Two';
select pg_temp.ok((select display_name = 'Two' from profiles), 'name can change after 14 days');
select pg_temp.be('c');
select pg_temp.blocked($q$update profiles set display_name = repeat('x', 51)$q$, '%', 'long name rejected');

-- limits
insert into prayer_sessions (user_id, start_time, end_time, duration, created_at) select auth.uid(), now() - interval '10 min', now(), 600, '2000-01-01' from generate_series(1, 100);
select pg_temp.blocked($q$insert into prayer_sessions (user_id, start_time, end_time, duration) values (auth.uid(), now() - interval '10 min', now(), 600)$q$, '%limit of 100%', 'session 101 in a day rejected');
select pg_temp.be('a');
select pg_temp.blocked($q$insert into prayer_sessions (user_id, start_time, end_time, duration) select auth.uid(), now() - interval '10 min', now(), 600 from generate_series(1, 101)$q$, '%limit of 100%', 'bulk insert cannot pass the limit');
insert into prayer_sessions (user_id, start_time, end_time, duration) values (auth.uid(), now() - interval '10 min', now(), 600);
insert into reminders (user_id, time) select auth.uid(), '08:00' from generate_series(1, 50);
select pg_temp.blocked($q$insert into reminders (user_id, time) values (auth.uid(), '08:00')$q$, '%50 reminders%', 'reminder 51 rejected');
select pg_temp.blocked($q$update reminders set timezone = repeat('x', 5000)$q$, '%too long%', 'oversized reminder rejected');

select pg_temp.blocked($q$update reminders set title = repeat('x', 101)$q$, '%', 'long reminder title rejected');
reset role;
alter table reminders drop constraint if exists reminders_title_check;
alter table reminders disable trigger guard_reminder_title;
update reminders set title = repeat('x', 150);
alter table reminders enable trigger guard_reminder_title;
set role authenticated;
update reminders set is_enabled = false;
select pg_temp.ok((select bool_and(not is_enabled and length(title) = 150) from reminders), 'older long-titled reminder can still be changed');
select pg_temp.blocked($q$update reminders set title = repeat('y', 101)$q$, '%up to 100%', 'new long title rejected');

-- nudge once a day, and account deletion
select pg_temp.be('b');
select pg_temp.blocked($q$insert into nudges (circle_id, from_user_id, to_user_id, nudge_date) values ((select circle from v), auth.uid(), '00000000-0000-0000-0000-00000000000a', current_date)$q$, '%row-level security%', 'nudges cannot be written directly');
select pg_temp.be('a');
select send_nudge((select circle from v), '00000000-0000-0000-0000-00000000000b');
select pg_temp.blocked($q$select send_nudge((select circle from v), '00000000-0000-0000-0000-00000000000b')$q$, '%duplicate key%', 'second nudge in a day rejected');
insert into goals (user_id, daily_minutes, weekly_days) values (auth.uid(), 10, 5);
select delete_own_account();
reset role;
select pg_temp.ok((select (select count(*) from profiles where id::text like '%a') + (select count(*) from goals) + (select count(*) from reminders) + (select count(*) from nudges)
  + (select count(*) from prayer_sessions where user_id::text like '%a') + (select count(*) from auth.users where id::text like '%a') = 0), 'account deletion erases everything');
select pg_temp.ok((select created_by::text like '%b' from circles), 'deleting the owner''s account hands the circle over');
set role anon;
select pg_temp.blocked($q$select remove_circle_member(gen_random_uuid(), gen_random_uuid())$q$, '%permission denied%', 'signed-out visitors cannot remove members');
reset role;
\echo hardening checks passed
