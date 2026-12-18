-- T-503 — Cabut hak EXECUTE pada fungsi trigger set_updated_at()
-- Fungsi dibuat sebelum `alter default privileges` pada migrasi 20261207000103_rls.sql,
-- sehingga masih memiliki hak execute untuk public/anon/authenticated.
-- Trigger tetap berjalan normal saat authenticated mengubah public.products.

revoke execute on function public.set_updated_at() from public, anon, authenticated;
