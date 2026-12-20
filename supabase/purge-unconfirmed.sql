-- Curatores accounts: deletes sign-ups whose email was never confirmed, once an hour.
-- Run once in the SQL Editor after schema.sql. If it says pg_cron is missing, first turn it
-- on under Database → Extensions (search "pg_cron"), then run this again.
--
-- Why: an unconfirmed sign-up holds its username, and its email address can't be used for a
-- fresh sign-up (Supabase only re-sends the link). Clearing them after a day frees both, so
-- nobody can hold someone else's email or a username for long. Their profile goes with them.

create extension if not exists pg_cron;

select cron.schedule(
  'curatores-purge-unconfirmed',
  '17 * * * *',
  $$ delete from auth.users
     where email_confirmed_at is null
       and created_at < now() - interval '24 hours' $$
);
