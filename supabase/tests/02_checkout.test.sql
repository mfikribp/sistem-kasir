-- T-112 — Skenario 4-9 (+ beberapa kode error): checkout. Jalankan: supabase test db
-- Logika diuji sebagai postgres dengan klaim JWT (auth.uid() terisi); hak akses diuji di 01_security.
begin;
select plan(18);

insert into auth.users (id, email, raw_user_meta_data)
values ('11111111-1111-1111-1111-111111111111', 'kasir1@kasir.local', '{"display_name":"Andi"}');

insert into public.products (id, sku, name, unit, allow_decimal, price, stock) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'P1', 'Pensil',  'pcs',   false,  2500, 10),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'P2', 'Kabel',   'meter', true,  13333, 50),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'P3', 'Tali',    'meter', true,      5,  5),
  ('aaaaaaaa-0000-0000-0000-000000000004', 'P4', 'Terakhir','pcs',   false,  1000,  1);
insert into public.products (id, sku, name, unit, allow_decimal, price, stock, is_active)
values ('aaaaaaaa-0000-0000-0000-000000000005', 'P5', 'Arsip', 'pcs', false, 1000, 5, false);

-- Tanpa login
select set_config('request.jwt.claims', '', true);
select throws_ok(
  $$select public.checkout('[{"product_id":"aaaaaaaa-0000-0000-0000-000000000001","qty":1}]', 'non_cash')$$,
  'P0001', 'NOT_AUTHENTICATED', '0. tanpa login ditolak');

select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select throws_ok($$select public.checkout('[]', 'non_cash')$$,
  'P0001', 'EMPTY_CART', '0b. keranjang kosong ditolak');

-- 4. tunai
create temp table r1 as
  select public.checkout(
    '[{"product_id":"aaaaaaaa-0000-0000-0000-000000000001","qty":2}]', 'cash', 10000) as j;

select is((select (j->>'total')::bigint from r1), 5000::bigint,
  '4a. checkout tunai: total benar');
select is((select (j->>'change_amount')::bigint from r1), 5000::bigint,
  '4b. checkout tunai: kembalian benar');
select is((select stock from public.products where sku = 'P1'), 8.000::numeric,
  '4c. stok berkurang');
select is(
  (select count(*) from public.stock_movements
    where transaction_id = (select (j->>'transaction_id')::uuid from r1) and reason = 'sale'),
  1::bigint, '4d. satu baris stock_movements (sale) per barang');

-- tunai kurang dan tanpa nominal
select throws_ok(
  $$select public.checkout('[{"product_id":"aaaaaaaa-0000-0000-0000-000000000001","qty":1}]', 'cash', 100)$$,
  'P0001', 'AMOUNT_TOO_LOW', '4e. uang diterima kurang ditolak');
select throws_ok(
  $$select public.checkout('[{"product_id":"aaaaaaaa-0000-0000-0000-000000000001","qty":1}]', 'cash')$$,
  'P0001', 'AMOUNT_REQUIRED', '4f. tunai tanpa uang diterima ditolak');

-- 5. non tunai dengan uang diterima
select throws_ok(
  $$select public.checkout('[{"product_id":"aaaaaaaa-0000-0000-0000-000000000001","qty":1}]', 'non_cash', 5000)$$,
  'P0001', 'INVALID_PAYMENT', '5. non tunai dengan uang diterima -> INVALID_PAYMENT');

-- 6. pembulatan
create temp table r6a as
  select public.checkout('[{"product_id":"aaaaaaaa-0000-0000-0000-000000000002","qty":0.4}]', 'non_cash') as j;
select is((select (j->>'total')::bigint from r6a), 5333::bigint, '6a. 13.333 x 0,4 = 5.333');
select is((select amount_received from public.transactions
            where id = (select (j->>'transaction_id')::uuid from r6a)), null::bigint,
  '6a2. non tunai: amount_received kosong');

create temp table r6b as
  select public.checkout('[{"product_id":"aaaaaaaa-0000-0000-0000-000000000003","qty":0.1}]', 'non_cash') as j;
select is((select (j->>'total')::bigint from r6b), 1::bigint, '6b. 5 x 0,1 = 0,5 dibulatkan ke atas = 1');

-- 7. pcs desimal
select throws_ok(
  $$select public.checkout('[{"product_id":"aaaaaaaa-0000-0000-0000-000000000001","qty":0.5}]', 'non_cash')$$,
  'P0001', 'QTY_NOT_INTEGER', '7. pcs dengan jumlah 0,5 -> QTY_NOT_INTEGER');

-- barang arsip
select throws_ok(
  $$select public.checkout('[{"product_id":"aaaaaaaa-0000-0000-0000-000000000005","qty":1}]', 'non_cash')$$,
  'P0001', 'PRODUCT_INACTIVE', '7b. barang arsip ditolak');

-- 8. melebihi stok + rollback
select throws_ok(
  $$select public.checkout('[{"product_id":"aaaaaaaa-0000-0000-0000-000000000004","qty":2}]', 'non_cash')$$,
  'P0001', 'INSUFFICIENT_STOCK', '8a. melebihi stok -> INSUFFICIENT_STOCK');
select is((select stock from public.products where sku = 'P4'), 1.000::numeric,
  '8b. stok tidak berubah setelah gagal');

-- 9. baris sama dua kali digabung
select throws_ok(
  $$select public.checkout('[{"product_id":"aaaaaaaa-0000-0000-0000-000000000004","qty":1},
                             {"product_id":"aaaaaaaa-0000-0000-0000-000000000004","qty":1}]', 'non_cash')$$,
  'P0001', 'INSUFFICIENT_STOCK', '9a. baris ganda dicek terhadap stok total');

create temp table r9 as
  select public.checkout(
    '[{"product_id":"aaaaaaaa-0000-0000-0000-000000000001","qty":1},
      {"product_id":"aaaaaaaa-0000-0000-0000-000000000001","qty":2}]', 'non_cash') as j;
select is((select count(*) from public.transaction_items
            where transaction_id = (select (j->>'transaction_id')::uuid from r9)), 1::bigint,
  '9b. baris ganda digabung menjadi satu item');

select * from finish();
rollback;
