-- Curatores accounts: run this once in the Supabase dashboard (SQL Editor → New query → Run).
--
-- Supabase Auth keeps each account's email and password (hashed); this file adds:
--   profiles  one row per account: its username
--   progress  one row per account and chapter: the parts done and the scores
-- Row-level security lets each signed-in person read and write only their own rows.
-- Afterwards, also run purge-unconfirmed.sql (it needs the pg_cron extension).

create extension if not exists citext with schema extensions;

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  -- citext: "Livia" and "livia" are the same username
  username extensions.citext not null unique
    constraint username_format check (username::text ~ '^[A-Za-z0-9_]{3,20}$'),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Each person reads their own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

-- A new account's profile is made from the username given on the sign-up form.
-- If the username is already taken, the unique constraint stops the whole sign-up.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, username)
  values (new.id, new.raw_user_meta_data ->> 'username');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- The sign-up form asks whether a username is free. It answers true or false, nothing more.
create function public.username_available(name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1 from public.profiles where username = name::extensions.citext
  );
$$;

revoke all on function public.username_available(text) from public;
grant execute on function public.username_available(text) to anon, authenticated;

-- ---------------------------------------------------------------- progress
create table public.progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  chapter text not null constraint chapter_format check (chapter ~ '^capitulum-[1-9]$'),
  -- a handful of true/false parts; the size cap stops anyone storing anything else here
  parts jsonb not null default '{}'::jsonb
    constraint parts_object check (jsonb_typeof(parts) = 'object' and octet_length(parts::text) <= 512),
  quiz_best smallint constraint quiz_best_range check (quiz_best between 0 and 1000),
  pretest smallint constraint pretest_range check (pretest between 0 and 1000),
  updated_at timestamptz not null default now(),
  primary key (user_id, chapter)
);

alter table public.progress enable row level security;

create policy "Each person reads their own progress"
  on public.progress for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Each person adds their own progress"
  on public.progress for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Each person updates their own progress"
  on public.progress for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
