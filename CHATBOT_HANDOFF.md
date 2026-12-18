# CHATBOT HANDOFF - Sistem Kasir Toko

## Rangkuman Hasil Pengerjaan

Pekerjaan sebelumnya telah menghasilkan kondisi berikut:

- T-207 telah diperkuat untuk pengalaman mobile melalui [src/app.css](src/app.css):
  - Lebar minimum aman sebesar 320 px.
  - Tinggi viewport memakai `100dvh`.
  - Overflow horizontal dicegah.
  - Input tetap memakai ukuran 16 px untuk mengurangi zoom otomatis.
  - Overscroll dan tap highlight disesuaikan untuk penggunaan HP.
- T-406 telah diperkuat:
  - [scripts/backup.sh](scripts/backup.sh) menghasilkan nama dump dengan tanggal dan jam.
  - File dump kosong dibersihkan jika proses gagal.
  - [docs/RUNBOOK.md](docs/RUNBOOK.md) diperjelas mengenai format `DB_URL`, dump, dan restore.
- Konfigurasi lint dan format diperbaiki:
  - [.prettierrc](.prettierrc)
  - [.prettierignore](.prettierignore)
  - [eslint.config.js](eslint.config.js)
- Validasi lokal berhasil:
  - `npm run lint` lulus.
  - `npm run format:check` lulus.
  - `npm run check` lulus dengan 0 error dan 0 warning.
  - `npm run test` lulus dengan 22 file tes dan 208 tes.
  - `npm run build` lulus.
  - `npm audit --omit=dev` menemukan 0 kerentanan.
  - Preview produksi mengembalikan HTTP 200 untuk `/login` dan `manifest.webmanifest`.
- Semua perubahan yang sudah ada telah masuk staging. Belum ada commit baru.
- `.env` dan `.env.admin` tetap terabaikan Git dan tidak masuk staging.

## Perintah untuk Chatbot Baru

```text
Lanjutkan proyek Sistem Kasir Toko dari fase release.

Mulai dengan membaca:
- TASKS.md
- PRD.md
- docs/SECURITY.md
- docs/RUNBOOK.md
- docs/DATABASE.md

Kerjakan berurutan:
1. T-501 - Uji Penerimaan (UAT) di HP toko.
2. T-502 - Uji performa dengan 10.000 barang dan Lighthouse.
3. T-503 - Tinjauan keamanan lengkap.
4. T-504 - Go-live hanya jika ketiga tahap sebelumnya memiliki bukti lulus.

Jangan menandai status tugas selesai hanya berdasarkan perubahan kode.
Sertakan bukti per skenario, hasil perintah, temuan, dan langkah reproduksi.
```

## Langkah T-501 - UAT

Uji skenario berikut pada HP toko nyata:

- Login dengan akun staf.
- Tambah barang bergambar.
- Tambah stok.
- Transaksi tunai untuk barang pcs.
- Transaksi tunai untuk barang meter dengan jumlah 0,4.
- Transaksi non tunai.
- Void transaksi beserta alasan.
- Barang stok 0 tidak dapat ditambahkan.
- Dua kasir mencoba membeli barang stok terakhir secara bersamaan.
- Laporan harian dan ekspor CSV ke Google Drive.
- Putus sinyal saat pembayaran, lalu pastikan keranjang tetap aman.
- Periksa sentuhan, scroll, zoom input, loading, empty state, dan error state.

Catat temuan sebagai issue atau di tempat yang ditentukan pemilik proyek.

## Langkah T-502 - Performa

Prasyarat:

- Docker Desktop aktif.
- Supabase lokal atau project development aktif.
- Project produksi tidak boleh dipakai untuk seed performa.
- `supabase/seed_perf.sql` hanya dijalankan pada database development yang sudah diizinkan.

Ukur dan catat:

- Waktu daftar barang pertama dengan jaringan 4G, target maksimal 1,5 detik.
- Waktu pencarian setelah berhenti mengetik pada 10.000 barang, target maksimal 500 ms.
- Waktu checkout dengan jaringan 4G, target maksimal 2 detik.
- JavaScript awal setelah gzip, target awal maksimal 150 KB.
- Ukuran thumbnail, target maksimal 30 KB.
- Kelancaran di HP Android kelas menengah ke bawah.
- Hasil Lighthouse.

Jangan menjalankan skrip seed pada project produksi.

## Langkah T-503 - Keamanan

Kerjakan checklist di [docs/SECURITY.md](docs/SECURITY.md).

Minimal wajib memverifikasi:

- RLS aktif pada seluruh tabel public.
- Hak anonymous/authenticated sesuai kontrak database.
- Tidak ada hak update langsung pada kolom stock.
- Semua function security definer aman dan hak execute dibatasi.
- Constraint stok, harga, tunai/non tunai, dan void masih benar.
- pgTAP lulus.
- Service-role key tidak ada di repository, build, CI, atau kode aplikasi.
- Hosting memaksa HTTPS dan CSP berlaku.
- PWA dipasang melalui domain HTTPS resmi.
- Backup dan restore pernah diuji.
- Keep-alive dan prosedur reset akun dapat dibuktikan.

## Langkah T-504 - Go-live

Lanjutkan go-live hanya setelah T-501, T-502, T-503, dan T-406 selesai.

Verifikasi akhir:

- Barang nyata sudah diimpor.
- Stok awal disamakan dengan hitung fisik.
- Tiga staf memiliki akun individual.
- PWA terpasang pada Chrome HP melalui domain resmi.
- Satu sesi pelatihan singkat telah dilakukan.
- Dump database pertama sudah dibuat.
- Admin memegang RUNBOOK.

## Batasan

- Jangan mengungkap service-role key, publishable key sensitif, `DB_URL`, password, atau isi file environment.
- Jangan commit `.env`, `.env.admin`, `.dump`, `.keystore`, atau `.jks`.
- Jangan menjalankan migrasi atau reset data tanpa persetujuan environment dan database yang jelas.
- Jangan seed atau menguji performa pada project produksi.
- Jangan mengubah task menjadi selesai tanpa bukti pengujian.
- Jangan menjalankan perintah destruktif, seperti reset atau checkout berisiko, tanpa persetujuan eksplisit.
- UAT HP, Lighthouse, 4G, restore, akun produksi, dan domain HTTPS memerlukan tindakan manual admin.
- Docker Desktop harus aktif sebelum Supabase lokal dan pgTAP dapat dijalankan.
