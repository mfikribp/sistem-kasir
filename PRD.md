# PRD — Sistem Kasir Toko

> Product Requirements Document. Nama proyek "Kasir Toko" masih sementara; ganti sesuai nama toko.
> Dokumen terkait: [ARCHITECTURE.md](ARCHITECTURE.md) · [TASKS.md](TASKS.md) · [docs/DATABASE.md](docs/DATABASE.md) · [docs/SECURITY.md](docs/SECURITY.md)

| | |
|---|---|
| Versi dokumen | 1.0 (draf awal) |
| Status | Disetujui untuk mulai pengerjaan |
| Platform | Web/PWA di HP, dipasang dari Chrome ke layar utama |
| Database | Supabase (paket Free) |
| Pengguna | 3 orang (pemilik/pegawai toko) |

---

## 1. Ringkasan

Aplikasi kasir untuk toko sungguhan yang dipakai lewat HP. Fungsi inti: mengelola barang beserta gambar dan stoknya, memilih barang untuk dihitung total belanjanya, menerima pembayaran tunai atau non tunai, menghitung kembalian, serta membuat laporan harian seluruh transaksi.

## 2. Tujuan dan non-tujuan

**Tujuan**
1. Transaksi cepat: dari memilih barang sampai selesai dalam hitungan detik.
2. Stok selalu akurat: setiap perubahan stok tercatat dan tidak bisa menjadi negatif.
3. Aman untuk data toko sungguhan: hanya 3 akun resmi yang bisa masuk, data tidak bisa dimanipulasi dari HP.
4. Tetap cepat saat jumlah barang bertambah banyak (ribuan sampai puluhan ribu).
5. Laporan harian yang bisa diekspor dan disimpan sebagai cadangan.

**Non-tujuan (tidak dikerjakan di versi 1)**
- Cetak struk
- Scan barcode
- Diskon, pajak, member/pelanggan, retur sebagian
- Pembayaran digital terintegrasi (QRIS, EDC); non tunai hanya dicatat sebagai metode
- Mode offline
- Banyak cabang atau banyak toko
- Peran/hak akses berbeda (semua akun setara)
- APK Android native dan distribusi melalui Capacitor (v1 menggunakan PWA saja)

## 3. Pengguna

| Pengguna | Jumlah | Kemampuan |
|---|---|---|
| Staf toko | 3 orang | Semua fitur: kasir, kelola barang, ubah stok, void, laporan. Peran sama. |
| Pemilik sistem (admin teknis) | 1 orang (bisa salah satu dari 3) | Mengelola akun, backup, dan Supabase lewat dashboard. Bukan peran di aplikasi. |

## 4. Alur utama

**A. Transaksi**
1. Kasir membuka halaman Kasir, mencari atau menelusuri barang (ada gambar, harga, stok).
2. Menambahkan barang ke keranjang, mengatur jumlah (barang meter boleh desimal, misalnya `0,4`).
3. Total belanja terhitung otomatis.
4. Memilih metode bayar:
   - **Tunai:** memasukkan uang diterima, sistem menampilkan kembalian.
   - **Non tunai:** tidak ada uang diterima dan kembalian.
5. Menekan "Selesai". Transaksi tersimpan dan stok berkurang secara atomik.

**B. Kelola barang dan stok**
1. Tambah/ubah barang: nama, SKU (opsional), satuan (pcs/meter), harga, gambar.
2. Tambah atau kurangi stok dengan alasan (restock, koreksi, rusak/hilang).
3. Arsipkan barang yang tidak dijual lagi. Barang yang pernah terjual tidak dihapus.
4. Impor banyak barang sekaligus dari CSV/Excel.

**C. Laporan harian**
1. Pilih tanggal (default hari ini).
2. Lihat ringkasan, seluruh transaksi hari itu, dan rekap per barang.
3. Ekspor CSV lalu simpan/bagikan (misalnya ke Google Drive).

## 5. Kebutuhan fungsional

Prioritas: **M** = Must (wajib v1) · **S** = Should · **C** = Could

### Autentikasi
| ID | Kebutuhan | Prio |
|---|---|---|
| FR-AUTH-01 | Login dengan username dan password (di balik layar memakai Supabase Auth). | M |
| FR-AUTH-02 | Sesi tetap aktif di HP; tersedia tombol keluar. | M |
| FR-AUTH-03 | Semua halaman selain login hanya bisa dibuka setelah login. | M |
| FR-AUTH-04 | Tidak ada pendaftaran mandiri; akun dibuat admin. | M |

### Barang
| ID | Kebutuhan | Prio |
|---|---|---|
| FR-PRD-01 | Tambah barang: nama, SKU opsional, satuan (`pcs`/`meter`), harga, gambar. | M |
| FR-PRD-02 | Ubah data barang. | M |
| FR-PRD-03 | Arsipkan dan aktifkan kembali barang. Tidak ada hapus permanen. | M |
| FR-PRD-04 | Cari barang berdasarkan nama/SKU, hasil muncul bertahap dan cepat. | M |
| FR-PRD-05 | Unggah gambar dari kamera/galeri; sistem mengompres dan membuat thumbnail otomatis. | M |
| FR-PRD-06 | Impor barang dari CSV dengan pratinjau dan laporan error per baris. | S |

### Stok
| ID | Kebutuhan | Prio |
|---|---|---|
| FR-STK-01 | Tambah stok manual dengan alasan. | M |
| FR-STK-02 | Kurangi stok manual dengan alasan (koreksi, rusak/hilang). | M |
| FR-STK-03 | Stok tidak boleh menjadi negatif dalam kondisi apa pun. | M |
| FR-STK-04 | Stok berkurang otomatis saat transaksi selesai dan kembali saat transaksi di-void. | M |
| FR-STK-05 | Riwayat pergerakan stok per barang (siapa, kapan, berapa, alasan). | S |

### Kasir dan keranjang
| ID | Kebutuhan | Prio |
|---|---|---|
| FR-POS-01 | Tampilkan barang aktif dengan gambar, harga, dan sisa stok. | M |
| FR-POS-02 | Tambah ke keranjang, ubah jumlah, hapus dari keranjang. | M |
| FR-POS-03 | Jumlah desimal untuk barang berasatuan meter, input menerima koma (`0,4`). | M |
| FR-POS-04 | Total belanja dihitung otomatis dan selalu terlihat. | M |
| FR-POS-05 | Barang stok 0 tidak bisa ditambahkan; jumlah tidak boleh melebihi stok. | M |

### Pembayaran
| ID | Kebutuhan | Prio |
|---|---|---|
| FR-PAY-01 | Tunai: input uang diterima, hitung kembalian, tolak jika uang kurang dari total. | M |
| FR-PAY-02 | Non tunai: tanpa input uang diterima dan tanpa kembalian. | M |
| FR-PAY-03 | Tombol nominal cepat (uang pas, 50.000, 100.000). | C |

### Transaksi
| ID | Kebutuhan | Prio |
|---|---|---|
| FR-TRX-01 | Simpan transaksi, item, dan pengurangan stok dalam satu proses atomik. | M |
| FR-TRX-02 | Riwayat transaksi beserta detail item. | M |
| FR-TRX-03 | Void transaksi dengan alasan wajib; stok kembali; tercatat siapa dan kapan. | M |
| FR-TRX-04 | Transaksi yang sudah tersimpan tidak bisa diedit atau dihapus. | M |

### Laporan
| ID | Kebutuhan | Prio |
|---|---|---|
| FR-RPT-01 | Laporan harian per tanggal: jumlah transaksi, total omzet, total tunai, total non tunai. | M |
| FR-RPT-02 | Daftar seluruh transaksi pada tanggal tersebut beserta detail item. | M |
| FR-RPT-03 | Rekap per barang yang terjual pada tanggal tersebut. | S |
| FR-RPT-04 | Ekspor CSV dan bagikan lewat menu Bagikan di HP. | M |

### Sistem
| ID | Kebutuhan | Prio |
|---|---|---|
| FR-SYS-01 | Keep-alive harian agar project Supabase Free tidak dijeda karena tidak aktif. | M |
| FR-SYS-02 | Dapat dipasang di layar utama sebagai PWA melalui Chrome di Android. | S |

## 6. Aturan bisnis

| ID | Aturan |
|---|---|
| BR-01 | **Subtotal = harga × jumlah, dibulatkan ke rupiah terdekat** (setengah dibulatkan ke atas). **Total = jumlah semua subtotal.** Semua nilai uang bilangan bulat rupiah. |
| BR-02 | Barang `pcs`: jumlah harus bilangan bulat. Barang `meter`: boleh desimal sampai 3 angka di belakang koma. Jumlah harus lebih dari 0. |
| BR-03 | Harga, nama, dan satuan barang **disalin** ke item transaksi, jadi perubahan harga di kemudian hari tidak mengubah riwayat. |
| BR-04 | Tunai: `uang diterima ≥ total` dan `kembalian = uang diterima − total`. |
| BR-05 | Non tunai: uang diterima dan kembalian kosong. |
| BR-06 | Barang yang pernah terjual tidak boleh dihapus; hanya diarsipkan. Barang arsip tidak muncul di kasir. |
| BR-07 | Void: alasan wajib, stok kembali, transaksi tetap tampil dengan tanda "dibatalkan", dan tidak dihitung ke omzet. |
| BR-08 | "Hari" pada laporan mengikuti zona waktu `Asia/Jakarta` (WIB). |
| BR-09 | Setiap perubahan stok (penjualan, void, tambah, kurangi, impor) tercatat di riwayat pergerakan stok. |
| BR-10 | Perubahan stok hanya boleh lewat fungsi resmi di database, tidak lewat edit langsung. |

## 7. Kebutuhan non-fungsional

**Target performa awal** (diukur ulang pada T-502 dengan 10.000 barang uji):

| ID | Target |
|---|---|
| NFR-PERF-01 | Daftar barang pertama tampil ≤ 1,5 detik di jaringan 4G setelah aplikasi terbuka. |
| NFR-PERF-02 | Hasil pencarian muncul ≤ 500 ms setelah berhenti mengetik, pada 10.000 barang. |
| NFR-PERF-03 | Proses "Selesai" (checkout) ≤ 2 detik di 4G. |
| NFR-PERF-04 | JavaScript awal ≤ 150 KB (gzip) sebagai target; thumbnail barang ≤ 30 KB. |
| NFR-PERF-05 | Berjalan lancar di HP Android kelas menengah ke bawah. |

**Keamanan** (rincian di [docs/SECURITY.md](docs/SECURITY.md)):
- NFR-SEC-01: Akses data hanya untuk pengguna yang login; aturan akses di database (RLS) berlaku untuk semua tabel.
- NFR-SEC-02: Kunci rahasia (`service_role`) tidak pernah ada di aplikasi maupun repositori.
- NFR-SEC-03: Hitungan harga, total, dan stok diputuskan di database, bukan dari data kiriman HP.
- NFR-SEC-04: Semua koneksi memakai HTTPS.

**Keandalan dan kegunaan**
- NFR-REL-01: Backup data berkala (Free plan tanpa backup otomatis); prosedur di [docs/RUNBOOK.md](docs/RUNBOOK.md).
- NFR-UX-01: Tombol dan area sentuh cukup besar untuk dipakai satu tangan; keyboard angka otomatis pada input jumlah dan uang.
- NFR-UX-02: Bahasa antarmuka Indonesia; format uang `Rp12.500`.

## 8. Daftar layar

| Layar | Isi singkat |
|---|---|
| Login | Username dan password |
| Kasir | Pencarian, daftar barang bergambar, keranjang, total |
| Pembayaran | Pilih tunai/non tunai, uang diterima, kembalian, tombol selesai |
| Riwayat transaksi | Daftar transaksi, detail, void |
| Daftar barang | Pencarian, filter aktif/arsip, tambah barang |
| Form barang | Nama, SKU, satuan, harga, gambar |
| Stok barang | Tambah/kurangi stok, riwayat pergerakan |
| Impor CSV | Unduh template, unggah, pratinjau, hasil |
| Laporan harian | Pilih tanggal, ringkasan, daftar transaksi, rekap barang, ekspor |

## 9. Metrik keberhasilan

- Seluruh transaksi harian tercatat di sistem (tidak ada lagi pencatatan di luar aplikasi).
- Selisih stok sistem dan stok fisik hasil hitung ulang ≤ 2% pada bulan pertama.
- Tidak ada kejadian stok negatif atau transaksi ganda.
- Waktu rata-rata satu transaksi tunai ≤ 30 detik setelah staf terbiasa.

## 10. Asumsi, risiko, dan mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Project Supabase Free dijeda karena tidak aktif (toko libur lama) | Aplikasi tidak bisa dipakai | Keep-alive harian (FR-SYS-01) + prosedur resume di RUNBOOK; pertimbangkan Pro bila toko berkembang |
| Tidak ada backup otomatis di Free | Data hilang bila terjadi masalah | Ekspor CSV harian ke Drive + dump database berkala |
| Internet toko terputus | Kasir tidak bisa transaksi | Diterima di v1; siapkan pencatatan manual sementara; mode offline masuk roadmap |
| Stok keliru karena transaksi bersamaan | Stok negatif/salah | Checkout atomik dengan penguncian baris dan constraint stok ≥ 0 |
| HP kasir hilang | Akses data oleh orang lain | Password kuat, nonaktifkan/ganti password akun, sesi dicabut (RUNBOOK) |
| Dua orang mengubah kode yang sama | Konflik merge | Pembagian track dan kepemilikan folder ([TASKS.md](TASKS.md), [CONTRIBUTING.md](CONTRIBUTING.md)) |

## 11. Keputusan bawaan (bisa diubah)

- Void tidak dibatasi waktu, tetapi selalu tercatat siapa, kapan, dan alasannya.
- Presisi jumlah barang meter: 3 angka desimal.
- Nomor transaksi berurutan secara global (bukan reset per hari).
- Peringatan stok menipis tidak ada di v1.
- Impor CSV hanya membuat barang baru (tidak memperbarui barang yang SKU-nya sudah ada).

## 12. Roadmap

| Rilis | Isi |
|---|---|
| **v1.0** | Semua kebutuhan Must dan Should di atas |
| v1.1 | Peringatan stok menipis, pencarian toleran typo, ubah barang massal via CSV, upload otomatis ekspor ke Google Drive |
| v2.0 | Mode offline, scan barcode, diskon, tutup kasir (rekonsiliasi uang laci), peran/hak akses |
