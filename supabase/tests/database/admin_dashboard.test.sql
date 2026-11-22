begin;
create extension if not exists pgtap with schema extensions;

select plan(15);

-- admin, plain user, the demo account and five accounts that signed up five weeks ago
insert into auth.users (id, email, encrypted_password, raw_app_meta_data) values
  ('ad000000-0000-0000-0000-000000000001', 'admin@example.com', 'x', '{}'),
  ('ad000000-0000-0000-0000-000000000002', 'plain@example.com', 'x', '{}'),
  ('ad000000-0000-0000-0000-000000000003', 'demo-admin-test@example.com', 'x', '{"demo": true}'),
  ('ad000000-0000-0000-0000-0000000000a1', 'c1@example.com', 'x', '{}'),
  ('ad000000-0000-0000-0000-0000000000a2', 'c2@example.com', 'x', '{}'),
  ('ad000000-0000-0000-0000-0000000000a3', 'c3@example.com', 'x', '{}'),
  ('ad000000-0000-0000-0000-0000000000a4', 'c4@example.com', 'x', '{}'),
  ('ad000000-0000-0000-0000-0000000000a5', 'c5@example.com', 'x', '{}');
insert into private.admins (user_id) values ('ad000000-0000-0000-0000-000000000001');
update public.profiles set created_at = now() - interval '35 days'
  where id in ('ad000000-0000-0000-0000-0000000000a1', 'ad000000-0000-0000-0000-0000000000a2');

-- ---------------------------------------------------------------------------
-- Who may call it
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"ad000000-0000-0000-0000-000000000002","role":"authenticated"}', true);

select is(public.is_admin(), false, 'a plain user is not an admin');
select throws_ok(
  $$ select public.admin_dashboard(30) $$,
  '42501', 'Not allowed',
  'a plain user cannot read the figures'
);
select throws_ok($$ select * from private.admins $$, '42501', null, 'the admin list is not readable through the API');

reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$ select public.admin_dashboard(30) $$, '42501', null, 'anonymous callers cannot execute it');
reset role;

-- ---------------------------------------------------------------------------
-- Baseline as admin, then add activity
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"ad000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select is(public.is_admin(), true, 'an admin is recognised');
select set_config('t.demo_logins', (public.admin_dashboard(30) -> 'demo' ->> 'logins'), true);
select set_config('t.total', (public.admin_dashboard(30) -> 'analyses' ->> 'total'), true);
reset role;

insert into auth.audit_log_entries (instance_id, id, payload, created_at) values
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(),
   '{"action":"login","actor_id":"ad000000-0000-0000-0000-000000000003","actor_username":"demo-admin-test@example.com"}', now()),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(),
   '{"action":"login","actor_id":"ad000000-0000-0000-0000-000000000003","actor_username":"demo-admin-test@example.com"}', now());

-- The demo's seeded receipts (photos without a file) are no activity; a real upload is.
select private.reset_demo_data('ad000000-0000-0000-0000-000000000003');
insert into public.receipts (user_id, file_path, source_type, status)
values ('ad000000-0000-0000-0000-000000000003',
        'ad000000-0000-0000-0000-000000000003/visit.jpg', 'photo', 'pending');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"ad000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select set_config('t.res', public.admin_dashboard(30)::text, true);
reset role;

select is(
  ((current_setting('t.res')::jsonb -> 'demo' ->> 'logins')::int - current_setting('t.demo_logins')::int),
  2,
  'demo logins are counted from the auth log'
);
select is(
  ((current_setting('t.res')::jsonb -> 'analyses' ->> 'total')::int - current_setting('t.total')::int),
  1,
  'a real demo upload counts, the seeded demo receipts do not'
);
select cmp_ok(
  (select sum((d ->> 'demo_receipts')::int)::int
     from jsonb_array_elements(current_setting('t.res')::jsonb -> 'daily') d),
  '>=', 1,
  'the demo account has its own series'
);

-- ---------------------------------------------------------------------------
-- Shape and anonymity
-- ---------------------------------------------------------------------------
select is(jsonb_array_length(current_setting('t.res')::jsonb -> 'daily'), 30, 'one entry per day of the window');
select is(
  (select (public.admin_dashboard(1) ->> 'window_days')::int from (select set_config('request.jwt.claims', '{"sub":"ad000000-0000-0000-0000-000000000001","role":"authenticated"}', true)) s),
  7,
  'the window has a lower bound of 7 days'
) ;
select ok(
  current_setting('t.res') !~* '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}',
  'the result contains no user or receipt id'
);
select ok(
  current_setting('t.res') !~ '@' and current_setting('t.res') !~* 'example\.com',
  'the result contains no e-mail address'
);

-- ---------------------------------------------------------------------------
-- Small groups are left out
-- ---------------------------------------------------------------------------
select is(
  (select r -> 'accounts' from jsonb_array_elements(current_setting('t.res')::jsonb -> 'cohorts') r
    where r ->> 'week' = date_trunc('week', (now() at time zone 'Europe/Berlin') - interval '35 days')::date::text),
  'null'::jsonb,
  'a signup week with fewer than 5 accounts is hidden'
);

-- five accounts in that week: the cell is shown
update public.profiles set created_at = now() - interval '35 days'
  where id in ('ad000000-0000-0000-0000-0000000000a3', 'ad000000-0000-0000-0000-0000000000a4',
               'ad000000-0000-0000-0000-0000000000a5');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"ad000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select set_config('t.res2', public.admin_dashboard(30)::text, true);
reset role;
select is(
  (select (r ->> 'accounts')::int from jsonb_array_elements(current_setting('t.res2')::jsonb -> 'cohorts') r
    where r ->> 'week' = date_trunc('week', (now() at time zone 'Europe/Berlin') - interval '35 days')::date::text),
  5,
  'with 5 accounts the signup week is shown'
);

select is_empty(
  $$ select 1 from jsonb_array_elements(current_setting('t.res')::jsonb -> 'receipts_per_account') b
     where (b ->> 'hidden')::boolean and b -> 'accounts' <> 'null'::jsonb $$,
  'every hidden distribution cell is empty'
);

select * from finish();
rollback;
