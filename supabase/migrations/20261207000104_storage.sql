-- T-110 — Storage gambar barang
-- Sumber kontrak: docs/DATABASE.md bagian 6

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images', 'product-images', true,
  524288,                                          -- 512 KB
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Baca publik: bucket publik sudah melayani URL objek tanpa policy select.
-- Policy select di bawah hanya untuk pengguna login (dibutuhkan Storage untuk
-- hapus/ganti berkas dan daftar objek) dan sengaja TIDAK untuk anon, agar
-- isi bucket tidak bisa didaftar orang luar.
create policy "product-images select authenticated" on storage.objects
  for select to authenticated using (bucket_id = 'product-images');

create policy "product-images insert authenticated" on storage.objects
  for insert to authenticated with check (bucket_id = 'product-images');

create policy "product-images update authenticated" on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images') with check (bucket_id = 'product-images');

create policy "product-images delete authenticated" on storage.objects
  for delete to authenticated using (bucket_id = 'product-images');
