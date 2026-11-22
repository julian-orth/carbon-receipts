-- =============================================================================
-- Admin dashboard: anonymous, aggregated figures for the operator (decision 042).
--
-- * Admins are rows in private.admins. Nothing in the API can read or write that table; an
--   admin is added with SQL (docs/deploy.md).
-- * public.is_admin() tells the app whether to show the page. public.admin_dashboard() is the
--   only door to the figures, and it checks the caller itself (SECURITY DEFINER, no RLS bypass
--   anywhere else: no policy gets an "or is admin" branch).
-- * The result is aggregates only: no user id, e-mail, IP address, name or receipt content.
--   Cells that describe a small group of people (cohorts, distributions) are left out below
--   5 so nobody can be picked out of them.
-- * The demo account counts, as its own series: its logins come from the auth log (they survive
--   the regular demo reset). Its seeded receipts (a "photo" without a file) are not activity
--   and are left out everywhere.
-- =============================================================================

create table private.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table private.admins enable row level security;
revoke all on private.admins from public, anon, authenticated, service_role;

create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from private.admins where user_id = (select auth.uid()))
$$;

revoke all on function private.is_admin() from public, anon, authenticated;

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_admin()
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create function public.admin_dashboard(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  k constant integer := 5;
  tz constant text := 'Europe/Berlin';
  v_days integer := least(greatest(coalesce(p_days, 30), 7), 90);
  v_today date := (now() at time zone tz)::date;
  v_from date := (now() at time zone tz)::date - (least(greatest(coalesce(p_days, 30), 7), 90) - 1);
  v_result jsonb;
begin
  if not private.is_admin() then
    raise exception 'Not allowed' using errcode = 'insufficient_privilege';
  end if;

  with
  accounts as (
    select p.id, p.created_at,
           coalesce((au.raw_app_meta_data ->> 'demo')::boolean, false) as is_demo
    from public.profiles p
    join auth.users au on au.id = p.id
  ),
  own as (select * from accounts where not is_demo),
  -- Real receipts only: the demo's seeded ones are photos without a file.
  rcpt as (
    select r.id, r.user_id, r.status, r.source_type, r.error_code, r.ai_provider, a.is_demo,
           (r.created_at at time zone tz)::date as day
    from public.receipts r
    join accounts a on a.id = r.user_id
    where not (r.source_type = 'photo' and r.file_path is null)
  ),
  rcpt_w as (select * from rcpt where day >= v_from),
  logins as (
    select (e.created_at at time zone tz)::date as day,
           (e.payload ->> 'actor_id')::uuid as actor_id
    from auth.audit_log_entries e
    where e.payload ->> 'action' = 'login'
      and (e.created_at at time zone tz)::date >= v_from
  ),
  days as (
    select d::date as day from generate_series(v_from, v_today, interval '1 day') d
  ),
  daily as (
    select
      d.day,
      (select count(*) from own o where (o.created_at at time zone tz)::date = d.day) as new_accounts,
      (select count(distinct l.actor_id) from logins l join own o on o.id = l.actor_id
        where l.day = d.day) as active_accounts,
      (select count(*) from logins l join accounts a on a.id = l.actor_id
        where l.day = d.day and a.is_demo) as demo_logins,
      (select count(*) from rcpt_w r where r.day = d.day and r.status = 'done') as done,
      (select count(*) from rcpt_w r where r.day = d.day and r.status = 'review') as review,
      (select count(*) from rcpt_w r where r.day = d.day and r.status = 'failed') as failed,
      (select count(*) from rcpt_w r where r.day = d.day and r.status in ('pending', 'processing'))
        as in_progress,
      (select count(*) from rcpt_w r where r.day = d.day and r.is_demo) as demo_receipts,
      coalesce((select sum(u.request_count) from public.ai_usage u where u.usage_date = d.day), 0)
        as ai_requests
    from days d
  ),
  items as (
    select li.co2e_kg, li.quantity_source, li.confidence, li.reviewed, li.category_id
    from public.line_items li
    join rcpt_w r on r.id = li.receipt_id
  ),
  categories as (
    select ec.label, count(*) as n
    from items i join public.emission_categories ec on ec.id = i.category_id
    group by ec.label
  ),
  weeks as (
    select w::date as week
    from generate_series(
      date_trunc('week', v_today::timestamp) - interval '7 weeks',
      date_trunc('week', v_today::timestamp),
      interval '1 week'
    ) w
  ),
  cohorts as (
    select
      w.week,
      count(o.id) as n,
      count(o.id) filter (where exists (select 1 from rcpt r where r.user_id = o.id)) as activated
    from weeks w
    left join own o on date_trunc('week', (o.created_at at time zone tz))::date = w.week
    group by w.week
  ),
  per_account as (
    select o.id, (select count(*) from rcpt r where r.user_id = o.id) as n from own o
  ),
  buckets as (
    select b.label, b.sort, count(pa.id) as n
    from (values ('0 Belege', 1), ('1 Beleg', 2), ('2 bis 4 Belege', 3), ('5 und mehr', 4))
         as b(label, sort)
    left join per_account pa on
      case b.sort when 1 then pa.n = 0 when 2 then pa.n = 1 when 3 then pa.n between 2 and 4
                  else pa.n >= 5 end
    group by b.label, b.sort
  )
  select jsonb_build_object(
    'generated_at', now(),
    'window_days', v_days,
    'from', v_from,
    'min_group_size', k,
    'accounts', jsonb_build_object(
      'total', (select count(*) from own),
      'new', (select count(*) from own where (created_at at time zone tz)::date >= v_from),
      'active', (select count(distinct l.actor_id) from logins l join own o on o.id = l.actor_id),
      'activated', (select count(distinct r.user_id) from rcpt r join own o on o.id = r.user_id)
    ),
    'demo', jsonb_build_object(
      'logins', (select count(*) from logins l join accounts a on a.id = l.actor_id where a.is_demo)
    ),
    'analyses', jsonb_build_object(
      'photo_ok', (select count(*) from rcpt_w where source_type = 'photo' and status in ('done', 'review')),
      'photo_failed', (select count(*) from rcpt_w where source_type = 'photo' and status = 'failed'),
      'manual', (select count(*) from rcpt_w where source_type = 'manual'),
      'total', (select count(*) from rcpt_w)
    ),
    'daily', (
      select coalesce(jsonb_agg(to_jsonb(daily) order by daily.day), '[]'::jsonb) from daily
    ),
    'failure_codes', (
      select coalesce(jsonb_agg(jsonb_build_object('code', code, 'n', n) order by n desc), '[]'::jsonb)
      from (
        select coalesce(error_code, 'unknown') as code, count(*) as n
        from rcpt_w where status = 'failed' group by 1
      ) f
    ),
    'providers', (
      select coalesce(jsonb_agg(jsonb_build_object('provider', ai_provider, 'n', n) order by n desc), '[]'::jsonb)
      from (
        select ai_provider, count(*) as n from rcpt_w where ai_provider is not null group by 1
      ) p
    ),
    'provider_state', (
      select coalesce(jsonb_agg(jsonb_build_object('provider', provider, 'exhausted_until', exhausted_until)), '[]'::jsonb)
      from public.ai_provider_state where exhausted_until > now()
    ),
    'quality', jsonb_build_object(
      'items', (select count(*) from items),
      'with_co2e', (select count(*) from items where co2e_kg is not null),
      'estimated', (select count(*) from items where quantity_source = 'estimated'),
      'from_receipt', (select count(*) from items where quantity_source = 'receipt'),
      'learned', (select count(*) from items where quantity_source = 'learned'),
      'by_user', (select count(*) from items where quantity_source = 'user'),
      'low_confidence', (select count(*) from items where confidence < 0.7),
      'reviewed', (select count(*) from items where reviewed),
      'corrections_learned', (
        select count(*) from public.category_mappings
        where user_id is not null and (created_at at time zone tz)::date >= v_from
      )
    ),
    'categories', (
      select coalesce(jsonb_agg(jsonb_build_object('label', label, 'n', n) order by sort, n desc), '[]'::jsonb)
      from (
        select label, n, 0 as sort from categories where n >= k order by n desc limit 8
      ) top
    ),
    'categories_other', (
      select coalesce(sum(n), 0) from categories
      where n < k or label not in (select label from categories where n >= k order by n desc limit 8)
    ),
    'cohorts', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'week', week,
        'accounts', case when n between 1 and k - 1 then null else n end,
        'activated', case when n between 1 and k - 1 then null else activated end,
        'hidden', n between 1 and k - 1
      ) order by week), '[]'::jsonb)
      from cohorts
    ),
    'receipts_per_account', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'label', label,
        'accounts', case when n between 1 and k - 1 then null else n end,
        'hidden', n between 1 and k - 1
      ) order by sort), '[]'::jsonb)
      from buckets
    )
  ) into v_result;

  return v_result;
end;
$$;

revoke all on function public.admin_dashboard(integer) from public, anon;
grant execute on function public.admin_dashboard(integer) to authenticated;
