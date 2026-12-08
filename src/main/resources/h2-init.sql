-- Inisialisasi database H2 (in-memory) untuk development lokal.
-- Dijalankan otomatis setelah Hibernate membuat tabel (lihat spring.sql.init.* di application-*.properties).
-- Dulu view dan data master ini dibuat manual di PostgreSQL; di H2 harus dibuat ulang setiap start.

-- 1. Data master
INSERT INTO role_tabel (role_name) VALUES ('BUYER');   -- id 1
INSERT INTO role_tabel (role_name) VALUES ('SELLER');  -- id 2

INSERT INTO status_tabel (status_barang) VALUES ('TERSEDIA'); -- id 1
INSERT INTO status_tabel (status_barang) VALUES ('TERJUAL');  -- id 2
INSERT INTO status_tabel (status_barang) VALUES ('DITAWAR');  -- id 3

-- 2. View (Hibernate membuatnya sebagai tabel kosong; ganti dengan view sungguhan)
DROP TABLE IF EXISTS view_barang;
CREATE VIEW view_barang AS
SELECT b.barang_id, b.barang_img, b.nama_barang, b.deskripsi,
       s.status_id, s.status_barang, b.tipe_barang, b.harga_barang,
       u.no_telepon, u.user_id, u.email AS email_seller, u.nama AS nama_seller,
       u.kota, b.merk, b.seri, u.img AS profile_penjual,
       b.stok, b.harga_diskon, b.created_at
FROM barang_table b
JOIN user_tabel u ON u.user_id = b.user_id
JOIN status_master sm ON sm.barang_id = b.barang_id
JOIN status_tabel s ON s.status_id = sm.status_id;

-- Notifikasi untuk penjual: tawaran yang masuk
DROP TABLE IF EXISTS view_notifikasi;
CREATE VIEW view_notifikasi AS
SELECT b.barang_id, n.user_id_buyer, b.user_id AS user_id_seller, b.nama_barang,
       s.status_barang, b.harga_barang, b.harga_tawar, b.barang_img AS gambar_barang,
       ub.nama AS nama_buyer, COALESCE(b.updated_at, n.updated_at) AS tanggal_tawar,
       ub.kota, ub.img AS profile_buyer
FROM notifikasi_tabel n
JOIN barang_table b ON b.barang_id = n.barang_id
JOIN user_tabel ub ON ub.user_id = n.user_id_buyer
JOIN status_master sm ON sm.barang_id = b.barang_id
JOIN status_tabel s ON s.status_id = sm.status_id;

-- Daftar beli / notifikasi untuk pembeli
DROP TABLE IF EXISTS view_notifikasi_seller;
CREATE VIEW view_notifikasi_seller AS
SELECT b.barang_id, bb.user_id AS user_id_buyer, b.user_id AS user_id_seller, b.nama_barang,
       s.status_barang, b.harga_barang, b.harga_tawar, b.barang_img AS gambar_barang,
       b.updated_at AS tanggal_tawar, b.tipe_barang, us.img AS profile_seller
FROM barang_buyer bb
JOIN barang_table b ON b.barang_id = bb.barang_id
JOIN user_tabel us ON us.user_id = b.user_id
JOIN status_master sm ON sm.barang_id = b.barang_id
JOIN status_tabel s ON s.status_id = sm.status_id;

-- 3. Akun contoh (password semua: asix123)
INSERT INTO user_tabel (nama, email, password, alamat, no_telepon, kota)
VALUES ('Budi Santoso', 'penjual@asix.test', '$2a$10$DQmuHl6JTiF4JL1b/2sWi.K0q1BQlNtt3ao3GX/.6yrek4MysJFV6', 'Jl. Braga No. 12', 81234567890, 'Bandung');
INSERT INTO user_tabel (nama, email, password, alamat, no_telepon, kota)
VALUES ('Rina Kusuma', 'rina@asix.test', '$2a$10$DQmuHl6JTiF4JL1b/2sWi.K0q1BQlNtt3ao3GX/.6yrek4MysJFV6', 'Jl. Malioboro No. 5', 81398765432, 'Yogyakarta');
INSERT INTO user_tabel (nama, email, password, alamat, no_telepon, kota)
VALUES ('Andi Pratama', 'pembeli@asix.test', '$2a$10$DQmuHl6JTiF4JL1b/2sWi.K0q1BQlNtt3ao3GX/.6yrek4MysJFV6', 'Jl. Kemang Raya No. 8', 81211122233, 'Jakarta');

INSERT INTO user_role (user_id, role_id) SELECT user_id, 2 FROM user_tabel WHERE email = 'penjual@asix.test';
INSERT INTO user_role (user_id, role_id) SELECT user_id, 2 FROM user_tabel WHERE email = 'rina@asix.test';
INSERT INTO user_role (user_id, role_id) SELECT user_id, 1 FROM user_tabel WHERE email = 'pembeli@asix.test';

-- 4. Barang contoh. Foto dibaca dari src/main/resources/seed/ (classpath) saat start.
INSERT INTO barang_table (user_id, nama_barang, merk, seri, deskripsi, tipe_barang, barang_img, harga_barang, harga_tawar, stok, harga_diskon, created_at)
SELECT user_id, 'Fender CD-60SCE Natural', 'Fender', 'CD-60SCE', 'Akustik-elektrik dreadnought dengan cutaway dan preamp bawaan. Top solid spruce, siap dicolok ke ampli. Kondisi 95%.', 'GITAR',
       FILE_READ('classpath:seed/gitar-akustik-cutaway.jpg'), 3250000, 3250000, 2, 2950000, NOW()
FROM user_tabel WHERE email = 'penjual@asix.test';
INSERT INTO barang_table (user_id, nama_barang, merk, seri, deskripsi, tipe_barang, barang_img, harga_barang, harga_tawar, stok, harga_diskon, created_at)
SELECT user_id, 'Pick Alice Nylon 1.20mm', 'Alice', 'Nylon 1.20mm', 'Pick nylon tebal warna merah, grip bertekstur supaya tidak licin. Harga per buah.', 'AKSESORIS',
       FILE_READ('classpath:seed/pick-alice-merah.jpg'), 5000, 5000, 50, NULL, NOW()
FROM user_tabel WHERE email = 'penjual@asix.test';
INSERT INTO barang_table (user_id, nama_barang, merk, seri, deskripsi, tipe_barang, barang_img, harga_barang, harga_tawar, stok, harga_diskon, created_at)
SELECT user_id, 'Pick Fender 351 Heavy', 'Fender', '351 Shell Heavy', 'Pick celluloid motif tortoise shell, ketebalan heavy. Cocok untuk strumming dan lead. Harga per buah.', 'AKSESORIS',
       FILE_READ('classpath:seed/pick-fender-heavy.jpg'), 12000, 12000, 30, 9500, NOW()
FROM user_tabel WHERE email = 'penjual@asix.test';
INSERT INTO barang_table (user_id, nama_barang, merk, seri, deskripsi, tipe_barang, barang_img, harga_barang, harga_tawar, stok, harga_diskon, created_at)
SELECT user_id, 'Gitar Akustik Mahogany', 'Taylor', 'GS Mini Mahogany', 'Gitar travel dengan suara besar. Top mahogany solid, nyaman dibawa ke mana-mana. Ada baret halus di bagian belakang.', 'GITAR',
       FILE_READ('classpath:seed/gitar-mahogany.jpg'), 8400000, 8400000, 1, NULL, NOW()
FROM user_tabel WHERE email = 'rina@asix.test';
INSERT INTO barang_table (user_id, nama_barang, merk, seri, deskripsi, tipe_barang, barang_img, harga_barang, harga_tawar, stok, harga_diskon, created_at)
SELECT user_id, 'Cordoba C9 Cedar', 'Cordoba', 'C9 Cedar', 'Gitar klasik senar nilon, top solid cedar dan rosette motif mosaik. Suara hangat untuk fingerstyle.', 'GITAR',
       FILE_READ('classpath:seed/gitar-klasik-cordoba.jpg'), 9500000, 9500000, 1, NULL, NOW()
FROM user_tabel WHERE email = 'rina@asix.test';
INSERT INTO barang_table (user_id, nama_barang, merk, seri, deskripsi, tipe_barang, barang_img, harga_barang, harga_tawar, stok, harga_diskon, created_at)
SELECT user_id, 'Pick Hitam Matte Medium', 'Lokal', 'Medium 0.73mm', 'Pick hitam permukaan matte, tidak mudah lepas dari jari. Harga per buah.', 'AKSESORIS',
       FILE_READ('classpath:seed/pick-hitam.jpg'), 4000, 4000, 3, NULL, NOW()
FROM user_tabel WHERE email = 'rina@asix.test';

-- 6 gitar dan 2 capo tambahan (ilustrasi SVG dari frontend/scripts/gen-seed-svg.mjs; ganti dengan foto asli lewat "Ubah barang").
INSERT INTO barang_table (user_id, nama_barang, merk, seri, deskripsi, tipe_barang, barang_img, harga_barang, harga_tawar, stok, harga_diskon, created_at)
SELECT user_id, 'Yamaha F310 Natural', 'Yamaha', 'F310', 'Gitar akustik dreadnought favorit pemula. Suara hangat dan seimbang, action rendah, senar baru diganti.', 'GITAR',
       FILE_READ('classpath:seed/gitar-yamaha-f310.svg'), 1650000, 1650000, 3, NULL, NOW()
FROM user_tabel WHERE email = 'penjual@asix.test';
INSERT INTO barang_table (user_id, nama_barang, merk, seri, deskripsi, tipe_barang, barang_img, harga_barang, harga_tawar, stok, harga_diskon, created_at)
SELECT user_id, 'Cort AD810 Open Pore', 'Cort', 'AD810 OP', 'Akustik dreadnought finishing open pore. Ringan dan nyaring, cocok untuk latihan dan manggung kecil.', 'GITAR',
       FILE_READ('classpath:seed/gitar-cort-ad810.svg'), 1400000, 1400000, 5, 1290000, NOW()
FROM user_tabel WHERE email = 'penjual@asix.test';
INSERT INTO barang_table (user_id, nama_barang, merk, seri, deskripsi, tipe_barang, barang_img, harga_barang, harga_tawar, stok, harga_diskon, created_at)
SELECT user_id, 'Squier Stratocaster Sunburst', 'Squier', 'Sonic Stratocaster', 'Gitar elektrik model double cutaway, 3 pickup single-coil. Warna sunburst, kondisi mulus.', 'GITAR',
       FILE_READ('classpath:seed/gitar-squier-strat.svg'), 3100000, 3100000, 2, NULL, NOW()
FROM user_tabel WHERE email = 'penjual@asix.test';
INSERT INTO barang_table (user_id, nama_barang, merk, seri, deskripsi, tipe_barang, barang_img, harga_barang, harga_tawar, stok, harga_diskon, created_at)
SELECT user_id, 'Yamaha C40 Klasik', 'Yamaha', 'C40', 'Gitar klasik senar nilon untuk belajar. Leher lebar dan nyaman untuk fingerstyle.', 'GITAR',
       FILE_READ('classpath:seed/gitar-yamaha-c40.svg'), 1150000, 1150000, 4, 990000, NOW()
FROM user_tabel WHERE email = 'rina@asix.test';
INSERT INTO barang_table (user_id, nama_barang, merk, seri, deskripsi, tipe_barang, barang_img, harga_barang, harga_tawar, stok, harga_diskon, created_at)
SELECT user_id, 'Ibanez GRG121 Elektrik Hitam', 'Ibanez', 'GRG121', 'Gitar elektrik hitam dengan leher tipis dan cepat. Pas untuk rock dan metal.', 'GITAR',
       FILE_READ('classpath:seed/gitar-ibanez-grg.svg'), 3600000, 3600000, 1, 3350000, NOW()
FROM user_tabel WHERE email = 'rina@asix.test';
INSERT INTO barang_table (user_id, nama_barang, merk, seri, deskripsi, tipe_barang, barang_img, harga_barang, harga_tawar, stok, harga_diskon, created_at)
SELECT user_id, 'Epiphone Les Paul Special Merah', 'Epiphone', 'Les Paul Special', 'Gitar elektrik single cutaway dengan 2 humbucker. Suara tebal, hardware emas.', 'GITAR',
       FILE_READ('classpath:seed/gitar-epiphone-lp.svg'), 4200000, 4200000, 1, NULL, NOW()
FROM user_tabel WHERE email = 'rina@asix.test';
INSERT INTO barang_table (user_id, nama_barang, merk, seri, deskripsi, tipe_barang, barang_img, harga_barang, harga_tawar, stok, harga_diskon, created_at)
SELECT user_id, 'Capo Kyser Quick-Change Hitam', 'Kyser', 'KG6B', 'Capo pegas untuk gitar akustik dan elektrik. Pindah fret dengan satu tangan.', 'AKSESORIS',
       FILE_READ('classpath:seed/capo-kyser-hitam.jpg'), 250000, 250000, 8, 199000, NOW()
FROM user_tabel WHERE email = 'penjual@asix.test';
INSERT INTO barang_table (user_id, nama_barang, merk, seri, deskripsi, tipe_barang, barang_img, harga_barang, harga_tawar, stok, harga_diskon, created_at)
SELECT user_id, 'Capo Alice A007D Emas', 'Alice', 'A007D', 'Capo klip warna emas dengan sekrup penyetel tekanan. Ringan dan murah.', 'AKSESORIS',
       FILE_READ('classpath:seed/capo-alice-emas.jpg'), 45000, 45000, 15, NULL, NOW()
FROM user_tabel WHERE email = 'rina@asix.test';

INSERT INTO status_master (barang_id, status_id) SELECT barang_id, 1 FROM barang_table;
