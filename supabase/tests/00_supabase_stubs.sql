-- Minimal stand-ins for the Supabase auth/net schemas so the migration can be
-- smoke-tested on plain Postgres. Used by scripts/test-db.sh. Not for production.
create role anon; create role authenticated; create role service_role;
create schema auth; create schema extensions; create schema net;
create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create table net.calls (url text, body jsonb);
create function net.http_post(url text, body jsonb, params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 5000) returns bigint language sql as $$ insert into net.calls values (url, body); select 1::bigint $$;
grant usage on schema public, auth, net to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
grant all on net.calls to authenticated;
