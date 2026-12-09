# TASKS — Pembagian Pekerjaan

> Daftar tugas bernomor untuk membangun Sistem Kasir Toko, dibagi per **track** (bidang pekerjaan) supaya beberapa orang bisa bekerja bersamaan tanpa konflik di GitHub.
> Aturan kolaborasi: [CONTRIBUTING.md](CONTRIBUTING.md) · Kebutuhan: [PRD.md](PRD.md) · Teknis: [ARCHITECTURE.md](ARCHITECTURE.md) · Kontrak database: [docs/DATABASE.md](docs/DATABASE.md)

## Cara memakai berkas ini

- `[ ]` belum dikerjakan · `[~]` sedang dikerjakan · `[x]` selesai.
- Saat mengambil tugas, tulis `(@namaGitHub)` di sebelah judulnya dan ubah `[ ]` menjadi `[~]`. **Ubah hanya baris tugas Anda.**
- Satu tugas = satu branch (`feat/T-xxx-singkat`) = satu PR. Centang tugas di PR yang sama.
- **Butuh** = tugas yang harus selesai (atau punya kontraknya) dulu. **Ukuran** = perkiraan kasar: **S** < ½ hari · **M** ½–1 hari · **L** 1–2 hari.
- Berkas yang disebut pada tiap tugas adalah **wilayah tugas itu**; jangan mengubah berkas di luar wilayah track Anda.

---

## 1. Rekomendasi jumlah orang

**Ideal: 3 orang. Maksimal: 4 orang.**

Alasannya: kode sistem ini kecil (puluhan berkas). Dengan lebih dari 4 orang, waktu habis untuk koordinasi dan berkas bersama (`shared/`, layout, `package.json`) menjadi titik tabrakan. Tambahan orang lebih berguna sebagai penguji, pembuat data barang, dan penulis dokumentasi daripada sebagai penulis kode.

| Jumlah orang | Pembagian |
|---|---|
| **1 orang** | Urutan: Fase 0 → Track A gelombang 1 → B dan C → Track A gelombang 2 → D → Fase 5 |
| **2 orang** | **P1:** Track A + Track C (database, barang, stok). **P2:** Fase 0 + Track B + Track D |
| **3 orang (disarankan)** | **P1:** Track A + T-403 + T-406 (database, keep-alive, backup). **P2:** Fase 0 + Track B (Integrator + Kasir). **P3:** Track C + sisa Track D (Produk & Stok, Laporan, PWA, APK, deploy) |
| **4 orang (maksimal)** | **P1:** Track A. **P2:** Fase 0 + Track B. **P3:** Track C. **P4:** Track D |
| **> 4 orang** | Tidak disarankan untuk menulis kode. Jadikan penguji (T-501), penyiap data barang untuk impor (T-504), atau penulis panduan pengguna |

Peran **Integrator** (pemilik `src/lib/shared/`, layout, dan login) dipegang pemilik Track B, karena Track B paling banyak memakai komponen bersama.

## 2. Peta fase dan ketergantungan

```mermaid
flowchart LR
    F0["Fase 0 Fondasi<br/>T-001 sampai T-009"] --> B1["Track B<br/>UI kasir"]
    F0 --> C1["Track C<br/>UI produk dan stok"]
    F0 --> D1["Track D<br/>PWA, deploy, CI"]
    A1["Track A gelombang 1<br/>skema, RLS, seed, tipe"] --> A2["Track A gelombang 2<br/>fungsi RPC"]
    A1 --> B1
    A1 --> C1
    A2 --> I["Integrasi dan uji"]
    B1 --> I
    C1 --> I
    D1 --> I
    I --> R["Fase 5<br/>UAT dan rilis"]
```

Track A boleh mulai begitu T-001 dan T-004 selesai, tanpa menunggu seluruh Fase 0.

**Jalur kritis:** T-001 → T-004 → T-101 → T-102 → T-103 → T-105 → T-205 → T-501.

**Agar Track B/C tidak menunggu:** kontrak fungsi database sudah tertulis di [docs/DATABASE.md](docs/DATABASE.md). Gunakan data tiruan (`PUBLIC_USE_MOCK=true`, lihat CONTRIBUTING bagian 4) sampai fungsi nyata siap.

**Urutan merge yang aman jika saling bergantung:** migrasi (A) → tipe database (A) → `shared/` (Integrator) → fitur (B/C/D).

---

## Fase 0 — Fondasi (Integrator; harus selesai sebelum track lain membuat UI)

- [~] **T-001 — Repositori dan aturan dasar** · S · Butuh: —
  - Berkas: `.gitignore`, `.env.example`, `.github/pull_request_template.md`, `.github/CODEOWNERS`, salinan dokumen ini.
  - Selesai jika: repo GitHub **privat** dibuat; branch `main` terlindungi (bila paket mendukung, lihat CONTRIBUTING bagian 10); semua anggota diundang; `.env`, `.env.admin`, `*.keystore` ada di `.gitignore`.

- [x] **T-002 — Scaffold proyek** · M · Butuh: T-001
  - Berkas: `package.json`, `svelte.config.js`, `vite.config.ts`, `tsconfig.json`, `tailwind` config.
  - Selesai jika: SvelteKit + Svelte 5 + TypeScript strict + Tailwind; `adapter-static` dengan `ssr = false` (mode SPA, fallback `index.html`); `npm run dev` dan `npm run build` berjalan.

- [x] **T-003 — Struktur folder dan kualitas kode** · S · Butuh: T-002
  - Berkas: struktur `src/lib/features|shared|supabase`, ESLint, Prettier, Vitest, hook pre-commit.
  - Selesai jika: struktur sesuai ARCHITECTURE bagian 4; `npm run lint`, `npm run check`, `npm run test` ada dan lulus; alias impor `$features`, `$shared`.

- [x] **T-004 — Project Supabase** · S · Butuh: T-001
  - Berkas: `supabase/config.toml` (hasil `supabase init`), catatan di README.
  - Selesai jika: project dibuat di region **Singapore (Southeast Asia)**; `supabase link` berhasil; URL dan kunci anon dibagikan ke tim lewat jalur aman (bukan di-commit); disarankan project terpisah untuk dev dan prod.

- [x] **T-005 — Klien Supabase, sesi, dan login** · M · Butuh: T-003, T-004 (dan satu akun dev manual)
  - Berkas: `src/lib/supabase/client.ts`, `src/lib/shared/auth/*`, `src/routes/login/*`.
  - Selesai jika: login memakai **username** (dipetakan ke email internal), sesi bertahan setelah aplikasi ditutup, tombol keluar berfungsi, semua route selain `/login` dialihkan bila belum login.

- [x] **T-006 — Shell aplikasi dan route kosong** · S · Butuh: T-005
  - Berkas: `src/routes/+layout.svelte`, `+layout.ts`, dan halaman placeholder `kasir/`, `riwayat/`, `produk/`, `laporan/`.
  - Selesai jika: navigasi bawah 4 menu (Kasir, Riwayat, Produk, Laporan) berfungsi di layar 360 px; tiap route sudah ada sehingga **track lain tidak perlu menyentuh layout**.

- [x] **T-007 — Komponen UI dasar** · M · Butuh: T-003
  - Berkas: `src/lib/shared/ui/*` (Button, Input, **InputAngka**, Modal/BottomSheet, Toast, Spinner, EmptyState, ErrorState, Badge).
  - Selesai jika: komponen ramah sentuh (target ≥ 44 px), `InputAngka` memakai keyboard numerik dan menerima koma desimal.

- [x] **T-008 — Utilitas uang, jumlah, tanggal, error** · M · Butuh: T-003
  - Berkas: `src/lib/shared/utils/money.ts`, `qty.ts`, `date.ts`, `errors.ts` + tes.
  - Selesai jika: format `Rp12.500`; parsing `0,4` → 0.4; hitung subtotal pratinjau dengan bilangan bulat (`floor((harga × qtyPerSeribu + 500) / 1000)`); pemetaan kode error ke pesan Indonesia sesuai DATABASE.md bagian 5; tes mencakup `13333 × 0,4 = 5333` dan `5 × 0,1 = 1`.

- [x] **T-009 — CI** · S · Butuh: T-003
  - Berkas: `.github/workflows/ci.yml`.
  - Selesai jika: pada setiap PR berjalan `npm ci`, lint, `svelte-check`, tes, build; wajib hijau sebelum merge.

> **Gerbang Fase 0:** `npm run dev` jalan, login berfungsi, 4 route placeholder terbuka, CI hijau. Setelah itu Track B/C/D mulai.

---

## Track A — Database dan Backend (Supabase)

Wilayah: `supabase/**`, `docs/DATABASE.md`, `src/lib/supabase/database.types.ts`.

**Gelombang 1 (kerjakan lebih dulu, membuka jalan Track B/C):**

- [x] **T-101 — Migrasi tabel inti** · M · Butuh: T-001, T-004
  - Berkas: `supabase/migrations/*_core_tables.sql`.
  - Selesai jika: `pg_trgm`, `profiles` (+ trigger dari `auth.users`), `products` (+ constraint dan index nama trigram) sesuai DATABASE.md bagian 2.

- [x] **T-102 — Migrasi transaksi dan stok** · M · Butuh: T-101
  - Berkas: `supabase/migrations/*_transactions.sql`.
  - Selesai jika: `transactions`, `transaction_items`, `stock_movements` dengan constraint tunai/non tunai dan void, serta index.

- [x] **T-103 — RLS dan hak akses** · M · Butuh: T-102
  - Berkas: `supabase/migrations/*_rls.sql`.
  - Selesai jika: RLS aktif di semua tabel; hak tingkat kolom sesuai DATABASE.md bagian 3; klien tidak bisa mengubah `stock` atau menulis ke tabel transaksi; query periksa RLS di SECURITY.md tidak mengembalikan baris. **Wajib 2 reviewer.**

- [x] **T-110 — Storage gambar** · S · Butuh: T-101
  - Berkas: `supabase/migrations/*_storage.sql`.
  - Selesai jika: bucket `product-images`, batas ukuran/tipe, policy tulis hanya untuk pengguna login, baca publik.

- [x] **T-111 — Data contoh** · S · Butuh: T-101
  - Berkas: `supabase/seed.sql`, `supabase/seed_perf.sql`.
  - Selesai jika: ±60 barang contoh (termasuk ±10 barang meter dengan stok desimal); skrip 10.000 barang untuk uji performa (dengan peringatan jangan dijalankan di produksi).

- [x] **T-113 — Tipe database** · S · Butuh: T-102
  - Berkas: `src/lib/supabase/database.types.ts`, skrip `npm run db:types`.
  - Selesai jika: tipe dihasilkan otomatis dan di-commit; tim diberi tahu untuk `rebase`.

- [ ] **T-114 — Akun dan skrip admin** · M · Butuh: T-101
  - Berkas: `scripts/create-user.mjs`, `scripts/reset-password.mjs`, `.env.admin.example`.
  - Selesai jika: pendaftaran publik dimatikan di dashboard; 3 akun dibuat (email internal, auto-confirm, `display_name` terisi) lewat skrip atau dashboard; skrip memakai `service_role` hanya dari `.env.admin` lokal; reset password teruji.

**Gelombang 2 (fungsi RPC; kontrak di DATABASE.md bagian 4):**

- [ ] **T-104 — RPC `adjust_stock`** · M · Butuh: T-103
  - Berkas: `supabase/migrations/*_adjust_stock.sql`.
  - Selesai jika: sesuai kontrak 4.3, stok tidak pernah negatif, tercatat di `stock_movements`.

- [ ] **T-105 — RPC `checkout`** · L · Butuh: T-103
  - Berkas: `supabase/migrations/*_checkout.sql`.
  - Selesai jika: sesuai kontrak 4.1 (atomik, penguncian baris berurut `id`, pembulatan, validasi tunai/non tunai, kode error lengkap). **Wajib 2 reviewer.**

- [ ] **T-106 — RPC `void_transaction`** · M · Butuh: T-105
  - Berkas: `supabase/migrations/*_void_transaction.sql`.
  - Selesai jika: sesuai kontrak 4.2; stok kembali; tidak bisa void dua kali.

- [ ] **T-107 — RPC `import_products`** · M · Butuh: T-103
  - Berkas: `supabase/migrations/*_import_products.sql`.
  - Selesai jika: sesuai kontrak 4.4 (semua-atau-tidak, error per baris, stok awal tercatat).

- [ ] **T-108 — RPC `daily_report`** · M · Butuh: T-105
  - Berkas: `supabase/migrations/*_daily_report.sql`.
  - Selesai jika: sesuai kontrak 4.5, rentang hari WIB memakai index, void tidak masuk omzet.

- [x] **T-109 — RPC `keepalive`** · S · Butuh: T-101
  - Berkas: `supabase/migrations/*_keepalive.sql`.
  - Selesai jika: dapat dipanggil `anon`, mengembalikan `true`, tidak membuka data; hak `anon` pada fungsi lain tetap dicabut.

- [ ] **T-112 — Tes pgTAP** · L · Butuh: T-104, T-105, T-106, T-107, T-108
  - Berkas: `supabase/tests/*.sql`.
  - Selesai jika: 13 skenario di DATABASE.md bagian 8 lulus lewat `supabase test db`; ditambahkan ke CI bila memungkinkan.

---

## Track B — Kasir (Integrator + POS)

Wilayah: `src/routes/kasir/**`, `src/routes/riwayat/**`, `src/lib/features/kasir/**`, `src/lib/shared/**`.

- [x] **T-201 — Halaman kasir: daftar barang dan pencarian** · L · Butuh: T-006, T-007, T-101 (atau mock)
  - Berkas: `src/routes/kasir/+page.svelte`, `src/lib/features/kasir/components/ProductGrid.svelte`, `api.ts`.
  - Selesai jika: barang aktif tampil dengan thumbnail (lazy), harga, stok; pencarian dengan jeda ±250 ms; infinite scroll 30 baris; barang stok 0 ditandai dan tidak bisa ditambah.

- [ ] **T-202 — State keranjang** · M · Butuh: T-008
  - Berkas: `src/lib/features/kasir/stores/cart.ts` + tes.
  - Selesai jika: tambah, ubah jumlah, hapus; aturan satuan (pcs bulat, meter ≤ 3 desimal); tidak melebihi stok; pratinjau subtotal dan total memakai util T-008.

- [ ] **T-203 — UI keranjang** · M · Butuh: T-202, T-007
  - Berkas: `src/lib/features/kasir/components/Cart*.svelte`.
  - Selesai jika: panel keranjang (bottom sheet) menampilkan item, ubah jumlah dengan keyboard numerik dan koma, total selalu terlihat.

- [ ] **T-204 — Panel pembayaran** · M · Butuh: T-203
  - Berkas: `src/lib/features/kasir/components/Payment*.svelte`.
  - Selesai jika: pilih tunai/non tunai; tunai menampilkan input uang diterima, kembalian, dan tombol nominal cepat (uang pas, 50.000, 100.000); non tunai menyembunyikan input; tombol Selesai nonaktif bila uang kurang.

- [ ] **T-205 — Integrasi checkout** · M · Butuh: T-204, T-105
  - Berkas: `src/lib/features/kasir/api.ts` (fungsi `checkout`), layar sukses.
  - Selesai jika: memanggil RPC `checkout`; sukses menampilkan nomor, total, kembalian dan mengosongkan keranjang; gagal menampilkan pesan Indonesia sesuai kode error dan **keranjang tetap ada**; tombol dikunci selama proses (cegah klik ganda).

- [ ] **T-206 — Riwayat transaksi dan void** · M · Butuh: T-102, T-106 (atau mock)
  - Berkas: `src/routes/riwayat/*`, `src/lib/features/kasir/components/History*.svelte`.
  - Selesai jika: daftar transaksi hari ini dengan detail item; void meminta alasan wajib dan konfirmasi; transaksi void bertanda jelas.

- [ ] **T-207 — Poles pengalaman HP** · M · Butuh: T-205
  - Berkas: komponen Track B.
  - Selesai jika: diuji di HP asli: area sentuh nyaman, tidak ada zoom tak sengaja pada input, scroll lancar, status memuat/kosong/error lengkap.

---

## Track C — Produk dan Stok

Wilayah: `src/routes/produk/**`, `src/lib/features/produk/**`.

- [ ] **T-301 — Daftar barang (kelola)** · M · Butuh: T-006, T-101 (atau mock)
  - Berkas: `src/routes/produk/+page.svelte`, `src/lib/features/produk/components/ProductList.svelte`, `api.ts`.
  - Selesai jika: pencarian nama/SKU, filter aktif/arsip, infinite scroll, menampilkan stok dan satuan.

- [ ] **T-302 — Form tambah dan ubah barang** · M · Butuh: T-301, T-007
  - Berkas: `src/routes/produk/baru/*`, `src/routes/produk/[id]/*`.
  - Selesai jika: nama, SKU opsional, satuan (pcs/meter, desimal otomatis untuk meter), harga; validasi sisi klien selaras constraint database; pesan error SKU ganda jelas.

- [ ] **T-303 — Gambar barang** · L · Butuh: T-302, T-110
  - Berkas: `src/lib/features/produk/image.ts`, komponen unggah.
  - Selesai jika: ambil dari kamera/galeri; HP membuat thumbnail ±200 px (≤ 30 KB) dan versi sedang ±800 px (≤ 150 KB) berformat WebP/JPEG; unggah dengan nama berversi `thumb-{epoch}`/`medium-{epoch}`; mengganti gambar menghapus berkas lama; ada pratinjau dan indikator progres.

- [ ] **T-304 — Tambah dan kurangi stok** · M · Butuh: T-301, T-104
  - Berkas: `src/lib/features/produk/components/StockDialog.svelte`.
  - Selesai jika: dialog tambah/kurangi dengan alasan (restock, koreksi, rusak/hilang) dan catatan; desimal hanya untuk barang meter; menolak hasil negatif; stok awal saat membuat barang tercatat lewat `adjust_stock`.

- [ ] **T-305 — Riwayat pergerakan stok** · S · Butuh: T-304, T-102
  - Berkas: `src/routes/produk/[id]/stok/*`.
  - Selesai jika: daftar pergerakan (waktu, perubahan, stok setelah, alasan, siapa) per barang dengan pagination.

- [ ] **T-306 — Arsipkan dan aktifkan barang** · S · Butuh: T-301
  - Berkas: komponen Track C.
  - Selesai jika: tombol arsip dengan konfirmasi; barang arsip tidak muncul di kasir; tidak ada tombol hapus permanen.

- [ ] **T-307 — Impor CSV** · L · Butuh: T-302, T-107
  - Berkas: `src/routes/produk/impor/*`, `src/lib/features/produk/import.ts` + tes.
  - Selesai jika: unduh template CSV; unggah dan parse (papaparse, menerima koma desimal); validasi seluruh file dengan pratinjau dan daftar error per baris; kirim per batch ≤ 500 baris; menampilkan hasil; file Excel `.xlsx` cukup diekspor ke CSV oleh pengguna (dijelaskan di halaman).

---

## Track D — Laporan, Infrastruktur, dan Mobile

Wilayah: `src/routes/laporan/**`, `src/lib/features/laporan/**`, `.github/workflows/**`, `android/**`, `static/` (ikon/manifest), `docs/RUNBOOK.md`.

- [ ] **T-401 — Halaman laporan harian** · L · Butuh: T-006, T-108 (atau mock)
  - Berkas: `src/routes/laporan/+page.svelte`, `src/lib/features/laporan/*`.
  - Selesai jika: pilih tanggal (default hari ini); ringkasan (jumlah transaksi, omzet, tunai, non tunai); daftar seluruh transaksi dengan detail item; rekap per barang; transaksi void tampil bertanda dan tidak dihitung.

- [ ] **T-402 — Ekspor CSV dan bagikan** · M · Butuh: T-401
  - Berkas: `src/lib/features/laporan/export-csv.ts` + tes.
  - Selesai jika: kolom dan nama berkas sesuai DATABASE.md bagian 4.5; UTF-8 dengan BOM; sel berawalan `=`, `+`, `-`, `@` diamankan; tombol Bagikan memakai Web Share API (dan plugin Share di APK) agar bisa disimpan ke Google Drive.

- [ ] **T-403 — Keep-alive harian** · S · Butuh: T-109
  - Berkas: `.github/workflows/keepalive.yml`, bagian terkait di `docs/RUNBOOK.md`.
  - Selesai jika: workflow terjadwal harian + `workflow_dispatch`; secrets terisi; run manual hijau dan terlihat aktivitasnya; notifikasi kegagalan aktif.

- [ ] **T-404 — PWA** · M · Butuh: T-006
  - Berkas: `static/manifest.webmanifest`, ikon, konfigurasi `@vite-pwa/sveltekit`.
  - Selesai jika: bisa dipasang ke layar utama; app shell dan thumbnail di-cache; pembaruan versi tidak membuat halaman macet pada versi lama.

- [ ] **T-405 — Capacitor Android** · L · Butuh: T-404
  - Berkas: `capacitor.config.ts`, `android/**`, bagian di RUNBOOK.
  - Selesai jika: APK debug berjalan di HP; ikon dan splash terpasang; hanya HTTPS; build rilis bertanda tangan terdokumentasi (keystore **tidak** di repositori); plugin Share berfungsi.

- [ ] **T-406 — Prosedur backup** · S · Butuh: T-101
  - Berkas: `scripts/backup.sh`, `docs/RUNBOOK.md` bagian 3.
  - Selesai jika: skrip dump database bekerja dari komputer admin; uji restore pertama berhasil dan dicatat.

- [ ] **T-407 — Deploy hosting statis** · M · Butuh: T-002
  - Berkas: konfigurasi hosting, variabel lingkungan, header keamanan.
  - Selesai jika: PWA online lewat HTTPS dengan `PUBLIC_SUPABASE_URL` dan kunci anon; Content Security Policy terpasang dan aplikasi tetap berfungsi; deploy otomatis dari `main`.

---

## Fase 5 — Integrasi dan Rilis (semua anggota)

- [ ] **T-501 — Uji penerimaan (UAT) di HP toko** · M · Butuh: semua tugas Must
  - Skenario: login; tambah barang bergambar; tambah stok; transaksi tunai (pcs dan meter 0,4); transaksi non tunai; void; barang stok 0; dua kasir menjual barang terakhir bersamaan; laporan harian + ekspor ke Drive; HP kehilangan sinyal saat bayar (keranjang aman).
  - Selesai jika: semua skenario lulus dan temuan dicatat sebagai issue.

- [ ] **T-502 — Uji performa** · M · Butuh: T-111, T-201, T-301
  - Selesai jika: dengan 10.000 barang uji, target NFR-PERF-01 sampai 05 di PRD terpenuhi (atau dicatat penyebab dan rencana perbaikan); hasil Lighthouse dicatat.

- [ ] **T-503 — Tinjauan keamanan** · M · Butuh: T-103, T-105, T-407
  - Selesai jika: **seluruh checklist** di [docs/SECURITY.md](docs/SECURITY.md) tercentang.

- [ ] **T-504 — Go-live** · M · Butuh: T-501, T-502, T-503, T-406
  - Selesai jika: barang nyata diimpor (stok awal sesuai hitung fisik); 3 staf punya akun dan APK; satu sesi pelatihan singkat dilakukan; dump database pertama dibuat; admin memegang RUNBOOK.

---

## Ringkasan beban tiap track

| Track | Jumlah tugas | Keterangan |
|---|---|---|
| Fase 0 | 9 | Dikerjakan satu orang (Integrator), kecuali T-001/T-004 oleh pemilik proyek |
| A — Database | 14 | Paling berisiko; tinjauan berlapis |
| B — Kasir | 7 | Jalur utama pengguna |
| C — Produk & Stok | 7 | Termasuk gambar dan impor |
| D — Laporan, Infra, Mobile | 7 | Banyak yang bisa paralel |
| Fase 5 | 4 | Seluruh tim |
