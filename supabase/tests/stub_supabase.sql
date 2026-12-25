-- The parts of Supabase the migrations rely on, for running the tests on plain Postgres.
create role anon nologin; create role authenticated nologin;
create schema auth;
create table auth.users (id uuid primary key, email text unique, email_confirmed_at timestamptz, created_at timestamptz default now(),
  last_sign_in_at timestamptz, banned_until timestamptz, raw_app_meta_data jsonb);
create table auth.sessions (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users (id) on delete cascade);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated;
grant usage on schema public to anon, authenticated;
-- Supabase opens new tables and functions to the API roles by default; the migrations must close them.
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;
-- Extensions that plain Postgres lacks. run.sh skips the "create extension" lines, and nothing is really sent.
create schema net; create schema vault; create schema cron;
create table net._http_response (id bigint, status_code integer);
create table net.sent (id bigint generated always as identity, url text, body jsonb, headers jsonb);
create function net.http_post(url text, body jsonb default '{}', params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds integer default 2000)
  returns bigint language sql as $$ insert into net.sent (url, body, headers) values (url, body, headers) returning id $$;
create table vault.decrypted_secrets (name text, decrypted_secret text);
create function cron.schedule(job_name text, schedule text, command text) returns bigint language sql as $$ select 1::bigint $$;
