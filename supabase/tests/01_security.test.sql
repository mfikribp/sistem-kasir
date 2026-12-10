-- T-112 — Skenario 1, 2, 3 (+ cek RLS): hak akses. Jalankan: supabase test db
begin;
select plan(12);

-- Fixture (sebagai postgres)
insert into auth.users (id, email, raw_user_meta_data)
values ('11111111-1111-1111-1111-111111111111', 'kasir1@kasir.local', '{"display_name":"Andi"}');

insert into public.products (id, sku, name, unit, allow_decimal, price, stock)
values ('aaaaaaaa-0000-0000-0000-000000000001', 'T1', 'Pensil', 'pcs', false, 2500, 10);

-- ===== anon =====
set local role anon;

select throws_ok($$select * from public.products$$, '42501', null,
  '1. anon tidak bisa membaca tabel products');
select is(public.keepalive(), true,
  '2. anon hanya boleh memanggil keepalive (hasil true)');
select throws_ok($$select public.checkout('[]'::jsonb, 'non_cash')$$, '42501', null,
  '3. anon tidak bisa memanggil checkout');

reset role;

-- RLS aktif di semua tabel public
select is(
  (select count(*) from pg_tables where schemaname = 'public' and rowsecurity = false),
  0::bigint, '4. RLS aktif di semua tabel schema public');

-- ===== authenticated =====
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select is((select count(*) from public.products where sku = 'T1'), 1::bigint,
  '5. pengguna login bisa membaca products');

select throws_ok($$update public.products set stock = 999$$, '42501', null,
  '6. klien tidak bisa update kolom stock');
select throws_ok(
  $$insert into public.products (name, price, stock) values ('Gelap', 100, 5)$$,
  '42501', null, '7. klien tidak bisa insert dengan kolom stock');
select throws_ok(
  $$insert into public.transactions (cashier_id, payment_method, total)
    values ('11111111-1111-1111-1111-111111111111', 'non_cash', 100)$$,
  '42501', null, '8. klien tidak bisa insert ke transactions');
select throws_ok(
  $$insert into public.stock_movements (product_id, delta, stock_after, reason)
    values ('aaaaaaaa-0000-0000-0000-000000000001', 1, 11, 'restock')$$,
  '42501', null, '9. klien tidak bisa insert ke stock_movements');
select throws_ok($$delete from public.transaction_items$$, '42501', null,
  '10. klien tidak bisa menghapus transaction_items');

select lives_ok(
  $$insert into public.products (name, price) values ('Barang Baru', 1000)$$,
  '11. klien boleh menambah barang tanpa kolom stock');
select lives_ok(
  $$update public.products set price = 2600 where sku = 'T1'$$,
  '12. klien boleh mengubah harga barang');

reset role;
select * from finish();
rollback;
