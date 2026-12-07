-- T-103 — RLS dan hak akses  (WAJIB 2 REVIEWER)
-- Sumber kontrak: docs/DATABASE.md bagian 3. Prinsip: tolak semua, izinkan seperlunya.

alter table public.profiles          enable row level security;
alter table public.products          enable row level security;
alter table public.transactions      enable row level security;
alter table public.transaction_items enable row level security;
alter table public.stock_movements   enable row level security;

-- Supabase memberi hak luas pada objek baru di schema public. Cabut untuk objek
-- yang dibuat setelah ini oleh role postgres, supaya fungsi/tabel baru tidak
-- terbuka tanpa ditinjau (SECURITY.md, checklist Database).
alter default privileges for role postgres in schema public revoke all on tables    from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on functions from anon, authenticated;

-- Hak tingkat tabel/kolom
revoke all on public.products, public.transactions, public.transaction_items,
              public.stock_movements, public.profiles from anon, authenticated;

grant select on public.products, public.transactions, public.transaction_items,
                public.stock_movements, public.profiles to authenticated;

-- Kolom `stock` sengaja TIDAK diberi hak insert/update (BR-10, ADR-04).
grant insert (sku, name, unit, allow_decimal, price, image_path, thumb_path)
  on public.products to authenticated;
grant update (sku, name, unit, allow_decimal, price, image_path, thumb_path, is_active)
  on public.products to authenticated;

-- Policy
create policy profiles_select_authenticated          on public.profiles
  for select to authenticated using (true);
create policy products_select_authenticated          on public.products
  for select to authenticated using (true);
create policy transactions_select_authenticated      on public.transactions
  for select to authenticated using (true);
create policy transaction_items_select_authenticated on public.transaction_items
  for select to authenticated using (true);
create policy stock_movements_select_authenticated   on public.stock_movements
  for select to authenticated using (true);

create policy products_insert_authenticated on public.products
  for insert to authenticated with check (true);
create policy products_update_authenticated on public.products
  for update to authenticated using (true) with check (true);

-- Tidak ada policy lain => selain di atas ditolak.
-- Perubahan stok dan pembuatan transaksi hanya lewat fungsi security definer.
