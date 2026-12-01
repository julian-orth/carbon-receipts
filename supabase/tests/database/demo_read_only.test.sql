begin;
create extension if not exists pgtap with schema extensions;

select plan(13);

insert into auth.users (id, email, raw_app_meta_data) values
  ('dddddddd-0000-0000-0000-000000000001', 'readonly-demo@example.com', '{"demo": true}'),
  ('dddddddd-0000-0000-0000-000000000002', 'normal@example.com', '{}');

insert into public.receipts (id, user_id, source_type, status, merchant) values
  ('dddddddd-1111-0000-0000-000000000001', 'dddddddd-0000-0000-0000-000000000001', 'manual', 'review', 'REWE');
insert into public.goals (user_id, period, target_co2e_kg) values
  ('dddddddd-0000-0000-0000-000000000001', 'month', 45);

select set_config(
  'request.jwt.claims',
  '{"sub": "dddddddd-0000-0000-0000-000000000001", "role": "authenticated", "app_metadata": {"demo": true}}',
  true
);
set local role authenticated;

select results_eq(
  $$ select merchant from public.receipts $$, $$ values ('REWE') $$,
  'the demo still reads its data'
);
select throws_ok(
  $$ insert into public.receipts (source_type, file_path)
     values ('photo', 'dddddddd-0000-0000-0000-000000000001/a.jpg') $$,
  '42501', null, 'no new receipts'
);
select throws_ok(
  $$ insert into storage.objects (bucket_id, name)
     values ('receipts', 'dddddddd-0000-0000-0000-000000000001/a.jpg') $$,
  '42501', null, 'no uploads'
);
select throws_ok(
  $$ insert into public.goals (period, target_co2e_kg) values ('year', 1) $$,
  '42501', null, 'no new goals'
);
select throws_ok(
  $$ select public.create_manual_receipt('x') $$,
  '42501', null, 'no manual receipt through the function'
);
select throws_ok(
  $$ select public.start_manual_entry('dddddddd-1111-0000-0000-000000000001') $$,
  '42501', null, 'no manual takeover through the function'
);

-- Updates and deletes are filtered silently by RLS: check that nothing changed.
update public.profiles set display_name = 'defaced';
update public.receipts set merchant = 'defaced';
update public.goals set target_co2e_kg = 1;
delete from public.receipts;
delete from public.goals;

reset role;
select results_eq(
  $$ select display_name from public.profiles where id = 'dddddddd-0000-0000-0000-000000000001' $$,
  $$ values (null::text) $$,
  'the name cannot be changed'
);
select results_eq(
  $$ select merchant from public.receipts where user_id = 'dddddddd-0000-0000-0000-000000000001' $$,
  $$ values ('REWE') $$,
  'receipts can be neither changed nor deleted'
);
select results_eq(
  $$ select target_co2e_kg::integer from public.goals where user_id = 'dddddddd-0000-0000-0000-000000000001' $$,
  $$ values (45) $$,
  'goals can be neither changed nor deleted'
);

-- Everyone else is unaffected.
select set_config(
  'request.jwt.claims',
  '{"sub": "dddddddd-0000-0000-0000-000000000002", "role": "authenticated", "app_metadata": {}}',
  true
);
set local role authenticated;

select lives_ok($$ select public.create_manual_receipt('mine') $$, 'others create receipts');
select lives_ok(
  $$ insert into public.goals (period, target_co2e_kg) values ('month', 30) $$,
  'others set goals'
);
select lives_ok(
  $$ insert into storage.objects (bucket_id, name)
     values ('receipts', 'dddddddd-0000-0000-0000-000000000002/a.jpg') $$,
  'others upload'
);

reset role;
select lives_ok(
  $$ select private.reset_demo_data('dddddddd-0000-0000-0000-000000000001') $$,
  'the demo can still be reset'
);

select * from finish();
rollback;
