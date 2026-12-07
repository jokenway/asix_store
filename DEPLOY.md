# Deploy Asix Store untuk portofolio

| Bagian | Hosting | File konfigurasi |
|---|---|---|
| Backend Spring Boot (Java 8) | **Render** (Docker, paket gratis) | `Dockerfile`, `render.yaml` |
| Frontend React + Vite | **Vercel** (Hobby, gratis) | `frontend/vercel.json` |

Frontend memanggil `/api/...`; Vercel meneruskan request itu ke backend di Render
(lihat `rewrites` di `frontend/vercel.json`), jadi tidak ada masalah CORS.

Database memakai **H2 in-memory**: data contoh (3 akun, 14 barang, foto) dibuat ulang setiap
server menyala. Tawaran, pesanan, dan akun baru dari pengunjung **hilang** saat server restart
atau "tidur". Untuk portofolio ini justru praktis: demo selalu kembali bersih.

---

## Mode demo (sedang aktif)

Frontend di Vercel saat ini berjalan **tanpa backend**: data contoh dan aturan jual-beli ditiru di
browser pengunjung (`frontend/src/lib/demo.js`). Setelah backend di Render online, ubah
`VITE_DEMO=true` menjadi `false` di `frontend/.env.production`, lalu commit dan push.
`npm run dev` tidak terpengaruh dan tetap memakai backend lokal.

---

## 0. Persiapan

1. Commit dan push semua perubahan ke GitHub (`jokenway/asix_store`).
2. Repo ini dibuat dari kondisi terakhir proyek, tanpa riwayat repo lama, jadi password database
   lama tidak ikut terbawa. Kalau database lama itu masih aktif, password-nya tetap perlu diganti.

## 1. Backend di Render

1. Masuk ke <https://dashboard.render.com> dan hubungkan akun GitHub.
2. **New → Blueprint**, pilih repo `asix_store`. Render membaca `render.yaml` dan membuat
   layanan web **asix-store-api** (Docker, gratis) dengan:
   - `JWT_SECRET`: dibuat acak otomatis oleh Render (kunci tanda tangan token login);
   - `SPRING_PROFILES_ACTIVE=staging`.
3. Tunggu build pertama (±5–10 menit). Setelah status **Live**, catat alamatnya, mis.
   `https://asix-store-api.onrender.com`.
4. Uji: buka `https://<alamat-render>/barang` → harus muncul JSON berisi 14 barang.

> Paket gratis Render "tidur" setelah ±15 menit tanpa akses. Akses pertama setelahnya butuh
> ±1 menit; frontend akan menampilkan pesan "Server sedang dinyalakan…".

## 2. Frontend di Vercel

1. Kalau alamat Render **bukan** `https://asix-store-api.onrender.com`, ubah `destination`
   di `frontend/vercel.json`, commit, dan push.
2. Masuk ke <https://vercel.com>, **Add New → Project**, pilih repo `asix_store`.
3. **Root Directory: `frontend`** (penting). Framework otomatis terdeteksi sebagai Vite;
   build command `npm run build`, output `dist`.
4. **Deploy**. Hasilnya mis. `https://asix-store.vercel.app`.
5. Uji: beranda tampil dengan foto barang, buka `/barang/1` lalu refresh (tidak boleh 404),
   lalu masuk dengan akun contoh.

## 3. Akun demo untuk pengunjung portofolio

Password semua akun: `asix123`

| Email | Peran |
|---|---|
| `pembeli@asix.test` | Pembeli: keranjang, tawar, checkout |
| `penjual@asix.test` | Penjual: toko, balas tawaran, pasang barang |
| `rina@asix.test` | Penjual kedua |

Pembayaran hanya simulasi. Untuk kartu, pakai nomor uji `4111 1111 1111 1111`.

## Menjalankan lokal (tidak berubah)

```bash
./mvnw spring-boot:run          # backend di :8081 (kunci JWT development otomatis)
cd frontend && npm run dev      # frontend di :5173
```

## Yang sudah diamankan untuk publik

- Hash password tidak pernah dikirim ke klien (`@JsonIgnore` di `User.password`).
- `GET /user/display` (daftar semua user) sekarang wajib login.
- Kunci JWT dibaca dari env `JWT_SECRET` (`Config/JwtConfig.java`), tidak lagi di kode.
