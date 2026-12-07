-- T-111 / T-502 — 10.000 barang uji performa.
-- !!! JANGAN DIJALANKAN DI PROJECT PRODUKSI !!!
-- Pengaman: skrip berhenti kecuali sesi menyetel app.allow_seed_perf = 'yes'. Contoh (satu sesi psql):
--   psql "$DEV_DB_URL" -v ON_ERROR_STOP=1 -c "set app.allow_seed_perf = 'yes'" -f supabase/seed_perf.sql
-- Aman diulang (ON CONFLICT DO NOTHING). Hapus data uji:  delete from public.products where sku like 'PERF-%';
-- (hanya bisa bila belum ada transaksi/pergerakan stok yang merujuknya).

do $$
begin
  if coalesce(current_setting('app.allow_seed_perf', true), '') <> 'yes' then
    raise exception 'seed_perf.sql dihentikan: setel app.allow_seed_perf = ''yes'' hanya di project DEV.';
  end if;
end $$;

select setseed(0.42);

insert into public.products (sku, name, unit, allow_decimal, price, stock)
select
  'PERF-' || lpad(n::text, 5, '0'),
  (array['Pensil','Buku','Kabel','Lampu','Baterai','Sabun','Kopi','Gula','Tali','Paku',
         'Selang','Kain','Lem','Cat','Kuas','Plastik','Kardus','Tisu','Mi','Susu'])[1 + (n % 20)]
    || ' ' || (array['Kecil','Besar','Sedang','Super','Ekonomis','Premium','Mini','Jumbo'])[1 + ((n / 20) % 8)]
    || ' ' || n,
  case when n % 10 = 0 then 'meter' else 'pcs' end,
  (n % 10 = 0),
  (500 + floor(random() * 200) * 500)::bigint,
  case when n % 10 = 0 then round((random() * 100)::numeric, 3)
       else floor(random() * 200)::numeric end
from generate_series(1, 10000) as n
on conflict (sku) do nothing;

analyze public.products;
