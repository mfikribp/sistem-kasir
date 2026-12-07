-- T-112 — Skenario 10, 11, 12: void_transaction, adjust_stock, import_products.
begin;
select plan(16);

insert into auth.users (id, email, raw_user_meta_data)
values ('11111111-1111-1111-1111-111111111111', 'kasir1@kasir.local', '{"display_name":"Andi"}');

insert into public.products (id, sku, name, unit, allow_decimal, price, stock) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'P1', 'Pensil', 'pcs',   false, 1000, 10),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'P2', 'Kabel',  'meter', true,  2000,  5);

select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

-- ===== 10. void =====
create temp table v as
  select public.checkout('[{"product_id":"aaaaaaaa-0000-0000-0000-000000000001","qty":3}]', 'non_cash') as j;
select is((select stock from public.products where sku = 'P1'), 7.000::numeric, '10a. stok turun setelah checkout');

select throws_ok(
  $$select public.void_transaction((select (j->>'transaction_id')::uuid from v), '   ')$$,
  'P0001', 'REASON_REQUIRED', '10b. alasan void wajib');

select lives_ok(
  $$select public.void_transaction((select (j->>'transaction_id')::uuid from v), 'Salah input')$$,
  '10c. void berhasil');
select is((select stock from public.products where sku = 'P1'), 10.000::numeric, '10d. stok kembali');
select is((select status from public.transactions where id = (select (j->>'transaction_id')::uuid from v)),
  'voided', '10e. status menjadi voided');
select is((select count(*) from public.stock_movements
            where transaction_id = (select (j->>'transaction_id')::uuid from v) and reason = 'void_return'),
  1::bigint, '10f. pergerakan void_return tercatat');
select throws_ok(
  $$select public.void_transaction((select (j->>'transaction_id')::uuid from v), 'Lagi')$$,
  'P0001', 'ALREADY_VOIDED', '10g. tidak bisa void dua kali');

-- ===== 11. adjust_stock =====
select throws_ok(
  $$select public.adjust_stock('aaaaaaaa-0000-0000-0000-000000000001', -999, 'correction')$$,
  'P0001', 'STOCK_NEGATIVE', '11a. stok tidak boleh negatif');
select is((select stock from public.products where sku = 'P1'), 10.000::numeric, '11b. stok tetap setelah ditolak');
select is(public.adjust_stock('aaaaaaaa-0000-0000-0000-000000000001', 5, 'restock', 'kulakan'),
  15.000::numeric, '11c. tambah stok mengembalikan stok baru');
select throws_ok(
  $$select public.adjust_stock('aaaaaaaa-0000-0000-0000-000000000001', 0.5, 'restock')$$,
  'P0001', 'QTY_NOT_INTEGER', '11d. pcs tidak boleh desimal');
select throws_ok(
  $$select public.adjust_stock('aaaaaaaa-0000-0000-0000-000000000001', 1, 'hadiah')$$,
  'P0001', 'INVALID_REASON', '11e. alasan tidak dikenal ditolak');

-- ===== 12. import_products =====
create temp table imp1 as
  select public.import_products(
    '[{"sku":"I1","name":"Barang A","unit":"pcs","price":1000,"stock":5},
      {"sku":"I2","name":"","unit":"pcs","price":1000,"stock":1}]') as j;
select is((select j->'errors'->0->>'code' from imp1), 'NAME_REQUIRED', '12a. baris salah dilaporkan');
select is((select count(*) from public.products where sku = 'I1'), 0::bigint,
  '12b. satu baris salah membatalkan seluruh batch');

create temp table imp2 as
  select public.import_products(
    '[{"sku":"I1","name":"Barang A","unit":"pcs","price":1000,"stock":5},
      {"sku":"I2","name":"Kain","unit":"meter","price":9000,"stock":2.5},
      {"name":"Tanpa SKU","unit":"pcs","price":500}]') as j;
select is((select (j->>'inserted')::int from imp2), 3, '12c. batch valid tersimpan');
select is((select count(*) from public.stock_movements where reason = 'initial_import'), 2::bigint,
  '12d. stok awal tercatat initial_import (hanya yang stoknya > 0)');

select * from finish();
rollback;
