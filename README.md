# Kasir Toko

Aplikasi kasir (point of sale) untuk toko, dipakai 3 orang lewat HP. Mengelola barang bergambar dan stoknya, menghitung total belanja, menerima pembayaran tunai atau non tunai, menghitung kembalian, dan membuat laporan harian seluruh transaksi.

> "Kasir Toko" adalah nama sementara; ganti sesuai nama toko.
> **Status:** tahap perencanaan. Pembangunan mengikuti [TASKS.md](TASKS.md).

## Fitur

- Daftar barang bergambar dengan pencarian cepat, satuan **pcs** dan **meter** (jumlah desimal, misalnya `0,4`)
- Tambah dan kurangi stok dengan alasan, plus riwayat pergerakan stok
- Keranjang, total otomatis, **tunai** (uang diterima dan kembalian) atau **non tunai**
- Transaksi atomik: stok tidak pernah negatif; transaksi bisa dibatalkan (void) dengan alasan
- Laporan harian seluruh transaksi + ekspor CSV (untuk disimpan ke Google Drive)
- Impor barang dari CSV
- Bisa dipasang sebagai PWA dari Chrome di HP

Tidak termasuk di v1: cetak struk, barcode, diskon, offline, banyak cabang (lihat [PRD.md](PRD.md)).

## Teknologi

Svelte 5 + SvelteKit (mode SPA) + Vite · TypeScript · Tailwind CSS · Supabase (Postgres, Auth, Storage) · GitHub Actions.

V1 didistribusikan sebagai PWA; APK Android native tidak termasuk. Scaffold Capacitor yang masih ada di repo adalah kode lama di luar dukungan v1.

## Dokumen

| Berkas | Isi |
|---|---|
| [PRD.md](PRD.md) | Kebutuhan produk, aturan bisnis, target performa |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Arsitektur, struktur folder, alur, keputusan teknis |
| [TASKS.md](TASKS.md) | Daftar tugas per track dan rekomendasi jumlah orang |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Aturan Git dan kerja bersama agar tidak konflik |
| [docs/DATABASE.md](docs/DATABASE.md) | Skema, RLS, kontrak fungsi database |
| [docs/SECURITY.md](docs/SECURITY.md) | Model ancaman dan checklist keamanan |
| [docs/RUNBOOK.md](docs/RUNBOOK.md) | Keep-alive, backup, akun, rotasi kunci, pemecahan masalah |

## Mulai (untuk developer)

Prasyarat: Node.js LTS, Git, akun Supabase, dan (opsional) Supabase CLI + Docker untuk database lokal. Android Studio tidak diperlukan untuk v1.

```bash
git clone <url-repositori>
cd kasir-toko
npm install
cp .env.example .env      # isi PUBLIC_SUPABASE_URL dan PUBLIC_SUPABASE_ANON_KEY
npm run dev
```

Skrip yang akan tersedia setelah T-002 sampai T-009:

| Skrip | Fungsi |
|---|---|
| `npm run dev` | Jalankan mode pengembangan |
| `npm run build` | Build statis untuk deploy |
| `npm run lint` · `npm run check` · `npm run test` | Kualitas kode |
| `npm run db:types` | Hasilkan tipe TypeScript dari skema database (Track A) |

**Penting:** jangan pernah memasukkan kunci `service_role` ke `.env`, kode, atau repositori. Lihat [docs/SECURITY.md](docs/SECURITY.md).

## Memulai kerja bersama

1. Baca [CONTRIBUTING.md](CONTRIBUTING.md) dan [TASKS.md](TASKS.md).
2. Ambil satu tugas sesuai track Anda, buat branch `feat/T-xxx-singkat`, buka PR kecil.
