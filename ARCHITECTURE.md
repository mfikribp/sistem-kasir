# ARCHITECTURE — Sistem Kasir Toko

> Dokumen terkait: [PRD.md](PRD.md) · [TASKS.md](TASKS.md) · [docs/DATABASE.md](docs/DATABASE.md) · [docs/SECURITY.md](docs/SECURITY.md) · [CONTRIBUTING.md](CONTRIBUTING.md)

## 1. Prinsip

1. **Performa dulu.** Bundle kecil, data sedikit per permintaan, gambar ringan, satu kali jalan ke server untuk hal penting.
2. **Database sebagai penjaga kebenaran.** Harga, total, stok, dan validasi pembayaran diputuskan di Postgres, bukan di HP.
3. **Sederhana untuk 3 pengguna.** Tidak ada server buatan sendiri; aplikasi statis berbicara langsung ke Supabase.
4. **Modular per fitur.** Satu fitur = satu folder = satu pemilik, supaya beberapa orang bisa bekerja tanpa konflik.

## 2. Gambaran sistem

```mermaid
flowchart LR
    HP["HP kasir<br/>PWA atau APK Capacitor"] -->|HTTPS| API["Supabase API"]
    API --> AUTH["Supabase Auth"]
    API --> DB[("Postgres<br/>tabel, RLS, fungsi RPC")]
    API --> ST["Storage<br/>gambar barang"]
    GH["GitHub Actions<br/>keep-alive harian"] -->|"rpc keepalive"| API
    HP -->|"ekspor CSV"| DRIVE["Google Drive<br/>lewat menu Bagikan"]
```

Tidak ada backend buatan sendiri. "Backend" adalah Postgres: tabel, aturan akses (RLS), dan fungsi (RPC) yang dipanggil dari aplikasi.

## 3. Teknologi

| Lapisan | Pilihan | Alasan |
|---|---|---|
| UI | **Svelte 5** | Dikompilasi ke JS kecil tanpa virtual DOM, ringan di HP menengah ke bawah |
| Kerangka | **SvelteKit mode SPA** (`adapter-static`, `ssr = false`), dibangun dengan **Vite** | Tetap Svelte + Vite, tanpa server. Routing berbasis file menghilangkan satu berkas router pusat yang rawan konflik |
| Bahasa | TypeScript | Tipe dari skema database mengurangi bug |
| Gaya | Tailwind CSS | CSS final kecil, cepat dibuat |
| Data klien | `@supabase/supabase-js` + TanStack Query (Svelte) | Cache, "tampilkan data lama dulu lalu perbarui", dedup permintaan |
| Backend | Supabase: Postgres, Auth, Storage | Dipilih pengguna |
| PWA | `@vite-pwa/sveltekit` (service worker, manifest) | Bisa dipasang di layar utama, cache app shell dan thumbnail |
| APK | Capacitor (Android) | Pembungkus WebView, memuat aset lokal sehingga cepat dibuka |
| Kompres gambar | `browser-image-compression` (atau canvas manual) | Resize Storage Supabase hanya di paket Pro ke atas |
| CSV | `papaparse` | Parsing CSV impor di sisi klien |
| Tes | Vitest (unit), Playwright (e2e ringan), pgTAP via `supabase test db` (database) | Lihat bagian 11 |
| CI | GitHub Actions | Lint, typecheck, tes, build |
| Hosting statis | Cloudflare Pages / Netlify / Vercel (pilih saat T-407) | Gratis, HTTPS otomatis |

Versi paket dipasang saat setup (T-002) dan dikunci lewat `package-lock.json`; gunakan `npm ci` di CI.

## 4. Struktur repositori

```
kasir-toko/
├─ src/
│  ├─ routes/                      # Routing berbasis file (tiap folder = satu pemilik)
│  │  ├─ +layout.svelte            # Shell + navigasi bawah (Integrator)
│  │  ├─ +layout.ts                # ssr=false, guard login (Integrator)
│  │  ├─ login/                    # (Integrator)
│  │  ├─ kasir/                    # Track B
│  │  ├─ riwayat/                  # Track B
│  │  ├─ produk/                   # Track C
│  │  └─ laporan/                  # Track D
│  └─ lib/
│     ├─ features/                 # Logika per fitur, dimiliki satu track
│     │  ├─ kasir/                 #   components/, stores/, api.ts, types.ts
│     │  ├─ produk/                #   (termasuk stok, gambar, impor)
│     │  └─ laporan/
│     ├─ shared/                   # Dipakai semua fitur (Integrator, ubah via PR kecil)
│     │  ├─ ui/                    #   Button, Input, Modal, Toast, InputAngka, ...
│     │  ├─ utils/                 #   money.ts, qty.ts, date.ts, errors.ts
│     │  └─ auth/                  #   store sesi, guard
│     └─ supabase/
│        ├─ client.ts              # Satu-satunya tempat membuat klien Supabase
│        └─ database.types.ts      # DIHASILKAN, jangan diedit tangan
├─ supabase/                       # Track A
│  ├─ migrations/                  # Berkas SQL bertimestamp, tidak diedit setelah merge
│  ├─ tests/                       # Tes pgTAP
│  └─ seed.sql                     # Data contoh untuk pengembangan
├─ android/                        # Dibuat Capacitor (Track D)
├─ scripts/                        # Skrip admin lokal (reset password, backup)
├─ docs/                           # DATABASE.md, SECURITY.md, RUNBOOK.md
├─ .github/
│  ├─ workflows/                   # ci.yml, keepalive.yml
│  └─ CODEOWNERS
├─ .env.example
└─ PRD.md · ARCHITECTURE.md · TASKS.md · CONTRIBUTING.md · README.md
```

## 5. Lapisan di frontend

```
routes/*  (halaman, tipis)
   └─ lib/features/<fitur>/components + stores   (tampilan dan state)
        └─ lib/features/<fitur>/api.ts            (satu-satunya yang memanggil Supabase)
             └─ lib/supabase/client.ts            (klien tunggal)
```

Aturan:
- **Komponen tidak memanggil Supabase langsung.** Semua lewat `api.ts` fitur tersebut. Ini membuat tes dan penggantian data tiruan mudah, dan error dipetakan di satu tempat.
- Fitur **tidak mengimpor dari fitur lain**. Kalau dua fitur butuh hal yang sama, pindahkan ke `lib/shared/` lewat PR kecil.
- Nilai uang dan jumlah selalu lewat `shared/utils/money.ts` dan `qty.ts`.

### Uang dan jumlah desimal
- Semua uang berupa **bilangan bulat rupiah** (`bigint` di database).
- Jumlah barang meter memakai `numeric(12,3)`. Di klien, jumlah dihitung sebagai bilangan bulat per-seribu agar tidak kena galat desimal JavaScript (contoh `0,1 + 0,2`):
  `subtotalPratinjau = floor((harga × qtyPerSeribu + 500) / 1000)`
- Itu hanya **pratinjau**. Total resmi dihitung ulang di database saat checkout.
- Input angka menerima koma sebagai pemisah desimal dan menolak lebih dari 3 desimal.

## 6. Backend: Postgres

Detail tabel, aturan, dan kontrak fungsi ada di [docs/DATABASE.md](docs/DATABASE.md). Ringkasnya:

| Hal | Cara |
|---|---|
| Kebenaran data | Constraint (stok ≥ 0, harga ≥ 0, aturan tunai/non tunai) |
| Akses | RLS default tolak; hanya pengguna login yang boleh |
| Stok | Hanya berubah lewat fungsi (`checkout`, `void_transaction`, `adjust_stock`, `import_products`); hak update kolom `stock` dicabut dari klien |
| Transaksi | Hanya dibuat lewat `checkout`; tidak bisa diubah/dihapus dari klien |
| Laporan | Fungsi `daily_report(tanggal)` dengan zona waktu `Asia/Jakarta` |
| Keep-alive | Fungsi `keepalive()` ringan dan boleh dipanggil tanpa login |

## 7. Alur checkout

```mermaid
sequenceDiagram
    actor K as Kasir
    participant A as Aplikasi Svelte
    participant P as Supabase API
    participant D as Postgres RPC checkout
    K->>A: Tekan Selesai
    A->>P: rpc checkout dengan items, metode, uang diterima
    P->>D: jalankan fungsi dengan identitas kasir
    D->>D: kunci baris barang, cek stok dan jumlah
    D->>D: hitung subtotal dan total, cek pembayaran
    D->>D: simpan transaksi, item, pergerakan stok, kurangi stok
    D-->>P: id, nomor, total, kembalian
    P-->>A: hasil
    A-->>K: Tampilkan sukses dan kembalian
```

Seluruh langkah di dalam database berjalan dalam **satu transaksi SQL**: berhasil semua atau batal semua.

## 8. Konkurensi

- Saat checkout, baris `products` yang terlibat dikunci (`SELECT ... FOR UPDATE`) **dengan urutan `id` tetap** agar dua kasir tidak saling mengunci (deadlock).
- Constraint `stock >= 0` menjadi pengaman terakhir.
- Dua kasir menjual barang terakhir bersamaan: yang kedua mendapat error `INSUFFICIENT_STOCK` dan aplikasi memuat ulang stok.
- Refetch setelah checkout dipakai alih-alih Realtime (lebih ringan, cukup untuk 3 pengguna).

## 9. Strategi performa

| Area | Tindakan |
|---|---|
| Bundle | SPA statis, route di-lazy-load, tanpa pustaka besar yang tidak perlu |
| Region | Project Supabase dibuat di region **Singapore (Southeast Asia)**. Region sulit diubah setelah dibuat |
| Daftar barang | Pagination 30 baris, infinite scroll, hanya kolom yang dibutuhkan; virtualisasi hanya jika terukur perlu |
| Pencarian | `ILIKE` didukung index trigram (`pg_trgm`) di database, ketikan di-debounce ~250 ms, hasil dibatasi |
| Gambar | Dua ukuran dibuat di HP saat upload: thumbnail ±200 px (≤30 KB) untuk daftar, ±800 px untuk detail; `loading="lazy"`; nama file berversi sehingga cache bisa panjang |
| Cache | TanStack Query (stale-while-revalidate) + service worker untuk app shell dan thumbnail |
| Checkout | Satu panggilan RPC |
| Index DB | Nama (trigram), `created_at` transaksi, `transaction_id`, `product_id` |

## 10. Penanganan error

Fungsi database melempar error dengan **kode teks stabil** pada `message` (misalnya `INSUFFICIENT_STOCK`). `shared/utils/errors.ts` memetakan kode ke pesan Indonesia.

| Kode | Pesan untuk pengguna (contoh) |
|---|---|
| `NOT_AUTHENTICATED` | Sesi berakhir, silakan login lagi |
| `EMPTY_CART` | Keranjang masih kosong |
| `INVALID_QTY` / `QTY_NOT_INTEGER` | Jumlah tidak valid |
| `PRODUCT_NOT_FOUND` / `PRODUCT_INACTIVE` | Barang tidak tersedia |
| `INSUFFICIENT_STOCK` | Stok tidak cukup |
| `AMOUNT_REQUIRED` / `AMOUNT_TOO_LOW` | Uang diterima belum cukup |
| `REASON_REQUIRED` | Alasan wajib diisi |
| `ALREADY_VOIDED` | Transaksi sudah dibatalkan |

Daftar lengkap ada di [docs/DATABASE.md](docs/DATABASE.md). Error jaringan ditampilkan sebagai "Tidak ada koneksi" dan **keranjang tidak dihapus** supaya kasir bisa mengulang.

## 11. Pengujian

| Jenis | Alat | Yang diuji | Pemilik |
|---|---|---|---|
| Unit | Vitest | `money.ts`, `qty.ts`, pemetaan error, ekspor CSV | Pemilik berkasnya |
| Database | pgTAP | RLS, `checkout` (stok, pembulatan, tunai/non tunai), `void`, `adjust_stock`, `import_products` | Track A |
| E2E ringan | Playwright | Login, transaksi tunai, transaksi non tunai, laporan | Track D |
| Manual | Checklist | UAT di HP toko (T-501) | Semua |

CI wajib hijau sebelum merge: lint, `svelte-check`, Vitest, build.

## 12. Konfigurasi dan lingkungan

| Variabel | Dipakai di | Rahasia? |
|---|---|---|
| `PUBLIC_SUPABASE_URL` | Aplikasi, CI | Tidak |
| `PUBLIC_SUPABASE_ANON_KEY` (kunci anon/publishable) | Aplikasi, CI keep-alive | Tidak rahasia, tapi dibatasi RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | **Hanya** komputer admin (`.env.admin`, di-gitignore) untuk `scripts/` | **Sangat rahasia, jangan masuk repositori, CI, atau aplikasi** |
| `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD` | Komputer admin untuk `supabase db push`/dump | Rahasia |

Disarankan memisahkan project **dev** dan **prod** di Supabase. Periksa batas jumlah project aktif di paket Free; alternatifnya Supabase CLI lokal (butuh Docker).

## 13. Deployment

1. **Web/PWA:** `npm run build` menghasilkan folder statis, dideploy ke hosting statis.
2. **APK:** `npx cap sync android`, build di Android Studio (debug untuk uji, release bertanda tangan untuk dipakai).
3. **Database:** migrasi dijalankan manual oleh pemilik Track A dengan `supabase db push` setelah PR migrasi di-merge.
4. **Keep-alive:** workflow GitHub Actions terjadwal harian.

## 14. Catatan keputusan arsitektur (ADR singkat)

| # | Keputusan | Alasan | Konsekuensi |
|---|---|---|---|
| ADR-01 | Logika kritis (harga, total, stok) di fungsi Postgres | Tidak bisa dimanipulasi dari HP, atomik | SQL perlu dites dengan baik |
| ADR-02 | SvelteKit mode SPA | Svelte + Vite tanpa server; routing berbasis file | Tidak ada SSR (memang tidak dibutuhkan) |
| ADR-03 | Tanpa Edge Functions di v1 | Kurangi bagian bergerak | Upload otomatis ke Drive menunggu v1.1 |
| ADR-04 | Stok hanya berubah lewat fungsi | Mencegah stok salah | Semua perubahan stok harus punya fungsi |
| ADR-05 | Thumbnail dibuat di HP | Resize Storage hanya paket Pro ke atas | HP sedikit bekerja saat upload |
| ADR-06 | Akun lewat Supabase Auth dengan email internal | Aman tanpa membuat sistem login sendiri | Reset password lewat skrip admin, bukan email |
| ADR-07 | Paket Free + keep-alive | Skala toko saat ini | Tinjau ulang bila toko berkembang atau butuh backup otomatis |
| ADR-08 | Offline ditunda | Kompleksitas sinkronisasi stok | Kasir butuh internet |

## 15. Peta kepemilikan

| Area | Track | Catatan |
|---|---|---|
| `supabase/**`, `docs/DATABASE.md` | A — Database & Backend | Satu-satunya yang membuat migrasi |
| `src/routes/kasir`, `riwayat`, `lib/features/kasir` | B — Kasir | |
| `src/routes/produk`, `lib/features/produk` | C — Produk & Stok | |
| `src/routes/laporan`, `lib/features/laporan`, `.github/workflows`, `android/`, PWA, `docs/RUNBOOK.md` | D — Laporan, Infra, Mobile | |
| `src/lib/shared/**`, `src/routes/+layout*`, `src/routes/login` | Integrator | Biasanya dipegang Track B |

Pembagian dan aturan kolaborasi selengkapnya ada di [TASKS.md](TASKS.md) dan [CONTRIBUTING.md](CONTRIBUTING.md).
