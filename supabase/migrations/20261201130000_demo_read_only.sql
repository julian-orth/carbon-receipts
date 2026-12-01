-- =============================================================================
-- The shared demo account is read-only (decision 053). Its password is public, so
-- anything it may write, every visitor may write – and every other visitor sees.
--
-- Restrictive policies are AND-ed with the existing "own rows" policies, so they
-- only ever take rights away. The two SECURITY DEFINER functions bypass RLS and
-- check themselves. reset_demo_data() runs as the owner and is unaffected.
-- app_metadata is admin-only: a user cannot remove the flag.
-- =============================================================================

do $$
declare
  v_not_demo constant text := '((select auth.jwt()) -> ''app_metadata'' ->> ''demo'') is distinct from ''true''';
  v_table text;
begin
  foreach v_table in array array[
    'public.profiles', 'public.receipts', 'public.line_items', 'public.goals',
    'public.category_mappings', 'storage.objects'
  ] loop
    execute format(
      'create policy "demo is read-only: insert" on %s as restrictive for insert to authenticated with check (%s)',
      v_table, v_not_demo);
    execute format(
      'create policy "demo is read-only: update" on %s as restrictive for update to authenticated using (%s)',
      v_table, v_not_demo);
    execute format(
      'create policy "demo is read-only: delete" on %s as restrictive for delete to authenticated using (%s)',
      v_table, v_not_demo);
  end loop;
end;
$$;

create or replace function public.create_manual_receipt(
  p_merchant text default null,
  p_purchased_at date default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_id uuid;
begin
  if v_user_id is null then
    raise exception 'Not authenticated' using errcode = 'insufficient_privilege';
  end if;
  if (auth.jwt() -> 'app_metadata' ->> 'demo') = 'true' then
    raise exception 'The demo account is read-only' using errcode = 'insufficient_privilege';
  end if;

  insert into public.receipts (user_id, source_type, status, merchant, purchased_at)
  values (v_user_id, 'manual', 'review', nullif(btrim(p_merchant), ''), p_purchased_at)
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.start_manual_entry(p_receipt_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (auth.jwt() -> 'app_metadata' ->> 'demo') = 'true' then
    raise exception 'The demo account is read-only' using errcode = 'insufficient_privilege';
  end if;

  update public.receipts
  set status = 'review', error = null, error_code = null, notes = '{}', processing_step = null
  where id = p_receipt_id
    and user_id = auth.uid()
    and status = 'failed';

  if not found then
    raise exception 'Receipt % is not a failed receipt of the caller', p_receipt_id
      using errcode = 'check_violation';
  end if;
end;
$$;
