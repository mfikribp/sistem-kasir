# CONTRIBUTING — Aturan Kerja Bersama

> Tujuan: beberapa orang bisa mengerjakan proyek ini bersamaan lewat GitHub **tanpa saling menimpa pekerjaan**.
> Pembagian tugas ada di [TASKS.md](TASKS.md); struktur kode di [ARCHITECTURE.md](ARCHITECTURE.md).

## 1. Tiga aturan utama

1. **Satu folder, satu pemilik.** Setiap track memiliki folder tertentu (lihat bagian 3). Jangan mengubah folder track lain; minta lewat issue atau PR yang ditinjau pemiliknya.
2. **Satu tugas, satu branch, satu PR kecil.** Ambil satu ID tugas (`T-xxx`) dari TASKS.md, kerjakan di branch sendiri, merge cepat.
3. **`main` selalu bisa dijalankan.** Tidak ada push langsung ke `main`; CI harus hijau sebelum merge.

## 2. Alur kerja Git

```
main ──●────────●──────────●──────▶   (selalu stabil)
        \      /  \        /
         feat/T-201-halaman-kasir
```

1. Ambil tugas: tandai nama Anda di TASKS.md (ubah satu baris saja) atau di GitHub Projects.
2. `git switch main && git pull` lalu `git switch -c feat/T-201-halaman-kasir`.
3. Commit kecil dan sering. **Format commit** (Conventional Commits + ID tugas):
   - `feat(kasir): T-202 tambah store keranjang`
   - `fix(produk): T-303 perbaiki kompres gambar portrait`
   - `chore(deps): tambah papaparse`
   - `docs: perbarui kontrak daily_report`
4. **Rebase ke `main` setiap hari** (`git pull --rebase origin main`) agar selisihnya kecil.
5. Buka PR ke `main`. Umur branch idealnya ≤ 2 hari; tugas yang lebih besar dipecah.
6. Setelah disetujui dan CI hijau: **squash and merge**, hapus branch.

Nama branch: `feat/T-xxx-singkat`, `fix/T-xxx-singkat`, `chore/singkat`, `docs/singkat`.

## 3. Kepemilikan folder

| Folder / berkas | Pemilik | Aturan |
|---|---|---|
| `supabase/**`, `docs/DATABASE.md` | **Track A** | Satu-satunya pembuat migrasi |
| `src/routes/kasir/**`, `src/routes/riwayat/**`, `src/lib/features/kasir/**` | **Track B** | |
| `src/routes/produk/**`, `src/lib/features/produk/**` | **Track C** | |
| `src/routes/laporan/**`, `src/lib/features/laporan/**`, `.github/workflows/**`, `android/**`, `docs/RUNBOOK.md` | **Track D** | |
| `src/lib/shared/**`, `src/routes/+layout*`, `src/routes/login/**`, `src/lib/supabase/client.ts` | **Integrator** | Perubahan lewat PR kecil dan diumumkan di chat tim |
| `package.json`, `package-lock.json` | Siapa pun | Lihat bagian 4 |
| `*.md` di root | Pemilik proyek | Perubahan lewat PR |

Hanya satu orang bisa berperan sebagai beberapa track bila tim kecil; aturannya tetap sama.

## 4. Titik rawan konflik dan cara menanganinya

| Titik rawan | Aturan |
|---|---|
| **Migrasi database** | Hanya Track A. Nama berkas `YYYYMMDDHHMMSS_deskripsi.sql`. **Jangan mengedit migrasi yang sudah di-merge**; koreksi dibuat sebagai migrasi baru. Butuh perubahan skema? Buka issue berlabel `permintaan-db` berisi kebutuhan dan contoh data. |
| **`database.types.ts`** (dihasilkan) | Jangan diedit tangan dan jangan menyelesaikan konfliknya manual. Jika konflik: ambil versi `main`, lalu jalankan `npm run db:types`. Hanya Track A yang meng-commit hasilnya. |
| **`package.json` / lockfile** | Tambah dependensi lewat PR kecil sendiri (`chore(deps)`) dan merge cepat. Jika lockfile konflik: ambil versi `main`, lalu `npm install` ulang. Jangan menambah pustaka besar tanpa diskusi (performa jadi prioritas). |
| **Navigasi dan layout** | Menu (Kasir, Riwayat, Produk, Laporan) dibuat sekali oleh Integrator di Fase 0. Track lain tidak perlu mengubah layout. |
| **`lib/shared/**`** | Ubah seminimal mungkin; tambah berkas baru lebih baik daripada mengubah yang lama. Umumkan agar yang lain `rebase`. |
| **Kontrak fungsi database** | Perubahan nama/parameter/kode error wajib memperbarui `docs/DATABASE.md` dalam PR yang sama dan ditinjau pemakainya (Track B/C/D). |
| **TASKS.md** | Ubah **hanya baris tugas Anda** (centang/nama). Konflik di berkas ini selalu sepele; selesaikan dengan mempertahankan kedua perubahan. |
| **Gaya kode** | Prettier dan ESLint otomatis (hook pre-commit); tidak ada debat gaya di PR. |

### Bekerja sebelum fungsi database siap
Frontend tidak perlu menunggu. Kontrak tiap fungsi sudah ada di [docs/DATABASE.md](docs/DATABASE.md). Buat **data tiruan (fixture)** di `src/lib/features/<fitur>/__fixtures__/` dan `api.ts` yang bisa dialihkan ke data tiruan lewat variabel `PUBLIC_USE_MOCK=true`. Setelah fungsi nyata siap, matikan mock dan uji.

## 5. Pull Request

**Template PR** (`.github/pull_request_template.md`):

```md
## Tugas
Menutup T-___ (lihat TASKS.md)

## Perubahan
-

## Cara menguji
-

## Checklist
- [ ] CI hijau (lint, svelte-check, tes, build)
- [ ] Hanya menyentuh folder track saya (atau sudah disetujui pemilik folder)
- [ ] Tidak ada rahasia/kunci di kode
- [ ] Kontrak DB berubah? DATABASE.md sudah diperbarui
- [ ] Diuji di layar HP (lebar ±360 px)
- [ ] Baris tugas di TASKS.md sudah dicentang
```

**Aturan tinjauan**
- Minimal **1 reviewer**; migrasi dan perubahan RLS/fungsi `security definer` wajib **2 reviewer** atau 1 reviewer + checklist [docs/SECURITY.md](docs/SECURITY.md).
- Reviewer bergantian; jangan meninjau PR sendiri.
- Targetkan PR < 400 baris diff. Lebih besar dari itu, pecah.
- Balas tinjauan dalam 1 hari kerja agar branch tidak basi.

## 6. Definition of Done (selesai berarti)

- [ ] Memenuhi kriteria "Selesai jika" pada tugas di TASKS.md.
- [ ] Lint, `svelte-check`, tes unit, dan build lulus di CI.
- [ ] Teruji manual di HP (layar sempit, sentuhan, keyboard angka).
- [ ] Menangani status: memuat, kosong, error, dan jaringan putus.
- [ ] Teks antarmuka berbahasa Indonesia; format uang `Rp12.500`; angka desimal memakai koma.
- [ ] Tidak ada `console.log` sisa, TODO tanpa ID tugas, atau kode mati.
- [ ] Dokumen terkait diperbarui bila kontrak atau perilaku berubah.

## 7. Standar kode singkat

- TypeScript `strict`; hindari `any`.
- Komponen Svelte `PascalCase.svelte`; berkas lain `kebab-case.ts`.
- Komponen tidak memanggil Supabase langsung; lewat `api.ts` fitur.
- Fitur tidak mengimpor dari fitur lain; pindahkan ke `lib/shared`.
- Uang dan jumlah selalu lewat `shared/utils/money.ts` dan `qty.ts`.
- Jangan menyimpan logika harga, total, atau stok yang menentukan hasil resmi di klien.

## 8. Rahasia dan keamanan

- Jangan commit `.env`, `.env.admin`, keystore, atau token. Gunakan `.env.example` tanpa nilai nyata.
- Kunci `service_role` hanya di komputer admin.
- Jangan menempelkan data toko nyata di issue/PR.
- Temukan kerentanan? Beri tahu pemilik sistem langsung.

## 9. Komunikasi

- Sinkronisasi harian singkat (teks/voice 5–10 menit): kemarin, hari ini, hambatan.
- Perubahan di `shared/` atau kontrak DB **diumumkan** di grup.
- Keputusan penting ditulis di PR/issue (bukan hanya di chat).

## 10. Catatan GitHub: proteksi branch

Setahu saya (periksa kebijakan GitHub terbaru), proteksi branch seperti "wajib review" dan "wajib CI hijau" di paket **GitHub Free** hanya tersedia untuk repositori **publik**; untuk repositori **privat** butuh paket berbayar (GitHub Pro/Team). Karena repositori toko sebaiknya privat, pilihannya:
1. Memakai paket yang mendukung (mahasiswa mungkin berhak atas GitHub Student Developer Pack; cek kelayakan), lalu aktifkan proteksi branch `main`: wajib PR, wajib 1 approval, wajib status check CI, dan (opsional) wajib review pemilik kode.
2. Bila belum, **disiplin lewat kesepakatan**: tidak ada push langsung ke `main`, CI tetap dijalankan, dan PR tetap ditinjau.

**CODEOWNERS** (`.github/CODEOWNERS`) — ganti `@...` dengan nama pengguna GitHub:

```
/supabase/                          @track-a
/docs/DATABASE.md                   @track-a
/src/routes/kasir/                  @track-b
/src/routes/riwayat/                @track-b
/src/lib/features/kasir/            @track-b
/src/routes/produk/                 @track-c
/src/lib/features/produk/           @track-c
/src/routes/laporan/                @track-d
/src/lib/features/laporan/          @track-d
/.github/                           @track-d
/android/                           @track-d
/docs/RUNBOOK.md                    @track-d
/src/lib/shared/                    @integrator
/src/routes/+layout.svelte          @integrator
/src/routes/+layout.ts              @integrator
/src/routes/login/                  @integrator
```
