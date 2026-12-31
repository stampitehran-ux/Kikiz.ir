-- TEST DATABASE ONLY. Minimal role/auth/storage fixtures for running migrations
-- on isolated PostgreSQL 17 in CI; never run against hosted Supabase.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.jwt() returns jsonb language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb;
$$;
create function auth.uid() returns uuid language sql stable as $$
  select nullif(auth.jwt()->>'sub', '')::uuid;
$$;
grant usage on schema auth to anon, authenticated;
grant execute on function auth.jwt(), auth.uid() to anon, authenticated;
create schema storage;
create table storage.buckets (
 id text primary key, name text not null, public boolean not null,
 file_size_limit bigint, allowed_mime_types text[]
);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text);
alter table storage.objects enable row level security;
alter table storage.objects add column name text;
grant usage on schema storage to anon, authenticated;
grant select on storage.objects to anon, authenticated;
grant insert, update, delete on storage.objects to authenticated;
create function storage.allow_only_operation(expected_operation text) returns boolean
  language sql stable as $$
  select coalesce(current_setting('storage.operation', true) = expected_operation, false);
$$;
