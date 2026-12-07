-- T-112 — Skenario 13: daily_report (batas hari WIB, void tidak masuk omzet). Dijalankan sebagai authenticated.
begin;
select plan(8);

insert into auth.users (id, email, raw_user_meta_data)
values ('11111111-1111-1111-1111-111111111111', 'kasir1@kasir.local', '{"display_name":"Andi"}');

insert into public.products (id, sku, name, unit, allow_decimal, price, stock)
values ('aaaaaaaa-0000-0000-0000-000000000001', 'P1', 'Pensil', 'pcs', false, 1000, 100);

-- 6 Des 23:30 WIB (tunai), 7 Des 00:30 WIB (non tunai), 7 Des 10:00 WIB (void)
insert into public.transactions (id, created_at, cashier_id, payment_method, total, amount_received, change_amount) values
  ('bbbbbbbb-0000-0000-0000-000000000001', '2026-12-06 23:30:00+07', '11111111-1111-1111-1111-111111111111', 'cash', 1000, 1000, 0);
insert into public.transactions (id, created_at, cashier_id, payment_method, total) values
  ('bbbbbbbb-0000-0000-0000-000000000002', '2026-12-07 00:30:00+07', '11111111-1111-1111-1111-111111111111', 'non_cash', 2000);
insert into public.transactions (id, created_at, cashier_id, payment_method, total, status, voided_at, voided_by, void_reason) values
  ('bbbbbbbb-0000-0000-0000-000000000003', '2026-12-07 10:00:00+07', '11111111-1111-1111-1111-111111111111', 'non_cash', 5000,
   'voided', '2026-12-07 10:05:00+07', '11111111-1111-1111-1111-111111111111', 'Salah input');

insert into public.transaction_items (transaction_id, product_id, product_name, unit, qty, unit_price, subtotal) values
  ('bbbbbbbb-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'Pensil', 'pcs', 1, 1000, 1000),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', 'Pensil', 'pcs', 2, 1000, 2000),
  ('bbbbbbbb-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-000000000001', 'Pensil', 'pcs', 5, 1000, 5000);

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

create temp table d6 as select public.daily_report('2026-12-06') as j;
create temp table d7 as select public.daily_report('2026-12-07') as j;

select is((select (j->'summary'->>'transaction_count')::int from d6), 1, '13a. 23:30 WIB masuk 6 Des');
select is((select (j->'summary'->>'cash_total')::bigint from d6), 1000::bigint, '13b. total tunai 6 Des');

select is((select (j->'summary'->>'transaction_count')::int from d7), 1, '13c. 00:30 WIB masuk 7 Des');
select is((select (j->'summary'->>'total')::bigint from d7), 2000::bigint, '13d. void tidak masuk omzet');
select is((select (j->'summary'->>'voided_count')::int from d7), 1, '13e. jumlah void tercatat');
select is((select jsonb_array_length(j->'transactions') from d7), 2, '13f. transaksi void tetap tampil di daftar');
select is((select j->'transactions'->0->>'time' from d7), '00:30', '13g. jam ditampilkan dalam WIB');
select is((select (j->'product_recap'->0->>'revenue')::bigint from d7), 2000::bigint,
  '13h. rekap per barang tidak menghitung void');

reset role;
select * from finish();
rollback;
