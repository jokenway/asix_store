# Deploy Asix Store

| Bagian | Proyek Vercel | Alamat | Konfigurasi |
|---|---|---|---|
| Frontend React + Vite | `asix-store` (root `frontend`) | <https://asix-store-brown.vercel.app> | `frontend/vercel.json` |
| Backend Spring Boot (container) | `asix-store-api` | <https://asix-store-api.vercel.app> | `Dockerfile.vercel` |
| Database PostgreSQL | Neon (paket Free), terhubung ke `asix-store-api` | | `application-postgres.properties` |

Setiap push ke `main` di `jokenway/asix_store` memasang ulang frontend dan backend otomatis.
Frontend memanggil `/api/...`, lalu Vercel meneruskannya ke backend.

## Cara kerja database

- Tabel dibuat sekali oleh `schema-postgres.sql` dan diisi data contoh oleh `DataAwalPostgres.java`
  saat database masih kosong. Perubahan skema setelah itu harus dijalankan manual di Neon.
- Kunci JWT dibuat acak otomatis dan disimpan di database (bisa diganti lewat env `JWT_SECRET`).
- Row Level Security aktif tanpa policy, jadi data hanya bisa diakses lewat backend.
- Deploy preview (branch lain) bisa memakai database yang sama dengan produksi.

## Batasan

- Backend tidur setelah sekitar 5 menit tanpa pengunjung; akses pertama setelahnya butuh ±10 detik atau lebih.
  Katalog tetap cepat karena disimpan di CDN, tetapi perubahan barang baru tampak setelah dimuat ulang.
- Ukuran satu kali unggah dibatasi Vercel sekitar 4,5 MB.
- Pembayaran hanya simulasi. Untuk kartu, pakai nomor uji `4111 1111 1111 1111`.

## Akun contoh

`pembeli@asix.test`, password `asix123`. Di situs online, akun penjual contoh dikunci karena
password-nya tertulis di repo; daftar akun baru lalu pilih "Jadi penjual" di halaman profil.
Di lokal, `penjual@asix.test` dan `rina@asix.test` tetap bisa dipakai dengan password yang sama.

## Mode demo (cadangan)

Ubah `VITE_DEMO=true` di `frontend/.env.production` lalu push: situs berjalan tanpa backend,
dengan data contoh di browser pengunjung.

## Menjalankan lokal (tidak berubah)

```bash
./mvnw spring-boot:run          # backend di :8081 (kunci JWT development otomatis)
cd frontend && npm run dev      # frontend di :5173
```

## Yang sudah diamankan untuk publik

- Hash password tidak pernah dikirim ke klien (`@JsonIgnore` di `User.password`).
- `GET /user/display` (daftar semua user) sekarang wajib login.
- Kunci JWT tidak ada di kode untuk server online (`Config/JwtConfig.java`).
