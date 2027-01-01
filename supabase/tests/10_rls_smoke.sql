-- Behavioural smoke test of RLS and the circle/nudge/account functions.
-- Run with scripts/test-db.sh; read the NOTICE lines ("ok ...") and results.
\set ON_ERROR_STOP 1
grant all on all tables in schema public to anon, authenticated;
insert into auth.users (id, email, raw_user_meta_data) values
 ('00000000-0000-0000-0000-00000000000a','a@x','{"country_code":"NG","country_name":"Nigeria","state_name":"Lagos","timezone":"Africa/Lagos"}'),
 ('00000000-0000-0000-0000-00000000000b','b@x','{}'),
 ('00000000-0000-0000-0000-00000000000c','c@x','{}');
select id, timezone, country_name from profiles order by id;
insert into push_tokens values ('00000000-0000-0000-0000-00000000000b','ExponentPushToken[b]', now());
update profiles set display_name='Alice Smith' where id='00000000-0000-0000-0000-00000000000a';

set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a',false);
create temp table v as select * from create_circle('Morning prayer');
update v set invite_token = (select token from circle_invites);
select name, created_by = auth.uid() as owner, length(invite_token) from v;
-- B joins
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000b',false);
select count(*) as b_sees_profiles from profiles;  -- only own: 1
select count(*) as b_sees_circles_before from circles; -- 0
select * from get_circle_invite((select invite_token from v));
select join_circle_with_invite((select invite_token from v)) is not null as joined;
select join_circle_with_invite((select invite_token from v)) is not null as rejoin_ok;
select count(*) as b_sees_circles_after from circles;
-- direct insert must fail
do $$ begin insert into circle_members(circle_id,user_id) values ((select id from circles limit 1), '00000000-0000-0000-0000-00000000000c'); raise notice 'BAD: direct insert allowed'; exception when others then raise notice 'ok direct insert blocked: %', sqlerrm; end $$;
-- B saves a session; A nudges B?  B prays first:
insert into prayer_sessions(user_id,start_time,end_time,duration) values (auth.uid(), now()-interval '5 min', now(), 300);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a',false);
select count(*) as a_sees_b_sessions from prayer_sessions; -- 0
select display_name, prayed_today, nudged_today from get_circle_members((select id from v)) order by joined_at;
do $$ begin perform send_nudge((select id from circles limit 1), '00000000-0000-0000-0000-00000000000b'); raise notice 'BAD nudge after prayer'; exception when others then raise notice 'ok: %', sqlerrm; end $$;
reset role;
delete from prayer_sessions;
set role authenticated;
select send_nudge((select id from v), '00000000-0000-0000-0000-00000000000b');
do $$ begin perform send_nudge((select id from circles limit 1), '00000000-0000-0000-0000-00000000000b'); exception when unique_violation then raise notice 'ok duplicate nudge -> 23505'; end $$;
select nudged_today from get_circle_members((select id from v)) where user_id='00000000-0000-0000-0000-00000000000b';
reset role;
select url, body->>'to' as to, body->>'body' as body from net.calls;
set role authenticated;
-- C (non member) cannot see members / nudge
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000c',false);
select count(*) as c_members_visible from get_circle_members((select id from v));
do $$ begin perform send_nudge((select id from circles limit 1), '00000000-0000-0000-0000-00000000000b'); exception when others then raise notice 'ok c blocked: %', sqlerrm; end $$;
do $$ begin perform regenerate_circle_invite((select id from circles limit 1)); exception when others then raise notice 'ok c cannot regen: %', sqlerrm; end $$;
-- A deletes account -> ownership passes to B
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a',false);
select delete_own_account();
reset role;
select count(*) as a_left from auth.users where id='00000000-0000-0000-0000-00000000000a';
select created_by, new_owner_notified from circles;
select count(*) from profiles;
-- B leaves -> circle deleted
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000b',false);
select leave_circle((select id from v));
reset role;
select count(*) as circles_left from circles;
-- anon cannot call create_circle
set role anon;
do $$ begin perform create_circle('x'); exception when others then raise notice 'ok anon blocked: %', sqlerrm; end $$;
select count(*) from get_circle_invite('nope');
