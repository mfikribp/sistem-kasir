# RUNBOOK — Prosedur Operasional

> Panduan untuk pemilik sistem saat aplikasi sudah dipakai. Pemilik: **Track D** (disusun di T-403, T-406), dijalankan oleh admin teknis.
> Terkait: [SECURITY.md](SECURITY.md) · [DATABASE.md](DATABASE.md)

## 1. Jadwal rutin

| Frekuensi | Kegiatan | Siapa |
|---|---|---|
| Harian (otomatis) | Keep-alive Supabase lewat GitHub Actions | Sistem |
| Harian (manual) | Ekspor CSV laporan harian → simpan ke Google Drive | Staf yang menutup toko |
| Mingguan | Dump database (bagian 3); cek email peringatan Supabase dan GitHub Actions | Admin |
| Bulanan | Uji restore dari dump (bagian 3.3); `npm audit` dan perbarui dependensi; cek penggunaan database/Storage di dashboard terhadap batas paket Free | Admin |
| Tiap kali ada libur panjang | Pastikan keep-alive tetap hijau, atau buka aplikasi sekali sebelum libur | Admin |

## 2. Keep-alive Supabase (agar project Free tidak dijeda)

Supabase menjeda project paket Free yang aktivitas database-nya terlalu sedikit selama 7 hari. Pemakaian normal toko sudah cukup, tetapi libur panjang bisa membuat project dijeda. Keep-alive adalah pengaman.

### 2.1 Berkas `.github/workflows/keepalive.yml`

```yaml
name: keepalive

on:
  schedule:
    - cron: "17 2 * * *"      # 02:17 UTC = 09:17 WIB, setiap hari
  workflow_dispatch: {}        # bisa dijalankan manual dari tab Actions

jobs:
  ping:
    runs-on: ubuntu-latest
    steps:
      - name: Panggil fungsi keepalive di Supabase
        env:
          SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
          SUPABASE_ANON_KEY: ${{ secrets.SUPABASE_ANON_KEY }}
        run: |
          set -euo pipefail
          response=$(curl --fail --silent --show-error --max-time 30 \
            -X POST "$SUPABASE_URL/rest/v1/rpc/keepalive" \
            -H "apikey: $SUPABASE_ANON_KEY" \
            -H "Authorization: Bearer $SUPABASE_ANON_KEY" \
            -H "Content-Type: application/json" \
            -d '{}')
          echo "Respons: $response"
          test "$response" = "true"
```

Catatan:
- Isi `SUPABASE_URL` dan `SUPABASE_ANON_KEY` di GitHub: **Settings → Secrets and variables → Actions**.
- Jika memakai kunci jenis baru (publishable), periksa dokumentasi Supabase terbaru tentang header yang diperlukan; untuk kunci tersebut biasanya cukup header `apikey`.
- Fungsi `keepalive()` menjalankan query sungguhan ke database ([DATABASE.md](DATABASE.md) bagian 4.6). Sekadar membuka domain tidak dihitung sebagai aktivitas database.
- GitHub dapat menonaktifkan workflow terjadwal pada repositori **publik** yang tidak ada aktivitasnya lama. Jika repositori publik, cek tab Actions tiap bulan; bila repositori privat, risiko ini tidak berlaku, tetapi tetap cek.
- Cadangan kedua (opsional): layanan cron eksternal (misalnya cron-job.org) yang memanggil URL yang sama.

### 2.2 Verifikasi
- Tab **Actions** di GitHub: run harian berstatus hijau.
- Aktifkan notifikasi email GitHub untuk workflow yang gagal.
- Jangan abaikan email peringatan "project akan dijeda" dari Supabase; itu tanda keep-alive tidak bekerja.

### 2.3 Jika project sudah dijeda
1. Buka dashboard Supabase → pilih project → **Resume project**.
2. Tunggu sampai status aktif, lalu jalankan workflow keep-alive secara manual (`workflow_dispatch`).
3. Ada batas waktu untuk memulihkan project yang dijeda; segera pulihkan, jangan dibiarkan lama (cek dokumentasi Supabase untuk batas terbaru).
4. Cari tahu mengapa keep-alive gagal dan perbaiki.

## 3. Backup dan restore

Paket Free tidak punya backup otomatis. Lapisan cadangan kita:

1. **Ekspor CSV laporan harian** ke Google Drive (data transaksi per hari).
2. **Dump database mingguan** (seluruh tabel, termasuk stok dan riwayat).
3. **Gambar produk** di Storage tidak ikut dump; jika hilang, gambar harus diunggah ulang. Simpan foto asli barang di Drive bila penting.

### 3.1 Dump database
Dari komputer admin yang sudah memasang klien PostgreSQL (`pg_dump`). Ambil connection string dari dashboard Supabase (menu **Connect**); jika jaringan tidak mendukung koneksi langsung, gunakan connection string pooler.

```bash
# DB_URL = connection string database (jangan di-commit, simpan di .env.admin)
# Format: DB_URL='postgresql://postgres.PROJECT:KATA_SANDI@HOST:5432/postgres'
./scripts/backup.sh
# atau langsung:
pg_dump "$DB_URL" --schema=public --format=custom --no-owner \
  --file="kasir-$(date '+%F-%H%M%S').dump"
```

Simpan hasilnya di tempat aman di luar repositori (Drive pribadi atau disk eksternal), minimal 4 minggu terakhir.

### 3.2 Catatan akun (schema `auth`)
Dump di atas hanya schema `public`. Akun di Supabase Auth dibuat ulang lewat `scripts/create-user.mjs` bila perlu. Simpan daftar username (bukan password) di catatan admin.

### 3.3 Uji restore (bulanan)
1. Buat database kosong (project Supabase uji atau PostgreSQL lokal).
2. Jika database masih benar-benar kosong (tanpa skema `public`), siapkan ekstensi `pg_trgm` dan skema `auth`, lalu restore skema sekaligus data dengan:
   ```bash
   pg_restore --dbname="$TEST_DB_URL" --schema=public --no-owner --no-privileges --exit-on-error kasir-YYYY-MM-DD-HHMMSS.dump
   ```
   (Flag `--no-privileges` wajib agar tidak gagal pada `ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin`.) Jika migrasi dari `supabase/migrations` sudah dijalankan lebih dulu, restore datanya saja dengan `--data-only --no-owner --no-privileges --disable-triggers`.
3. Bandingkan: jumlah barang, jumlah transaksi, dan total omzet satu hari acak dengan laporan CSV di Drive.
4. Catat hasil uji di catatan admin. **Backup yang belum pernah diuji dianggap belum ada.**

## 4. Mengelola akun

Memakai skrip admin lokal (membutuhkan `.env.admin` berisi `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY`; **jangan pernah** menjalankannya di CI atau meng-commit berkasnya). Skrip dibuat di T-114.

| Kebutuhan | Cara |
|---|---|
| Buat akun baru | `node scripts/create-user.mjs --username kasir1 --name "Andi"` (membuat email internal, auto-confirm, dan profil) |
| Ubah username login | `node scripts/rename-username.mjs --username kasir1 --new-username kasir_andi` (mengubah email internal tanpa mengubah UUID maupun riwayat transaksi; `display_name` tetap terpisah di `profiles`) |
| Reset password | `node scripts/reset-password.mjs --username kasir1` |
| Nonaktifkan akun | `node scripts/ban-user.mjs --username kasir1` (atau tambah `--unban` untuk mengaktifkan kembali) |
| Hapus akun | Hindari bila akun sudah punya transaksi; nonaktifkan saja (data riwayat memerlukan profil) |

Catatan: halaman login menerima **username** (dipetakan ke `<username>@biban.com`) maupun **email** lengkap.

### HP hilang atau dicuri
1. **Segera** nonaktifkan akun pemilik HP (tabel di atas), lalu buat ulang akun dengan password baru bila orangnya perlu lanjut bekerja.
2. Sesi yang sudah terbuka berhenti saat token akses berikutnya diperbarui (maksimal sekitar masa berlaku token; periksa pengaturan masa berlaku JWT di Auth).
3. Tinjau riwayat transaksi dan pergerakan stok akun tersebut sejak waktu HP terakhir terlihat.
4. Jika ragu kunci bocor, lanjut ke rotasi kunci (bagian 5).

## 5. Rotasi kunci rahasia

Lakukan bila kunci diduga bocor, ada orang keluar dari tim, atau setiap 6–12 bulan.

1. Buat kunci baru di dashboard Supabase (Settings → API). Mengganti rahasia JWT atau kunci anon dapat membuat semua sesi berakhir; PWA memakai nilai baru setelah deploy selesai.
2. Perbarui nilai di: variabel lingkungan hosting, GitHub Secrets (`SUPABASE_URL`, `SUPABASE_ANON_KEY`), dan `.env`/`.env.admin` lokal.
3. Build dan deploy ulang web/PWA, lalu pastikan ketiga HP memuat versi baru dari domain HTTPS resmi.
4. Ganti password database dan token akses CLI bila ikut bocor.
5. Jalankan keep-alive manual dan uji login serta satu transaksi.

## 6. Merilis versi baru

**Web/PWA:**
- Hubungkan repositori ke hosting statis (Cloudflare Pages atau Netlify) dengan branch produksi `main`, perintah build `npm run build`, dan direktori output `build`.
- Isi variabel lingkungan di dashboard hosting: `PUBLIC_SUPABASE_URL` dan `PUBLIC_SUPABASE_ANON_KEY` (jangan pernah mengisi `service_role`).
- Header keamanan (`static/_headers`) dan Content Security Policy (`svelte.config.js`) otomatis ikut terpasang; setiap merge ke `main` memicu deploy otomatis lewat HTTPS.
- Untuk memasang di Android, buka domain produksi HTTPS melalui Chrome lalu pilih **Install app** atau **Add to Home screen**. PWA adalah satu-satunya jalur distribusi v1; APK dan keystore tidak diperlukan.

**Database:** setelah PR migrasi di-merge, pemilik Track A menjalankan `supabase db push` ke project produksi **setelah** membuat dump. Migrasi yang sudah dijalankan tidak diedit; koreksi dibuat sebagai migrasi baru.

## 7. Masalah umum

| Gejala | Penyebab umum | Tindakan |
|---|---|---|
| Aplikasi tidak bisa memuat data | Project dijeda, atau internet mati | Cek dashboard Supabase; bagian 2.3 |
| "Stok tidak cukup" padahal barang ada | Stok di HP lama; kasir lain baru menjual | Muat ulang daftar; cek riwayat pergerakan stok barang itu |
| Stok fisik tidak sama dengan sistem | Salah hitung, barang rusak/hilang | Koreksi lewat Tambah/Kurangi stok dengan alasan; **jangan edit tabel langsung** |
| Salah input transaksi | Barang atau jumlah keliru | Void transaksi dengan alasan, lalu buat transaksi baru |
| Laporan harian tanggalnya bergeser | Zona waktu | Pastikan fungsi memakai `Asia/Jakarta`; periksa tes #13 di DATABASE.md |
| Workflow keep-alive gagal | Secret salah atau fungsi belum dibuat | Periksa secrets, jalankan manual, lihat log |
| PWA belum memuat konfigurasi setelah rotasi kunci | Deploy belum selesai atau PWA masih memakai versi lama | Pastikan deploy sukses, lalu tutup dan buka kembali PWA atau muat ulang dari Chrome |

## 8. Kontak dan catatan admin (isi sendiri)

- Pemilik sistem / admin teknis: `…`
- Lokasi dump database: `…`
- Daftar username staf: `…`
- Tanggal uji restore terakhir: `…`
