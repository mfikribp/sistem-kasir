-- Hapus semua data dummy/seed yang dibuat oleh supabase/seed.sql dan
-- supabase/seed_perf.sql. Akun pengguna dan skema database tidak dihapus.
--
-- Jalankan khusus project DEV melalui Supabase CLI agar pengaman aktif pada sesi yang sama:
--   $sql = "set app.allow_dummy_cleanup = 'yes';`n" + (Get-Content -Raw supabase/cleanup_dummy.sql)
--   $sql | supabase db query --remote=xdfcnwpdwnzakhxdywuz --yes
--
-- Pengaman ini mencegah eksekusi tidak sengaja.
do $$
begin
  if coalesce(current_setting('app.allow_dummy_cleanup', true), '') <> 'yes' then
    raise exception 'Pembersihan dihentikan: set app.allow_dummy_cleanup = ''yes'' untuk project DEV.';
  end if;
end $$;

begin;

create temporary table dummy_product_ids (id uuid primary key) on commit drop;

insert into dummy_product_ids (id)
select id
from public.products
where sku like 'SEED-%'
   or sku like 'PERF-%';

create temporary table dummy_transaction_ids (id uuid primary key) on commit drop;

insert into dummy_transaction_ids (id)
select distinct transaction_id
from public.transaction_items
where product_id in (select id from dummy_product_ids)
union
select distinct transaction_id
from public.stock_movements
where transaction_id is not null
  and product_id in (select id from dummy_product_ids);

create temporary table dummy_storage_paths (name text primary key) on commit drop;

insert into dummy_storage_paths (name)
select name
from storage.objects
where bucket_id = 'product-images'
  and exists (
    select 1
    from dummy_product_ids d
    where storage.objects.name like d.id::text || '/%'
  );

-- Hapus anak terlebih dahulu agar FK tidak menolak penghapusan.
delete from public.stock_movements
where product_id in (select id from dummy_product_ids)
   or transaction_id in (select id from dummy_transaction_ids);

delete from public.transaction_items
where product_id in (select id from dummy_product_ids)
   or transaction_id in (select id from dummy_transaction_ids);

delete from public.transactions
where id in (select id from dummy_transaction_ids);

delete from public.products
where id in (select id from dummy_product_ids);

-- Supabase memblokir DELETE langsung pada storage.objects. Setelah transaksi
-- selesai, hapus daftar path berikut melalui Storage API atau Dashboard.
select name as storage_path
from dummy_storage_paths
order by name;

commit;
