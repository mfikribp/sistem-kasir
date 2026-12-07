-- T-111 — Data contoh pengembangan (±60 barang, ±10 berasatuan meter dengan stok desimal)
-- AMAN diulang: memakai ON CONFLICT (sku) DO NOTHING. Hanya untuk dev/lokal.
-- Stok contoh diisi langsung (seed berjalan sebagai postgres). Riwayat pergerakan
-- 'initial_import' hanya dibuat bila sudah ada akun (profiles); pada `supabase db reset`
-- lokal belum ada akun, jadi riwayatnya kosong.

insert into public.products (sku, name, unit, allow_decimal, price, stock) values
  ('SEED-001', 'Pensil 2B', 'pcs', false, 2500, 120),
  ('SEED-002', 'Pulpen Hitam', 'pcs', false, 3000, 200),
  ('SEED-003', 'Pulpen Biru', 'pcs', false, 3000, 150),
  ('SEED-004', 'Buku Tulis 38 Lembar', 'pcs', false, 5000, 80),
  ('SEED-005', 'Buku Tulis 58 Lembar', 'pcs', false, 7500, 60),
  ('SEED-006', 'Penghapus', 'pcs', false, 1500, 100),
  ('SEED-007', 'Penggaris 30 cm', 'pcs', false, 4000, 40),
  ('SEED-008', 'Lem Kertas', 'pcs', false, 3500, 50),
  ('SEED-009', 'Gunting Kecil', 'pcs', false, 8000, 25),
  ('SEED-010', 'Isolasi Bening', 'pcs', false, 4500, 45),
  ('SEED-011', 'Baterai AA', 'pcs', false, 6000, 90),
  ('SEED-012', 'Baterai AAA', 'pcs', false, 6000, 85),
  ('SEED-013', 'Lampu LED 9 Watt', 'pcs', false, 18000, 35),
  ('SEED-014', 'Lampu LED 14 Watt', 'pcs', false, 25000, 20),
  ('SEED-015', 'Steker 3 Lubang', 'pcs', false, 12000, 30),
  ('SEED-016', 'Colokan T', 'pcs', false, 7000, 28),
  ('SEED-017', 'Stop Kontak 4 Lubang', 'pcs', false, 45000, 12),
  ('SEED-018', 'Obeng Plus', 'pcs', false, 9000, 18),
  ('SEED-019', 'Obeng Minus', 'pcs', false, 9000, 18),
  ('SEED-020', 'Tang Kombinasi', 'pcs', false, 28000, 10),
  ('SEED-021', 'Palu Kecil', 'pcs', false, 22000, 8),
  ('SEED-022', 'Paku 5 cm (bungkus)', 'pcs', false, 6500, 40),
  ('SEED-023', 'Baut Set', 'pcs', false, 15000, 22),
  ('SEED-024', 'Sabun Mandi', 'pcs', false, 3500, 150),
  ('SEED-025', 'Sampo Sachet', 'pcs', false, 1000, 300),
  ('SEED-026', 'Pasta Gigi', 'pcs', false, 9500, 60),
  ('SEED-027', 'Sikat Gigi', 'pcs', false, 5500, 70),
  ('SEED-028', 'Detergen 800 g', 'pcs', false, 16000, 30),
  ('SEED-029', 'Pewangi Pakaian', 'pcs', false, 12000, 26),
  ('SEED-030', 'Sabun Cuci Piring', 'pcs', false, 8500, 48),
  ('SEED-031', 'Tisu Gulung', 'pcs', false, 7000, 55),
  ('SEED-032', 'Tisu Wajah', 'pcs', false, 9000, 45),
  ('SEED-033', 'Kopi Sachet', 'pcs', false, 2000, 400),
  ('SEED-034', 'Teh Celup (kotak)', 'pcs', false, 8500, 50),
  ('SEED-035', 'Gula Pasir 1 kg', 'pcs', false, 16500, 40),
  ('SEED-036', 'Minyak Goreng 1 L', 'pcs', false, 19000, 36),
  ('SEED-037', 'Beras 5 kg', 'pcs', false, 72000, 15),
  ('SEED-038', 'Mi Instan', 'pcs', false, 3200, 500),
  ('SEED-039', 'Biskuit', 'pcs', false, 8000, 64),
  ('SEED-040', 'Air Mineral 600 ml', 'pcs', false, 3500, 240),
  ('SEED-041', 'Air Mineral 1,5 L', 'pcs', false, 6000, 96),
  ('SEED-042', 'Permen (bungkus)', 'pcs', false, 5000, 75),
  ('SEED-043', 'Korek Api', 'pcs', false, 2500, 90),
  ('SEED-044', 'Kantong Plastik (pak)', 'pcs', false, 9000, 32),
  ('SEED-045', 'Sapu Lidi', 'pcs', false, 14000, 14),
  ('SEED-046', 'Pel Lantai', 'pcs', false, 32000, 9),
  ('SEED-047', 'Ember 10 L', 'pcs', false, 21000, 11),
  ('SEED-048', 'Gayung', 'pcs', false, 6500, 24),
  ('SEED-049', 'Kunci Gembok Kecil', 'pcs', false, 17000, 16),
  ('SEED-050', 'Lakban Hitam', 'pcs', false, 11000, 27),
  ('SEED-051', 'Kabel NYM 2x1,5 mm', 'meter', true, 13333, 50.0),
  ('SEED-052', 'Kabel Serabut 0,75 mm', 'meter', true, 4500, 120.5),
  ('SEED-053', 'Tali Rafia', 'meter', true, 1200, 300.0),
  ('SEED-054', 'Tali Tambang 8 mm', 'meter', true, 3800, 80.25),
  ('SEED-055', 'Kain Blacu', 'meter', true, 9500, 45.5),
  ('SEED-056', 'Selang Air 1/2 inci', 'meter', true, 5200, 60.0),
  ('SEED-057', 'Pipa Paralon 3/4 inci', 'meter', true, 7800, 35.75),
  ('SEED-058', 'Karet Seal', 'meter', true, 2100, 40.4),
  ('SEED-059', 'Kawat Bendrat', 'meter', true, 1800, 90.125),
  ('SEED-060', 'Pita Kain', 'meter', true, 900, 150.3)
on conflict (sku) do nothing;

insert into public.stock_movements (product_id, delta, stock_after, reason, note, created_by)
select p.id, p.stock, p.stock, 'initial_import', 'Data contoh (seed)',
       (select id from public.profiles order by created_at limit 1)
from public.products p
where p.sku like 'SEED-%'
  and p.stock > 0
  and exists (select 1 from public.profiles)
  and not exists (select 1 from public.stock_movements m where m.product_id = p.id);
