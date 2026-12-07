# SECURITY — Keamanan Sistem Kasir

> Sistem ini dipakai di toko sungguhan, jadi keamanan adalah syarat rilis, bukan tambahan. Dokumen ini adalah **checklist wajib** sebelum go-live (T-503).
> Terkait: [DATABASE.md](DATABASE.md) · [RUNBOOK.md](RUNBOOK.md) · [../ARCHITECTURE.md](../ARCHITECTURE.md)

## 1. Apa yang dilindungi

| Aset | Risiko utama |
|---|---|
| Data penjualan dan stok | Dibaca atau diubah orang tak berwenang; hilang |
| Akun 3 staf | Password lemah atau bocor; HP hilang |
| Integritas stok dan total | Dimanipulasi dari HP (harga/stok palsu) |
| Kunci rahasia (`service_role`, token) | Bocor lewat kode, repositori, atau CI |

## 2. Model ancaman singkat

| Ancaman | Contoh | Pertahanan |
|---|---|---|
| Orang luar dengan kunci anon (kunci ini **publik** di dalam aplikasi) | Memanggil API Supabase langsung | RLS default tolak; semua tabel hanya untuk pengguna login; pendaftaran publik dimatikan |
| Staf/HP yang dimodifikasi | Mengirim harga 1 rupiah atau stok negatif | Harga dan total dihitung di database (`checkout`); constraint `stock >= 0`; stok tidak bisa di-update langsung |
| Akun bocor | Password ditebak | Password kuat, akun individual, rate limit Auth, reset cepat (RUNBOOK) |
| HP hilang/dicuri | Akses ke aplikasi yang sedang login | Kunci layar HP, nonaktifkan atau ganti password akun, cabut sesi |
| Kebocoran rahasia | `service_role` ter-commit | `.gitignore`, secret scanning, kunci hanya di komputer admin |
| Rantai pasokan (paket npm berbahaya) | Dependensi disusupi | Lockfile, `npm ci`, Dependabot, hindari paket yang tidak perlu |
| Kehilangan data | Project dijeda/terhapus, salah migrasi | Ekspor CSV harian + dump berkala, uji restore |

## 3. Checklist keamanan

Centang saat selesai. Semua wajib sebelum go-live.

### Akun dan Auth
- [ ] Pendaftaran publik **dimatikan** di pengaturan Auth Supabase.
- [ ] 3 akun dibuat manual (email internal, auto-confirm), masing-masing password unik, panjang minimal 12 karakter.
- [ ] Panjang minimal password di pengaturan Auth diatur (≥ 10).
- [ ] Tidak ada akun bersama; satu orang satu akun (jejak `created_by`/`cashier_id` berarti).
- [ ] Akun pemilik Supabase dan GitHub memakai **2FA**.
- [ ] Halaman login tidak menampilkan pesan yang membedakan "username salah" dan "password salah".

### Database
- [ ] RLS aktif di **semua** tabel di schema `public` (cek dengan query di bawah).
- [ ] Hak `anon` dan `authenticated` sesuai [DATABASE.md](DATABASE.md) bagian 3; tidak ada hak update kolom `stock`.
- [ ] Semua fungsi `security definer` memakai `set search_path = ''` dan nama objek lengkap.
- [ ] `revoke execute ... from public, anon` pada semua fungsi kecuali `keepalive`.
- [ ] Constraint: stok ≥ 0, harga ≥ 0, aturan tunai/non tunai, aturan void.
- [ ] Tes pgTAP (DATABASE.md bagian 8) lulus.
- [ ] Tidak ada fungsi/tabel baru yang dibuat tanpa meninjau hak aksesnya (default Supabase memberi hak luas pada objek baru).

Query periksa RLS (harus tidak mengembalikan baris):

```sql
select schemaname, tablename
from pg_tables
where schemaname = 'public' and rowsecurity = false;
```

### Storage
- [ ] Bucket `product-images`: tulis/ubah/hapus hanya untuk pengguna login; baca publik hanya gambar produk.
- [ ] Batas ukuran dan tipe file diterapkan.

### Aplikasi dan repositori
- [ ] Kunci `service_role` **tidak** ada di kode, `.env` yang di-commit, hasil build, maupun CI. Hanya di `.env.admin` lokal yang di-gitignore.
- [ ] `.env`, `.env.admin`, `*.keystore`, `*.jks` ada di `.gitignore`.
- [ ] GitHub secret scanning dan Dependabot alerts aktif.
- [ ] Tidak ada `console.log` yang mencetak token, sesi, atau data transaksi.
- [ ] Semua panggilan memakai HTTPS; hosting memaksa HTTPS.
- [ ] Input pengguna ditampilkan lewat binding Svelte (otomatis di-escape); tidak memakai `{@html}` untuk data pengguna.
- [ ] Impor CSV memvalidasi tipe dan panjang setiap kolom; tidak mengeksekusi isi sel (waspadai sel berawalan `=`, `+`, `-`, `@` saat **mengekspor** CSV: awali dengan tanda kutip tunggal agar tidak dijalankan sebagai rumus di Excel).
- [ ] Content Security Policy dipasang pada hosting web (batasi sumber skrip dan koneksi ke domain sendiri dan domain Supabase).

### Aplikasi Android (Capacitor)
- [ ] Hanya memuat aset lokal dan koneksi HTTPS; tidak mengizinkan cleartext (HTTP).
- [ ] Keystore rilis disimpan aman di luar repositori dan dicadangkan terpisah.
- [ ] Tidak ada URL navigasi eksternal yang diizinkan selain yang diperlukan.
- [ ] APK hanya dibagikan ke 3 staf (bukan dipublikasikan umum).

### Operasional
- [ ] Keep-alive berjalan dan terverifikasi di log.
- [ ] Prosedur backup dan **uji restore** pernah dijalankan sekali.
- [ ] Prosedur HP hilang dan reset password dicoba (RUNBOOK).
- [ ] Kunci rahasia punya jadwal rotasi dan prosedur rotasi (RUNBOOK).

## 4. Praktik pengembangan aman

1. **Jangan percaya klien.** Apa pun yang menentukan uang atau stok dihitung ulang di database.
2. **Hak minimal.** Tambah izin hanya bila ada kebutuhan nyata dan didokumentasikan.
3. **Migrasi ditinjau dua orang** (pembuat dan satu reviewer) karena kesalahan RLS berdampak luas.
4. **Jangan menempel data nyata** (nama pelanggan, omzet asli) ke issue, PR, atau chat publik.
5. **Pembaruan dependensi** ditinjau lewat PR; jalankan `npm audit` sebelum rilis.
6. **Temuan keamanan** dilaporkan langsung ke pemilik sistem, bukan lewat issue publik.

## 5. Hal yang sengaja belum ada (risiko diterima di v1)

- Tidak ada peran berbeda: semua staf bisa void dan mengubah stok (dikompensasi dengan jejak siapa/kapan/alasan).
- Tidak ada MFA untuk staf kasir (disarankan nanti bila toko berkembang).
- Free plan: tidak ada backup otomatis (dikompensasi dengan ekspor harian + dump berkala).
- Gambar produk bersifat publik jika URL-nya diketahui.
