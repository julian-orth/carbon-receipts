-- =============================================================================
-- Admin page: the latest uploads, one row each (decision: see docs/decisions.md).
--
-- Only how the analysis went: time, result, error code, AI provider and counts. No receipt
-- or user id, no merchant, no file name, no line item text. Same door as admin_dashboard():
-- SECURITY DEFINER, and the function checks the caller itself.
-- =============================================================================

create function public.admin_recent_receipts(p_limit integer default 50)
returns table (
  created_at timestamptz,
  status public.receipt_status,
  source_type public.receipt_source,
  error_code text,
  ai_provider text,
  items integer,
  with_co2e integer,
  is_demo boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Not allowed' using errcode = 'insufficient_privilege';
  end if;

  return query
    select
      r.created_at, r.status, r.source_type, r.error_code, r.ai_provider,
      count(li.id)::integer,
      count(li.co2e_kg)::integer,
      coalesce((au.raw_app_meta_data ->> 'demo')::boolean, false)
    from public.receipts r
    join auth.users au on au.id = r.user_id
    left join public.line_items li on li.receipt_id = r.id
    -- The demo's seeded receipts are photos without a file, not uploads.
    where not (r.source_type = 'photo' and r.file_path is null)
    group by r.id, au.raw_app_meta_data
    order by r.created_at desc
    limit least(greatest(coalesce(p_limit, 50), 1), 200);
end;
$$;

revoke all on function public.admin_recent_receipts(integer) from public, anon;
grant execute on function public.admin_recent_receipts(integer) to authenticated;
