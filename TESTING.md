# Laporan pengujian Asix Store

Tanggal: 6 Desember 2026 · Cakupan: backend Spring Boot, frontend React, alur jual-beli, keamanan API.

## Ringkasan

| | Hasil |
|---|---|
| Test otomatis backend (JUnit + MockMvc, H2) | **53 lulus**, 0 gagal |
| Test otomatis frontend (Vitest) | **25 lulus**, 0 gagal |
| Lint frontend (ESLint) | 0 error |
| Audit dependensi produksi (`npm audit --omit=dev`) | **0 celah** |
| Uji manual di browser (regresi) | Semua alur utama lolos |
| Temuan keamanan & bug | **17 ditemukan, 15 diperbaiki**, 2 diterima sebagai risiko (lihat bawah) |

Menjalankan semua test:

```bash
./mvnw test                     # backend
cd frontend && npm test         # frontend
```

CI GitHub Actions (`.github/workflows/ci.yml`) menjalankan test backend, lint, test, build, dan audit
frontend di setiap push.

## Metode

1. **Probing manual** API yang berjalan dengan `curl`: hak akses antar user (IDOR), token palsu,
   input tidak valid, unggah file, endpoint lama.
2. **TDD untuk perbaikan**: setiap temuan ditulis sebagai test yang **gagal dulu** (18 merah),
   lalu kode diperbaiki sampai hijau. Test tetap ada sebagai pengaman regresi.
3. **Regresi di browser**: daftar, masuk, katalog, keranjang, tawar, checkout kartu, toko penjual,
   pasang dan ubah barang — dengan console browser dipantau untuk error.

## Temuan dan status

| # | Temuan | Jenis | Tingkat | Status |
|---|---|---|---|---|
| 1 | Registrasi dengan email terdaftar mengembalikan **alamat dan telepon pemilik akun** ke siapa pun | Keamanan | Tinggi | Diperbaiki |
| 2 | Filter JWT menangkap **semua** error controller → status 403 palsu + **pesan exception internal bocor** | Keamanan / bug | Tinggi | Diperbaiki |
| 3 | Endpoint tawar lama `PUT /barang/tawar/{id}`: pembeli mana pun bisa **mengunci barang** (status DITAWAR) sehingga tidak bisa dibeli | Keamanan | Tinggi | Dinonaktifkan (410) |
| 4 | Barang dengan **harga negatif / nol** diterima | Bug | Tinggi | Diperbaiki |
| 5 | Profil `staging` (dipakai server publik) **mencatat query SQL + nilai parameter** (email, hash password) di log | Keamanan | Tinggi | Diperbaiki |
| 6 | User login bisa melihat **profil (alamat, telepon) user lain** dan **daftar semua user** | Keamanan | Sedang | Diperbaiki |
| 7 | Bisa melihat **daftar beli milik user lain** (`/daftar-beli/{id}`) | Keamanan (IDOR) | Sedang | Diperbaiki |
| 8 | Penjual bisa **memindahkan barang ke akun lain** lewat `userId` di URL update | Keamanan | Sedang | Diperbaiki |
| 9 | Endpoint transaksi lama menerima `userId` sembarang dan mengubah data lewat `GET` | Keamanan | Sedang | Dinonaktifkan (410) |
| 10 | **Access token bisa dipakai sebagai refresh token** → sesi tidak pernah berakhir | Keamanan | Sedang | Diperbaiki (claim `type=refresh`) |
| 11 | File **bukan gambar** (HTML, SVG berisi skrip) bisa diunggah sebagai foto | Keamanan | Sedang | Diperbaiki (cek *magic bytes*) |
| 12 | Registrasi dan pasang barang dengan **data kosong / email tidak valid** diterima | Bug | Sedang | Diperbaiki |
| 13 | Foto 1–2 MB **gagal diunggah** (batas server 1 MB, frontend 2 MB) | Bug | Sedang | Diperbaiki (2 MB/file) |
| 14 | `react-router` 6.x: celah open redirect & ReDoS (advisori GitHub) | Dependensi | Tinggi* | Diperbarui ke v7 |
| 15 | Setelah upgrade router: **daftar akun berakhir di beranda**, bukan di profil | Bug (regresi) | Sedang | Diperbaiki |
| 16 | Barang berfoto ilustrasi SVG **tidak bisa diubah** tanpa mengganti foto | Bug (regresi) | Sedang | Diperbaiki (foto opsional saat update) |
| 17 | Barang tidak ada → 403 / 202 kosong, bukan 404 | Bug | Rendah | Diperbaiki |

\* Risiko nyata di aplikasi ini rendah (tujuan navigasi selalu path internal), tapi tetap diperbarui.

Yang **sudah aman** sejak awal: token tanpa tanda tangan (`alg: none`) dan token dengan kunci lain
ditolak; SQL injection lewat path tidak berpengaruh (JPA memakai parameter); keranjang, pesanan,
dan notifikasi orang lain tidak bisa diakses; jumlah negatif ditolak; penjual tidak bisa menawar.

## Risiko yang diterima / pekerjaan lanjutan

| Risiko | Alasan / saran |
|---|---|
| **Race condition stok**: dua checkout bersamaan untuk unit terakhir bisa sama-sama lolos | Satu instance H2 untuk demo → kecil. Untuk produksi: `@Version` (optimistic locking) di `Barang`. |
| **Tidak ada rate limit login** (brute force) | Tambahkan pembatas per IP/email (mis. Bucket4j) bila dipakai sungguhan. |
| Registrasi memberi tahu bahwa email sudah terdaftar (enumerasi akun) | Umum di marketplace; data pribadi tidak lagi bocor. |
| Token disimpan di `localStorage` | Rentan bila ada XSS; React meng-escape semua teks dan tidak ada `dangerouslySetInnerHTML`. |
| Celah di dependensi **development** (vitest/esbuild) | Tidak ikut ke build produksi; perbaikan butuh upgrade major vitest. |
| Pesanan VA/transfer tidak batal otomatis setelah 24 jam | Batas waktu hanya ditampilkan; butuh job terjadwal. |
| Password database Heroku lama ada di **riwayat git** | Lihat `DEPLOY.md` bagian 0 sebelum repo dipublikasikan. |

## Daftar test otomatis

**Backend** (`src/test/java/com/Platinum/Asixstore/`)

- `SecurityTest` (19): token hilang/palsu/kunci lain, access vs refresh token, kebocoran password
  dan data pribadi, validasi registrasi, IDOR profil dan daftar beli, error tanpa detail internal,
  endpoint lama nonaktif, hak akses per peran, notifikasi orang lain.
- `BarangTest` (11): pasang barang valid tanpa batas 4, harga/nama/merk/tipe tidak valid, foto bukan
  gambar, foto 1,5 MB, update tidak memindahkan pemilik, update tanpa foto, stok 0 → habis, 404,
  hapus barang beserta tawaran/wishlist/keranjang.
- `OrderFlowTest` (12): checkout lintas penjual dipecah per toko dengan satu pembayaran; penjualan
  tidak bocor antar toko; rantai konfirmasi → disiapkan → dikirim → diterima; urutan langkah dijaga;
  kurir dan resi wajib (kecuali diantar sendiri); penjual lain ditolak; pembatalan dua arah dan
  pengembalian stok; batal tertutup setelah dikirim; COD lunas saat barang diterima; ulasan hanya
  setelah selesai, satu kali, ikut rata-rata; respons sesudah aksi membawa keadaan ulasan; ulasan
  orang lain ditolak.
- `MarketFlowTest` (10): alur lengkap tawar → balas → terima → checkout VA → bayar; stok habis
  menutup tawaran lain dan batal mengembalikan stok; diskon; batas stok keranjang; jumlah hasil tawar
  terkunci; aturan tawaran dan harga balik; checkout kartu (hanya 4 digit disimpan); pesanan orang
  lain; wishlist.

**Frontend** (`frontend/src/lib/*.test.js`)

- `format.test.js`: format Rupiah, deteksi tipe gambar, base64 → File, jenis gitar
  (akustik-elektrik tetap akustik), harga diskon efektif dan persen.
- `payment.test.js`: validasi nomor kartu (Luhn) dan masa berlaku.
- `api.test.js`: error dari backend, server tidur (502/503/504), offline, refresh token otomatis
  lalu ulang request, logout bila refresh gagal, format body form/JSON, decode JWT.
