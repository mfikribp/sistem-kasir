# Sistem Kasir

Aplikasi kasir (point of sale) berbasis web untuk toko kecil. Dirancang untuk dipakai oleh hingga tiga petugas melalui HP untuk mengelola produk, mencatat penjualan, mengontrol stok, dan melihat laporan harian.

> Nama **Sistem Kasir** adalah nama proyek sementara dan dapat disesuaikan dengan nama toko.
>
> **Status:** tahap pengembangan. Rincian implementasi tersedia di [TASKS.md](TASKS.md).

## Gambaran proyek

Sistem ini menyediakan:

- Katalog produk bergambar dengan pencarian cepat dan satuan **pcs** atau **meter** (desimal, misalnya `0,4`)
- Penambahan dan pengurangan stok beserta alasan serta riwayat pergerakan
- Keranjang belanja dengan perhitungan total otomatis
- Pembayaran tunai dan non-tunai, termasuk penghitungan kembalian
- Pembatalan transaksi (*void*) beserta alasan
- Laporan harian semua transaksi dan ekspor CSV
- Impor produk dari CSV
- Dukungan PWA agar dapat dipasang dari Chrome pada perangkat Android

Fitur yang belum termasuk pada versi 1 adalah cetak struk, barcode, diskon, penggunaan offline, dan banyak cabang. Persyaratan lengkap tersedia di [PRD.md](PRD.md).

## Teknologi

- Svelte 5 dan SvelteKit 2 dalam mode SPA
- Vite 6 dan TypeScript
- Tailwind CSS 4
- Supabase untuk Postgres, autentikasi, dan penyimpanan berkas
- Vitest, ESLint, Prettier, dan Husky
- GitHub Actions untuk integrasi berkelanjutan
- PWA melalui `@vite-pwa/sveltekit`

## Prasyarat

- Node.js 22 sesuai [.nvmrc](.nvmrc)
- npm
- Git
- Akun dan project Supabase untuk koneksi database nyata
- Opsional: Docker dan Supabase CLI untuk pengembangan database lokal

Android Studio tidak diperlukan untuk versi PWA saat ini. Direktori dan konfigurasi `android/` merupakan kode lama dan belum menjadi target dukungan versi 1.

## Memulai pengembangan

1. Kloning repository dan masuk ke folder proyek:

   ```bash
   git clone https://github.com/mfikribp/sistem-kasir.git
   cd sistem-kasir
   ```

2. Gunakan versi Node yang ditentukan:

   ```bash
   nvm use
   ```

3. Pasang dependensi:

   ```bash
   npm install
   ```

4. Buat berkas environment lokal:

   ```bash
   cp .env.example .env
   ```

5. Isi nilai berikut di `.env`:

   ```env
   PUBLIC_SUPABASE_URL=https://project-id.supabase.co
   PUBLIC_SUPABASE_ANON_KEY=anon-key-project-anda
   PUBLIC_USE_MOCK=false
   ```

6. Jalankan aplikasi:

   ```bash
   npm run dev
   ```

Aplikasi akan tersedia pada alamat yang ditampilkan Vite, biasanya `http://localhost:5173`.

### Menjalankan tanpa Supabase

Untuk pengembangan frontend sebelum fungsi database tersedia, gunakan data tiruan:

```env
PUBLIC_USE_MOCK=true
```

Kontrak API dan fixture tiruan ada di struktur fitur pada `src/lib/features`. Setelah backend siap, ubah kembali nilai menjadi `false`.

> Jangan pernah menempatkan kunci `service_role`, token, keystore, atau data rahasia lain di `.env`, kode sumber, issue, atau pull request. Hanya nilai `PUBLIC_*` yang boleh digunakan oleh frontend.

## Perintah pengembangan

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Menjalankan server pengembangan |
| `npm run build` | Membuat build produksi statis |
| `npm run preview` | Meninjau build produksi secara lokal |
| `npm run check` | Menjalankan sinkronisasi Svelte dan pemeriksaan tipe |
| `npm run lint` | Menjalankan ESLint |
| `npm run format:check` | Memeriksa format dengan Prettier |
| `npm run format` | Memformat semua berkas yang didukung |
| `npm run test` | Menjalankan pengujian sekali |
| `npm run test:watch` | Menjalankan pengujian dalam mode watch |
| `npm run db:types` | Menghasilkan tipe database Supabase |

## Struktur ringkas

```text
src/routes/       Halaman dan layout SvelteKit
src/lib/features/ Fitur kasir, produk, riwayat, dan laporan
src/lib/shared/   Komponen, utilitas, dan kode lintas fitur
supabase/         Migrasi dan konfigurasi Supabase
static/           Aset statis
android/          Proyek native lama di luar target v1
```

Aturan kepemilikan folder, alur Git, dan pembagian pekerjaan dijelaskan di [CONTRIBUTING.md](CONTRIBUTING.md).

## Dokumentasi

| Berkas | Isi |
|---|---|
| [PRD.md](PRD.md) | Persyaratan produk dan aturan bisnis |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Arsitektur, struktur folder, dan keputusan teknis |
| [TASKS.md](TASKS.md) | Pembagian tugas dan urutan implementasi |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Alur kerja Git dan aturan kolaborasi |
| [docs/DATABASE.md](docs/DATABASE.md) | Skema, RLS, dan kontrak fungsi database |
| [docs/SECURITY.md](docs/SECURITY.md) | Model ancaman dan checklist keamanan |
| [docs/RUNBOOK.md](docs/RUNBOOK.md) | Operasi, backup, akun, dan pemecahan masalah |

## Kontribusi

1. Pilih satu tugas dan baca kriteria selesai di [TASKS.md](TASKS.md).
2. Ikuti alur branch dan aturan folder di [CONTRIBUTING.md](CONTRIBUTING.md).
3. Pastikan lint, pemeriksaan tipe, pengujian, dan build lulus sebelum membuka PR.
4. Uji tampilan pada layar HP sekitar 360 px dan gunakan format antarmuka berbahasa Indonesia.
