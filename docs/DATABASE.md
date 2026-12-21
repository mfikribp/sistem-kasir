# DATABASE — Skema, Aturan Akses, dan Kontrak Fungsi

> Pemilik: **Track A**. Dokumen ini adalah **kontrak** antara database dan aplikasi. Track B/C/D membangun UI berdasarkan kontrak ini sambil menunggu fungsinya selesai.
> Perubahan kontrak (nama fungsi, parameter, kode error) wajib lewat PR yang menyentuh dokumen ini **dan** disetujui pemilik track yang memakainya.
> Terkait: [../ARCHITECTURE.md](../ARCHITECTURE.md) · [SECURITY.md](SECURITY.md)

Konvensi: nama tabel/kolom bahasa Inggris `snake_case`; tampilan ke pengguna berbahasa Indonesia. Uang `bigint` (rupiah bulat). Jumlah barang `numeric(12,3)`. Waktu `timestamptz`.

---

## 1. Ekstensi

```sql
create extension if not exists pg_trgm with schema extensions;
```

## 2. Tabel

### 2.1 `profiles`
Menyimpan nama tampilan tiap akun (nama kasir di laporan). Dibuat otomatis lewat trigger saat akun Auth dibuat.

```sql
create table public.profiles (
  id           uuid primary key references auth.users(id) on delete restrict,
  display_name text not null check (length(btrim(display_name)) between 1 and 60),
  created_at   timestamptz not null default now()
);
-- Trigger on auth.users (after insert): isi profiles dari raw_user_meta_data->>'display_name'
```

### 2.2 `products`

```sql
create table public.products (
  id            uuid primary key default gen_random_uuid(),
  sku           text unique,
  name          text not null check (length(btrim(name)) between 1 and 200),
  unit          text not null default 'pcs' check (unit in ('pcs','meter')),
  allow_decimal boolean not null default false,
  price         bigint not null check (price >= 0),
  stock         numeric(12,3) not null default 0 check (stock >= 0),
  image_path    text,            -- path di Storage (ukuran sedang)
  thumb_path    text,            -- path di Storage (thumbnail)
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  created_by    uuid references public.profiles(id) default auth.uid(),
  constraint products_pcs_integer  check (unit <> 'pcs' or allow_decimal = false),
  constraint products_stock_int    check (allow_decimal or stock = trunc(stock))
);

create index products_name_trgm  on public.products using gin (name extensions.gin_trgm_ops);
create index products_active_name on public.products (is_active, name);
-- trigger set_updated_at() sebelum update
```

### 2.3 `transactions`

```sql
create table public.transactions (
  id              uuid primary key default gen_random_uuid(),
  trx_no          bigint generated always as identity unique,
  created_at      timestamptz not null default now(),
  cashier_id      uuid not null references public.profiles(id),
  payment_method  text not null check (payment_method in ('cash','non_cash')),
  total           bigint not null check (total >= 0),
  amount_received bigint,
  change_amount   bigint,
  status          text not null default 'completed' check (status in ('completed','voided')),
  voided_at       timestamptz,
  voided_by       uuid references public.profiles(id),
  void_reason     text,
  constraint tx_payment_rule check (
    (payment_method = 'cash'
       and amount_received is not null and change_amount is not null
       and amount_received >= total and change_amount = amount_received - total)
    or
    (payment_method = 'non_cash' and amount_received is null and change_amount is null)
  ),
  constraint tx_void_rule check (
    (status = 'voided') = (voided_at is not null and voided_by is not null and length(btrim(coalesce(void_reason,''))) > 0)
  )
);

create index transactions_created_at on public.transactions (created_at desc);
```

### 2.4 `transaction_items`

```sql
create table public.transaction_items (
  id             uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions(id) on delete restrict,
  product_id     uuid not null references public.products(id)     on delete restrict,
  product_name   text not null,          -- salinan saat transaksi
  unit           text not null,          -- salinan saat transaksi
  qty            numeric(12,3) not null check (qty > 0),
  unit_price     bigint not null check (unit_price >= 0),   -- salinan saat transaksi
  subtotal       bigint not null check (subtotal >= 0)
);

create index transaction_items_tx      on public.transaction_items (transaction_id);
create index transaction_items_product on public.transaction_items (product_id);
```

### 2.5 `stock_movements`

```sql
create table public.stock_movements (
  id             uuid primary key default gen_random_uuid(),
  product_id     uuid not null references public.products(id) on delete restrict,
  delta          numeric(12,3) not null check (delta <> 0),
  stock_after    numeric(12,3) not null check (stock_after >= 0),
  reason         text not null check (reason in
                   ('restock','correction','damaged_lost','sale','void_return','initial_import')),
  note           text,
  transaction_id uuid references public.transactions(id),
  created_by     uuid not null references public.profiles(id) default auth.uid(),
  created_at     timestamptz not null default now()
);

create index stock_movements_product on public.stock_movements (product_id, created_at desc);
```

Label tampilan alasan: `restock` = Tambah stok · `correction` = Koreksi · `damaged_lost` = Rusak/hilang · `sale` = Penjualan · `void_return` = Pembatalan transaksi · `initial_import` = Stok awal/impor.

---

## 3. Aturan akses (RLS dan hak)

**Prinsip: tolak semua, izinkan seperlunya.**

```sql
alter table public.profiles          enable row level security;
alter table public.products          enable row level security;
alter table public.transactions      enable row level security;
alter table public.transaction_items enable row level security;
alter table public.stock_movements   enable row level security;
```

| Tabel | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| `profiles` | login | — (trigger) | — | — |
| `products` | login | login, **tanpa kolom `stock`** | login, **tanpa kolom `stock`** | — |
| `transactions` | login | — (lewat `checkout`) | — (lewat `void_transaction`) | — |
| `transaction_items` | login | — | — | — |
| `stock_movements` | login | — | — | — |

Cara menegakkannya (hak tingkat kolom, di luar RLS):

```sql
revoke all on public.products, public.transactions, public.transaction_items,
              public.stock_movements, public.profiles from anon, authenticated;

grant select on public.products, public.transactions, public.transaction_items,
                public.stock_movements, public.profiles to authenticated;

grant insert (sku, name, unit, allow_decimal, price, image_path, thumb_path)
  on public.products to authenticated;
grant update (sku, name, unit, allow_decimal, price, image_path, thumb_path, is_active)
  on public.products to authenticated;
```

Policy RLS untuk tabel yang diberi hak:
- `select`: `to authenticated using (true)` pada kelima tabel.
- `insert` dan `update` pada `products`: `to authenticated` (`with check (true)`).
- Tidak ada policy lain, jadi selain itu ditolak.

Fungsi (`security definer`) menjadi satu-satunya jalan mengubah stok dan membuat transaksi:
- Selalu `set search_path = ''` dan tulis nama objek lengkap (`public.products`).
- Selalu cek `auth.uid() is not null`.
- Selalu `revoke execute ... from public, anon;` lalu `grant execute ... to authenticated;` (kecuali `keepalive`).

---

## 4. Kontrak fungsi (RPC)

Semua dipanggil lewat `supabase.rpc('nama', { ...parameter })`. Error dilempar dengan:

```sql
raise exception using errcode = 'P0001', message = 'KODE_ERROR', detail = '...';
```

Aplikasi membaca `error.message` sebagai kode (lihat bagian 5).

### 4.1 `checkout`

```
checkout(
  p_items           jsonb,        -- [{"product_id":"<uuid>","qty":0.4}, ...]
  p_payment_method  text,         -- 'cash' | 'non_cash'
  p_amount_received bigint default null
) returns jsonb
-- {
--   "transaction_id": "<uuid>", "trx_no": 123, "created_at": "...",
--   "total": 5333, "amount_received": 10000, "change_amount": 4667
-- }
```

Langkah (semua dalam satu transaksi):
1. Tolak jika tidak login (`NOT_AUTHENTICATED`) atau `p_items` kosong (`EMPTY_CART`).
2. Gabungkan baris dengan `product_id` sama (jumlahkan `qty`).
3. Kunci baris barang: `select ... from products where id = any(...) order by id for update`.
4. Per barang: ada (`PRODUCT_NOT_FOUND`), aktif (`PRODUCT_INACTIVE`), `qty > 0` (`INVALID_QTY`), bulat jika tidak `allow_decimal` (`QTY_NOT_INTEGER`), maksimal 3 desimal (`INVALID_QTY`), `qty <= stock` (`INSUFFICIENT_STOCK`).
5. `subtotal = round(price * qty)` (bulat ke rupiah terdekat, setengah ke atas). `total = sum(subtotal)`.
6. Validasi pembayaran:
   - `cash`: `p_amount_received` wajib (`AMOUNT_REQUIRED`) dan `>= total` (`AMOUNT_TOO_LOW`); `change = diterima - total`.
   - `non_cash`: `p_amount_received` harus `null` (jika terisi: `INVALID_PAYMENT`); tanpa kembalian.
   - Metode lain: `INVALID_PAYMENT_METHOD`.
7. Insert `transactions`, `transaction_items` (salin nama, satuan, harga), `stock_movements` (`reason='sale'`), lalu `update products set stock = stock - qty`.
8. Kembalikan ringkasan.

### 4.2 `void_transaction`

```
void_transaction(p_transaction_id uuid, p_reason text) returns void
```
1. Login wajib; `p_reason` tidak kosong (`REASON_REQUIRED`).
2. Kunci baris transaksi; tidak ada (`TRANSACTION_NOT_FOUND`); sudah dibatalkan (`ALREADY_VOIDED`).
3. Kembalikan stok tiap item (urut `product_id`), catat `stock_movements` dengan `reason='void_return'` (termasuk untuk barang yang sudah diarsipkan).
4. Set `status='voided'`, `voided_at`, `voided_by`, `void_reason`.

### 4.3 `adjust_stock`

```
adjust_stock(
  p_product_id uuid,
  p_delta      numeric,          -- positif = tambah, negatif = kurangi
  p_reason     text,             -- 'restock' | 'correction' | 'damaged_lost' | 'initial_import'
  p_note       text default null
) returns numeric                -- stok setelah perubahan
```
Tolak: `p_delta = 0` (`INVALID_QTY`), alasan tidak dikenal (`INVALID_REASON`), desimal tidak sesuai satuan (`QTY_NOT_INTEGER`), hasil negatif (`STOCK_NEGATIVE`), barang tidak ada (`PRODUCT_NOT_FOUND`). Catat ke `stock_movements`.

### 4.4 `import_products`

```
import_products(p_rows jsonb) returns jsonb
-- p_rows: [{"sku":"A1","name":"...","unit":"pcs|meter","price":12500,"stock":10}, ...]  (maks 500 baris)
-- sukses: {"inserted": 120}
-- gagal : {"inserted": 0, "errors": [{"row": 7, "code": "SKU_EXISTS"}, ...]}
```
Semua-atau-tidak-sama-sekali dalam satu panggilan: jika ada baris tidak valid, tidak ada yang ditulis dan semua error dikembalikan. Hanya membuat barang baru; `stock` awal dicatat sebagai `initial_import`. Kode error baris: `NAME_REQUIRED`, `INVALID_UNIT`, `INVALID_PRICE`, `INVALID_STOCK`, `SKU_EXISTS`, `DUPLICATE_SKU_IN_FILE`. Klien membagi file besar menjadi beberapa panggilan ≤ 500 baris setelah memvalidasi seluruh file.

### 4.5 `daily_report`

```
daily_report(p_date date) returns jsonb
{
  "date": "2026-12-07",
  "summary": {
    "transaction_count": 42,     -- hanya status completed
    "voided_count": 1,
    "total": 1250000,            -- omzet (completed)
    "cash_total": 900000,
    "non_cash_total": 350000
  },
  "transactions": [
    { "id": "...", "trx_no": 123, "time": "09:41", "cashier_name": "Andi",
      "payment_method": "cash", "status": "completed",
      "total": 5333, "amount_received": 10000, "change_amount": 4667,
      "void_reason": null,
      "items": [ { "product_name": "Kabel", "unit": "meter", "qty": 0.4,
                   "unit_price": 13333, "subtotal": 5333 } ] }
  ],
  "product_recap": [
    { "product_id": "...", "product_name": "Kabel", "unit": "meter",
      "qty_total": 12.4, "revenue": 165000 }
  ]
}
```
Batas hari memakai `Asia/Jakarta` dengan **rentang** agar index terpakai:

```sql
created_at >= (p_date::timestamp at time zone 'Asia/Jakarta')
and created_at < ((p_date + 1)::timestamp at time zone 'Asia/Jakarta')
```
Transaksi `voided` ikut tampil di `transactions` (dengan `status`) tetapi tidak masuk `summary` maupun `product_recap`.

**Format CSV ekspor** (satu baris per item; transaksi dibuat di klien dari `transactions[].items`):

`Tanggal, Jam, No Transaksi, Kasir, Metode Bayar, Status, Nama Barang, Satuan, Jumlah, Harga Satuan, Subtotal, Total Transaksi, Uang Diterima, Kembalian, Alasan Void`

Nama berkas: `laporan-YYYY-MM-DD.csv`. Pemisah koma, UTF-8 dengan BOM agar Excel membaca karakter dengan benar; angka tanpa pemisah ribuan.

### 4.6 `keepalive`

```
keepalive() returns boolean
```
`security definer`, hanya menjalankan query ringan sungguhan (`select exists(select 1 from public.products)`) dan mengembalikan `true`. Satu-satunya fungsi yang boleh dipanggil `anon`. Tidak membuka data apa pun.

---

## 5. Daftar kode error

| Kode | Dari | Arti |
|---|---|---|
| `NOT_AUTHENTICATED` | semua | Tidak login |
| `EMPTY_CART` | checkout | Keranjang kosong |
| `INVALID_QTY` | checkout, adjust_stock | Jumlah ≤ 0, nol, atau lebih dari 3 desimal |
| `QTY_NOT_INTEGER` | checkout, adjust_stock | Satuan pcs harus bilangan bulat |
| `PRODUCT_NOT_FOUND` | checkout, adjust_stock | Barang tidak ada |
| `PRODUCT_INACTIVE` | checkout | Barang diarsipkan |
| `INSUFFICIENT_STOCK` | checkout | Stok kurang (`detail` memuat id barang dan sisa) |
| `INVALID_PAYMENT_METHOD` | checkout | Metode bayar tidak dikenal |
| `AMOUNT_REQUIRED` | checkout | Tunai tanpa uang diterima |
| `AMOUNT_TOO_LOW` | checkout | Uang diterima kurang dari total |
| `INVALID_PAYMENT` | checkout | Non tunai tetapi uang diterima terisi |
| `REASON_REQUIRED` | void_transaction | Alasan kosong |
| `TRANSACTION_NOT_FOUND` | void_transaction | Transaksi tidak ada |
| `ALREADY_VOIDED` | void_transaction | Sudah dibatalkan |
| `INVALID_REASON` | adjust_stock | Alasan stok tidak dikenal |
| `STOCK_NEGATIVE` | adjust_stock | Hasil stok akan negatif |

---

## 6. Storage

- Bucket: `product-images` (publik untuk **baca**, sehingga gambar bisa tampil tanpa tanda tangan URL).
- Batas ukuran file 512 KB; tipe `image/webp`, `image/jpeg`, `image/png`.
- Policy `storage.objects`: `insert`, `update`, `delete` hanya `to authenticated` dengan `bucket_id = 'product-images'`; baca publik.
- Pola path (berversi supaya cache bisa lama dan ganti gambar langsung terlihat):
  - `{product_id}/thumb-{epoch}.webp` (±200 px, ≤ 30 KB)
  - `{product_id}/medium-{epoch}.webp` (±800 px, ≤ 150 KB)
- Saat gambar diganti, berkas lama dihapus dan `thumb_path`/`image_path` diperbarui.
- Gambar produk bukan data rahasia. Jangan unggah foto yang berisi data pribadi.

## 7. Data contoh (seed)

- `supabase/seed.sql`: ±60 barang contoh, termasuk ±10 barang `meter` dengan stok desimal.
- Skrip terpisah (`supabase/seed_perf.sql`) membuat 10.000 barang dengan `generate_series` khusus uji performa (T-502). **Jangan dijalankan di project produksi.**
- Untuk menghapus seluruh barang dummy beserta transaksi dan pergerakan stok:
  di Supabase Dashboard > SQL Editor, jalankan dalam satu batch:
  ```sql
  set app.allow_dummy_cleanup = 'yes';
  -- lanjutkan dengan seluruh isi supabase/cleanup_dummy.sql
  ```
  Atau melalui PowerShell:
  ```bash
  $sql = "set app.allow_dummy_cleanup = 'yes';`n" + (Get-Content -Raw supabase/cleanup_dummy.sql)
  $sql | supabase db query --remote=xdfcnwpdwnzakhxdywuz --yes
  ```
  Skrip hanya menghapus SKU berawalan `SEED-` atau `PERF-`; akun pengguna dan skema database tidak dihapus.
  Penghapusan objek Storage dilakukan terpisah karena Supabase melarang `DELETE` langsung pada tabel `storage.objects`.
  Setelah SQL selesai, hasil `storage_path` dapat digunakan untuk menghapus berkas di Dashboard Supabase
  > Storage > `product-images`, atau melalui Storage API.

## 8. Daftar tes pgTAP minimal (T-112)

1. Pengguna tanpa login ditolak membaca tabel apa pun; `anon` hanya bisa `keepalive`.
2. Klien tidak bisa `update products set stock = ...` langsung.
3. Klien tidak bisa insert/update/delete di `transactions`, `transaction_items`, `stock_movements`.
4. `checkout` tunai: total, kembalian, stok berkurang, 1 baris `stock_movements` per barang.
5. `checkout` non tunai dengan `p_amount_received` terisi → `INVALID_PAYMENT`.
6. Pembulatan: harga 13.333 × 0,4 = 5.333; harga 5 × 0,1 = 1 (setengah ke atas).
7. `checkout` barang `pcs` dengan jumlah `0,5` → `QTY_NOT_INTEGER`.
8. `checkout` melebihi stok → `INSUFFICIENT_STOCK` dan tidak ada data tertulis (rollback).
9. Baris produk sama dua kali di `p_items` digabung dan dicek terhadap stok total.
10. `void_transaction`: stok kembali, tidak bisa void dua kali, alasan wajib.
11. `adjust_stock` tidak boleh membuat stok negatif.
12. `import_products`: satu baris salah membatalkan seluruh batch; stok awal tercatat `initial_import`.
13. `daily_report`: transaksi pukul 23:30 WIB dan 00:30 WIB masuk hari yang benar; transaksi void tidak masuk omzet.
