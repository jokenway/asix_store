# Asix Store — Frontend

UI marketplace gitar dengan tema "Kayu hangat". React 18 + Vite + React Router.

## Menjalankan

1. Jalankan backend dulu dari folder root project (port 8081):

   ```bash
   ./mvnw spring-boot:run
   ```

2. Jalankan frontend:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

3. Buka http://localhost:5173

Request ke `/api/*` diteruskan oleh Vite ke `http://localhost:8081`. Untuk backend di alamat lain,
set `VITE_BACKEND_URL` saat `npm run dev`, atau `VITE_API_BASE` (URL lengkap) saat `npm run build`.

## Akun contoh (H2, data hilang setiap backend restart)

Dibuat oleh `src/main/resources/h2-init.sql`. Password semua akun: `asix123`.

| Email | Peran |
|---|---|
| `penjual@asix.test` | Penjual (Bandung) |
| `rina@asix.test` | Penjual (Yogyakarta) |
| `pembeli@asix.test` | Pembeli (Jakarta) |

## Halaman

| Rute | Isi |
|---|---|
| `/`, `/kategori/gitar`, `/kategori/aksesoris` | Katalog: pencarian, urutan, filter harga, kota, merk, diskon, stok |
| `/barang/:id` | Detail: galeri foto, stok, jumlah (+/−), keranjang, beli sekarang, tawar, wishlist |
| `/keranjang` | Keranjang: pilih item, ubah jumlah, item hasil tawar memakai harga deal |
| `/checkout` | Alamat dan metode bayar dummy: virtual account, transfer bank, kartu, tunai |
| `/pesanan`, `/pesanan/:id` | Riwayat pesanan, instruksi bayar, simulasi bayar, batalkan |
| `/tawaran` | Tawaran pembeli: terima/tolak harga balik dari penjual |
| `/wishlist` | Barang yang disimpan |
| `/notifikasi` | Notifikasi tawaran dan pesanan untuk pembeli dan penjual |
| `/toko` | Penjual: jawab tawaran (terima, tolak, balas harga), barang, penjualan |
| `/jual`, `/jual/:id` | Pasang/ubah barang: stok, harga diskon, foto utama + 4 foto tambahan |
| `/masuk`, `/daftar`, `/profil` | Akun dan profil, beralih jadi penjual |

## Alur tawar-menawar

1. Pembeli menawar harga per unit untuk sejumlah unit (di bawah harga barang).
2. Penjual **menerima**, **menolak**, atau **membalas** dengan harga di antara tawaran dan harga barang.
3. Jika dibalas, pembeli menerima atau menolak harga balik itu.
4. Harga yang disepakati otomatis masuk keranjang. Stok baru berkurang saat checkout.

## Pembayaran (simulasi)

Tidak ada uang yang diproses. Kartu divalidasi di browser (pakai `4111 1111 1111 1111`)
dan hanya 4 digit terakhir yang dikirim ke server. VA dan transfer bank menunggu tombol
"Saya sudah bayar (simulasi)". Pesanan yang belum dibayar tidak dibatalkan otomatis.
