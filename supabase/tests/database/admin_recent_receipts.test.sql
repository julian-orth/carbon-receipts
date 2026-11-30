begin;
create extension if not exists pgtap with schema extensions;

select plan(5);

insert into auth.users (id, email, encrypted_password) values
  ('ae000000-0000-0000-0000-000000000001', 'admin-list@example.com', 'x'),
  ('ae000000-0000-0000-0000-000000000002', 'plain-list@example.com', 'x');
insert into private.admins (user_id) values ('ae000000-0000-0000-0000-000000000001');
insert into public.receipts (user_id, source_type, status, file_path, error, error_code, ai_provider, created_at)
values
  ('ae000000-0000-0000-0000-000000000002', 'photo', 'failed',
   'ae000000-0000-0000-0000-000000000002/a.jpg', 'x', 'ai_unavailable', 'groq:test', now() + interval '1 hour'),
  -- seeded demo style: a photo without a file is no upload
  ('ae000000-0000-0000-0000-000000000002', 'photo', 'done', null, null, null, 'seed:test', now() + interval '2 hours');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"ae000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select throws_ok(
  $$ select * from public.admin_recent_receipts() $$,
  '42501', 'Not allowed',
  'a plain user cannot read the list'
);

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$ select * from public.admin_recent_receipts() $$, '42501', null, 'anonymous callers cannot execute it');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"ae000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select results_eq(
  $$ select status::text, error_code, ai_provider, items, with_co2e, is_demo from public.admin_recent_receipts(1) $$,
  $$ values ('failed', 'ai_unavailable', 'groq:test', 0, 0, false) $$,
  'an admin sees how the latest upload went'
);
select is_empty(
  $$ select 1 from public.admin_recent_receipts(200) where ai_provider = 'seed:test' $$,
  'photos without a file are left out'
);
reset role;
select is(
  (select pg_get_function_result('public.admin_recent_receipts(integer)'::regprocedure) ~* '(user_id|merchant|file|raw_text|\mid\M)'),
  false,
  'the result names no person, receipt or content'
);

select * from finish();
rollback;
