-- Secure public.v_missed_eod against the Supabase security lint
-- "Security Definer View" (lint 0010).
--
-- Why: a plain view is owned by the migration role, so any query against it
-- runs with the owner's privileges and bypasses RLS on the underlying tables
-- (app_user, department, eod_report) for every caller.
--
-- Fix: mark the view as security_invoker so it executes with the privileges of
-- the querying role (RLS applies), then restrict access to service_role only.
-- The only consumer is src/app/api/cron/eod-cutoff/route.ts, which uses the
-- service-role client, so anon/authenticated no longer need any grant.
--
-- Column list kept identical to the DEFINITION CURRENTLY LIVE in the database
-- (create or replace view cannot change column names or types). Note: the live
-- definition is the one from 001_schema.sql (current_date/current_time, Sunday
-- excluded, 18:00 cutoff) -- migration 012 was never applied to this database,
-- so re-using 012's body fails with
--   cannot change data type of view column "checked_at_utc"
--   from time with time zone to timestamp with time zone
-- Only the body stays as-is here; this migration's purpose is the security fix.

create or replace view public.v_missed_eod with (security_invoker = true) as
select
  u.id              as user_id,
  u.name,
  u.department_id,
  d.name            as department_name,
  current_date      as report_date,
  current_time      as checked_at_utc
from public.app_user u
join public.department d on u.department_id = d.id
where u.status = 'active'
  and extract(dow from current_date) != 0  -- not Sunday
  and not exists (
    select 1
    from public.eod_report e
    where e.user_id = u.id
      and e.report_date = current_date
  )
  and localtime > time '18:00';  -- after 6 PM server local time (use localtime for IST compat)

revoke all on public.v_missed_eod from anon, authenticated;
grant select on public.v_missed_eod to service_role;
