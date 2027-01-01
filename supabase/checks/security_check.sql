-- Read-only health check. Paste into the Supabase SQL editor and Run, after both
-- migrations. Every row should say OK.
with expected_tables(t) as (values ('profiles'),('prayer_sessions'),('goals'),('circles'),('circle_members'),('nudges'),('reminders'),('push_tokens'),('circle_invites')),
expected_policies(p) as (values ('profiles_select_own'),('profiles_insert_own'),('profiles_update_own'),('sessions_select_own'),('sessions_insert_own'),('sessions_delete_own'),('goals_own'),('reminders_own'),('push_tokens_own'),('circles_select_member'),('circle_members_select_member'),('nudges_select_involved'),('circle_invites_select_owner')),
private_functions(f) as (values ('create_circle'),('join_circle_with_invite'),('regenerate_circle_invite'),('mark_circle_owner_notified'),('leave_circle'),('remove_circle_member'),('transfer_circle_ownership'),('get_circle_members'),('send_nudge'),('delete_own_account'),('_remove_circle_member')),
known_functions(f) as (select f from private_functions union all values ('is_circle_member'),('get_circle_invite'),('handle_new_user'),('notify_nudge'),('guard_prayer_session'),('guard_reminder_count'),
  ('rls_auto_enable')),  -- Supabase's own: switches RLS on for new tables
pub as (select c.oid, c.relname::text as name, c.relkind, c.relrowsecurity from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind in ('r','p','v','m')),
uniq as (select p.name, (select array_agg(a.attname::text order by a.attname::text) from pg_attribute a where a.attrelid = i.indrelid and a.attnum = any (i.indkey::int2[])) as cols
  from pg_index i join pub p on p.oid = i.indrelid where i.indisunique and i.indisvalid and i.indpred is null),
need_uniq(t, cols) as (values ('nudges', array['circle_id','from_user_id','nudge_date','to_user_id']),('goals', array['user_id']),('circle_members', array['circle_id','user_id']),('push_tokens', array['user_id'])),
need_trigger(t, g) as (values ('profiles','guard_profile'),('profiles','guard_row_size'),('prayer_sessions','guard_prayer_session'),('prayer_sessions','guard_row_size'),('goals','guard_row_size'),('reminders','guard_reminder_count'),('reminders','guard_reminder_title'),('reminders','guard_row_size'),('push_tokens','guard_row_size')),
results(n, item, problem) as (
  select 1, 'Private table is locked: ' || t, case when p.oid is null then 'table is missing' when not p.relrowsecurity then 'RLS IS OFF, data is open' end from expected_tables left join pub p on p.name = t
  union all select 2, 'Access rule is installed: ' || p, case when not exists (select 1 from pg_policies where schemaname='public' and policyname = p) then 'missing' end from expected_policies
  union all select 3, 'No leftover access rules', (select string_agg(tablename || '.' || policyname, ', ') from pg_policies where schemaname='public' and policyname not in (select p from expected_policies))
  union all select 4, 'No other unlocked tables', (select string_agg(name, ', ') from pub where relkind in ('r','p') and not relrowsecurity and name not in (select t from expected_tables))
  union all select 5, 'No views that could bypass the locks', (select string_agg(name, ', ') from pub where relkind in ('v','m'))
  union all select 6, 'Signed-out visitors cannot run private functions', (select string_agg(p.proname, ', ') from pg_proc p where p.pronamespace='public'::regnamespace and p.proname in (select f from private_functions) and has_function_privilege('anon', p.oid, 'execute'))
  union all select 7, 'No unexpected high-privilege functions', (select string_agg(p.proname, ', ') from pg_proc p where p.pronamespace='public'::regnamespace and p.prosecdef and p.proname not in (select f from known_functions))
  union all select 8, 'No-duplicates rule: ' || t, case when not exists (select 1 from uniq u where u.name = t and u.cols = n.cols) then 'missing' end from need_uniq n
  union all select 9, 'Limit is installed: ' || t || '.' || g, case when not exists (select 1 from pg_trigger x join pub p on p.oid = x.tgrelid where p.name = t and x.tgname = g and x.tgenabled <> 'D') then 'missing' end from need_trigger
  union all select 10, 'Invite links are hidden from members', case when exists (select 1 from public.circles where invite_token not like 'retired%') then 'run the security update again' end
  union all select 11, 'Deleting an account never deletes a shared circle', (select string_agg(k.conname, ', ') from pg_constraint k join pub p on p.oid = k.conrelid where p.name = 'circles' and k.contype = 'f' and k.confrelid in ('auth.users'::regclass, 'public.profiles'::regclass) and k.confdeltype <> 'n')
)
select case when problem is null then 'OK' else 'PROBLEM' end as status, item, problem from results order by (problem is null), n, item;
