// Backend tiruan untuk mode demo (VITE_DEMO=true). Aturannya mengikuti backend Spring Boot.
// Semua data hanya tersimpan di localStorage browser pengunjung; tidak ada yang dikirim ke server.

const KEY = 'asix.demo.v1'
const AKTIF = ['MENUNGGU_PENJUAL', 'MENUNGGU_PEMBELI']
const METODE = ['TUNAI', 'KARTU', 'VIRTUAL_ACCOUNT', 'TRANSFER_BANK']
const BANK = ['BCA', 'BNI', 'BRI', 'MANDIRI']
const STATUS_NAMA = { 1: 'TERSEDIA', 2: 'TERJUAL' }
const LINK_PENJUAL = '/toko?tab=tawaran'

// [sellerId, nama, merk, seri, tipe, foto, harga, stok, diskon, deskripsi]
const BARANG = [
  [1, 'Fender CD-60SCE Natural', 'Fender', 'CD-60SCE', 'GITAR', 'gitar-akustik-cutaway.jpg', 3250000, 2, 2950000, 'Akustik-elektrik dreadnought dengan cutaway dan preamp bawaan. Top solid spruce, siap dicolok ke ampli. Kondisi 95%.'],
  [1, 'Pick Alice Nylon 1.20mm', 'Alice', 'Nylon 1.20mm', 'AKSESORIS', 'pick-alice-merah.jpg', 5000, 50, null, 'Pick nylon tebal warna merah, grip bertekstur supaya tidak licin. Harga per buah.'],
  [1, 'Pick Fender 351 Heavy', 'Fender', '351 Shell Heavy', 'AKSESORIS', 'pick-fender-heavy.jpg', 12000, 30, 9500, 'Pick celluloid motif tortoise shell, ketebalan heavy. Cocok untuk strumming dan lead. Harga per buah.'],
  [2, 'Gitar Akustik Mahogany', 'Taylor', 'GS Mini Mahogany', 'GITAR', 'gitar-mahogany.jpg', 8400000, 1, null, 'Gitar travel dengan suara besar. Top mahogany solid, nyaman dibawa ke mana-mana. Ada baret halus di bagian belakang.'],
  [2, 'Cordoba C9 Cedar', 'Cordoba', 'C9 Cedar', 'GITAR', 'gitar-klasik-cordoba.jpg', 9500000, 1, null, 'Gitar klasik senar nilon, top solid cedar dan rosette motif mosaik. Suara hangat untuk fingerstyle.'],
  [2, 'Pick Hitam Matte Medium', 'Lokal', 'Medium 0.73mm', 'AKSESORIS', 'pick-hitam.jpg', 4000, 3, null, 'Pick hitam permukaan matte, tidak mudah lepas dari jari. Harga per buah.'],
  [1, 'Yamaha F310 Natural', 'Yamaha', 'F310', 'GITAR', 'gitar-yamaha-f310.svg', 1650000, 3, null, 'Gitar akustik dreadnought favorit pemula. Suara hangat dan seimbang, action rendah, senar baru diganti.'],
  [1, 'Cort AD810 Open Pore', 'Cort', 'AD810 OP', 'GITAR', 'gitar-cort-ad810.svg', 1400000, 5, 1290000, 'Akustik dreadnought finishing open pore. Ringan dan nyaring, cocok untuk latihan dan manggung kecil.'],
  [1, 'Squier Stratocaster Sunburst', 'Squier', 'Sonic Stratocaster', 'GITAR', 'gitar-squier-strat.svg', 3100000, 2, null, 'Gitar elektrik model double cutaway, 3 pickup single-coil. Warna sunburst, kondisi mulus.'],
  [2, 'Yamaha C40 Klasik', 'Yamaha', 'C40', 'GITAR', 'gitar-yamaha-c40.svg', 1150000, 4, 990000, 'Gitar klasik senar nilon untuk belajar. Leher lebar dan nyaman untuk fingerstyle.'],
  [2, 'Ibanez GRG121 Elektrik Hitam', 'Ibanez', 'GRG121', 'GITAR', 'gitar-ibanez-grg.svg', 3600000, 1, 3350000, 'Gitar elektrik hitam dengan leher tipis dan cepat. Pas untuk rock dan metal.'],
  [2, 'Epiphone Les Paul Special Merah', 'Epiphone', 'Les Paul Special', 'GITAR', 'gitar-epiphone-lp.svg', 4200000, 1, null, 'Gitar elektrik single cutaway dengan 2 humbucker. Suara tebal, hardware emas.'],
  [1, 'Capo Kyser Quick-Change Hitam', 'Kyser', 'KG6B', 'AKSESORIS', 'capo-kyser-hitam.svg', 250000, 8, 199000, 'Capo pegas untuk gitar akustik dan elektrik. Pindah fret dengan satu tangan.'],
  [2, 'Capo Alice A007D Emas', 'Alice', 'A007D', 'AKSESORIS', 'capo-alice-emas.svg', 45000, 15, null, 'Capo klip warna emas dengan sekrup penyetel tekanan. Ringan dan murah.'],
]

const now = () => new Date().toISOString()
const rp = (n) => `Rp${Number(n).toLocaleString('id-ID')}`

class DemoError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}
const fail = (status, message) => {
  throw new DemoError(status, message)
}
const bad = (message) => fail(400, message)

// ---------- Penyimpanan ----------

function seed() {
  const createdAt = now()
  const akun = (userId, nama, email, role, alamat, noTelepon, kota) => ({ userId, nama, email, sandi: null, role, alamat, noTelepon, kota, img: null })
  return {
    seq: 100,
    users: [
      akun(1, 'Budi Santoso', 'penjual@asix.test', 'SELLER', 'Jl. Braga No. 12', 81234567890, 'Bandung'),
      akun(2, 'Rina Kusuma', 'rina@asix.test', 'SELLER', 'Jl. Malioboro No. 5', 81398765432, 'Yogyakarta'),
      akun(3, 'Andi Pratama', 'pembeli@asix.test', 'BUYER', 'Jl. Kemang Raya No. 8', 81211122233, 'Jakarta'),
    ],
    barang: BARANG.map(([userId, namaBarang, merk, seri, tipeBarang, foto, hargaBarang, stok, hargaDiskon, deskripsi], i) => ({
      barangId: i + 1, userId, namaBarang, merk, seri, tipeBarang, barangImg: `/demo/${foto}`, hargaBarang, stok, hargaDiskon, deskripsi, statusId: 1, createdAt,
    })),
    foto: [],
    wishlist: [],
    keranjang: [],
    penawaran: [],
    pesanan: [],
    notif: [],
  }
}

let memori = null // cadangan bila localStorage diblokir

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY))
    if (s?.barang) return s
  } catch {
    /* data rusak atau penyimpanan diblokir */
  }
  return memori ? JSON.parse(memori) : seed()
}

function save(db) {
  const s = JSON.stringify(db)
  try {
    localStorage.setItem(KEY, s)
  } catch (e) {
    if (e?.name === 'QuotaExceededError') bad('Penyimpanan demo di browser ini penuh. Hapus beberapa foto atau pakai foto yang lebih kecil.')
    memori = s
  }
}

// ---------- Bantuan ----------

async function hash(email, password) {
  const bytes = new TextEncoder().encode(`${email.toLowerCase()}:${password}`)
  const out = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(out), (b) => b.toString(16).padStart(2, '0')).join('')
}

const b64url = (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
// Bukan token sungguhan: hanya penanda akun mana yang aktif di browser ini.
const token = (u) => `demo.${b64url(JSON.stringify({ sub: u.email, roles: [u.role] }))}.demo`
const sesi = (u) => ({ access_token: token(u), refresh_token: token(u) })

function userDariToken(db, init) {
  try {
    const p = init.headers.Authorization.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const { sub } = JSON.parse(decodeURIComponent(escape(atob(p))))
    return db.users.find((u) => u.email === sub) || null
  } catch {
    return null
  }
}

async function bacaFoto(file, label) {
  const b = new Uint8Array(await file.arrayBuffer())
  const teks = String.fromCharCode(...b.slice(0, 12))
  if (!(/^\xff\xd8\xff|^\x89PNG|^GIF8/.test(teks) || (teks.startsWith('RIFF') && teks.endsWith('WEBP')))) bad(`${label} harus berupa gambar JPG, PNG, GIF, atau WebP.`)
  // Perkecil supaya muat di localStorage (batasnya sekitar 5 MB).
  let bitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    bad(`${label} tidak bisa dibaca.`)
  }
  const skala = Math.min(1, 800 / Math.max(bitmap.width, bitmap.height))
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(bitmap.width * skala))
  c.height = Math.max(1, Math.round(bitmap.height * skala))
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.drawImage(bitmap, 0, 0, c.width, c.height)
  return c.toDataURL('image/jpeg', 0.8).split(',')[1]
}

const harga = (b) => (b.hargaDiskon > 0 && b.hargaDiskon < b.hargaBarang ? b.hargaDiskon : b.hargaBarang)
const kode = (id) => `ASX-${String(id).padStart(6, '0')}`

// ---------- Aksi ----------

function aksi(db, me, body) {
  const id = () => ++db.seq
  const user = (uid) => db.users.find((u) => u.userId === uid)
  const login = () => me || fail(401, 'Masuk dulu untuk melanjutkan.')
  const buyer = () => (login().role === 'BUYER' ? me : fail(403, 'Fitur ini hanya untuk akun pembeli.'))
  const seller = () => (login().role === 'SELLER' ? me : fail(403, 'Fitur ini hanya untuk akun penjual.'))
  const barang = (bid) => db.barang.find((b) => b.barangId === Number(bid)) || fail(404, 'Barang tidak ditemukan.')
  const barangku = (bid) => {
    login()
    const b = barang(bid)
    return b.userId === me.userId ? b : fail(403, 'Bukan barangmu.')
  }
  const kirim = (userId, tipe, judul, pesan, tautan) => db.notif.unshift({ id: id(), userId, tipe, judul, pesan, tautan, dibaca: false, createdAt: now() })

  const vUser = (u) => ({ userId: u.userId, nama: u.nama, kota: u.kota, img: u.img })
  const vProfil = (u) => ({ userId: u.userId, nama: u.nama, email: u.email, alamat: u.alamat, noTelepon: u.noTelepon, kota: u.kota, img: u.img, roles: [{ roleName: u.role }] })
  // Nomor telepon penjual sengaja kosong: akun contoh tidak boleh mengarahkan pengunjung ke WhatsApp orang lain.
  const vKatalog = (b) => {
    const s = user(b.userId)
    return { ...b, statusBarang: STATUS_NAMA[b.statusId], noTelepon: null, emailSeller: s.email, namaSeller: s.nama, kota: s.kota, profilePenjual: s.img }
  }
  const vBarang = (b) => {
    const s = user(b.userId)
    const { barangId, namaBarang, merk, seri, tipeBarang, barangImg, hargaBarang, hargaDiskon, stok, statusId } = b
    return { barangId, namaBarang, merk, seri, tipeBarang, barangImg, hargaBarang, hargaDiskon, hargaEfektif: harga(b), stok, statusId, statusBarang: STATUS_NAMA[statusId], sellerId: s.userId, namaSeller: s.nama, kota: s.kota }
  }
  const vTawar = (p) => ({ ...p, barang: vBarang(barang(p.barangId)), buyer: vUser(user(p.buyerId)) })
  const vItem = (k) => {
    const b = barang(k.barangId)
    return {
      itemId: k.itemId, jumlah: k.jumlah, hargaSatuan: k.hargaDeal ?? harga(b), hargaNormal: harga(b), dariTawaran: k.penawaranId != null,
      penawaranId: k.penawaranId, tersedia: b.statusId === 1 && b.stok >= k.jumlah, barang: vBarang(b),
    }
  }
  const vPesanan = (p, lengkap) => {
    const { items, buyerId, ...sisa } = p
    return { ...sisa, kode: kode(p.pesananId), buyer: vUser(user(buyerId)), jumlahBarang: items.reduce((n, i) => n + i.jumlah, 0), ...(lengkap ? { items } : { itemPertama: items[0] }) }
  }

  const tawaran = (pid) => {
    login()
    const p = db.penawaran.find((x) => x.penawaranId === Number(pid)) || fail(404, 'Tawaran tidak ditemukan.')
    const b = barang(p.barangId)
    return { p, b, isSeller: b.userId === me.userId, isBuyer: p.buyerId === me.userId }
  }
  const keranjangku = () => {
    const { userId } = login()
    return db.keranjang.filter((k) => k.buyerId === userId).sort((a, b) => b.itemId - a.itemId)
  }
  const itemku = (iid) => keranjangku().find((k) => k.itemId === Number(iid)) || fail(404, 'Item tidak ada di keranjang.')
  const pesananku = (pid) => {
    login()
    const p = db.pesanan.find((x) => x.pesananId === Number(pid)) || fail(404, 'Pesanan tidak ditemukan.')
    return p.buyerId === me.userId ? p : fail(403, 'Bukan pesananmu.')
  }
  const kabariPenjual = (p, judul) => {
    for (const sid of new Set(p.items.map((i) => i.sellerId))) {
      const list = p.items.filter((i) => i.sellerId === sid)
      const subtotal = list.reduce((n, i) => n + i.subtotal, 0)
      kirim(sid, 'PESANAN', judul, `${user(p.buyerId).nama} memesan ${list.map((i) => i.namaBarang).join(', ')} (${rp(subtotal)}).`, '/toko?tab=penjualan')
    }
  }
  const terbaru = (list) => list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))

  function dataBarang() {
    const t = (k) => String(body.get(k) ?? '').trim()
    const hargaBarang = Number(t('hargaBarang'))
    const diskon = Number(t('hargaDiskon'))
    const stok = t('stok') === '' ? 1 : Number(t('stok'))
    if (!t('namaBarang')) bad('Nama barang wajib diisi.')
    if (t('namaBarang').length > 120) bad('Nama barang maksimal 120 karakter.')
    if (!t('merk')) bad('Merk wajib diisi.')
    if (!['GITAR', 'AKSESORIS'].includes(t('tipeBarang').toUpperCase())) bad('Tipe barang harus GITAR atau AKSESORIS.')
    if (!(hargaBarang > 0)) bad('Harga harus lebih dari 0.')
    if (hargaBarang > 1e9) bad('Harga terlalu besar.')
    if (!(stok >= 0)) bad('Stok tidak boleh negatif.')
    return {
      namaBarang: t('namaBarang'), merk: t('merk'), seri: t('seri'), deskripsi: t('deskripsi'), tipeBarang: t('tipeBarang').toUpperCase(),
      hargaBarang, hargaDiskon: diskon > 0 && diskon < hargaBarang ? diskon : null, stok,
    }
  }

  return {
    // Akun
    'POST /login': async () => {
      const u = db.users.find((x) => x.email.toLowerCase() === String(body.email).toLowerCase())
      const cocok = u && (u.sandi ? u.sandi === (await hash(u.email, body.password)) : body.password === 'asix123')
      return cocok ? sesi(u) : fail(401, 'Email atau password salah.')
    },
    'GET /refresh-token': () => (me ? sesi(me) : fail(403, 'Sesi berakhir.')),
    'POST /Buyer/registrasi': async () => {
      const nama = String(body.nama ?? '').trim()
      const email = String(body.email ?? '').trim()
      if (nama.length < 2) bad('Nama minimal 2 karakter')
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) bad('Email tidak valid')
      if (String(body.password ?? '').length < 6) bad('Password minimal 6 karakter')
      if (db.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) bad('Email sudah terdaftar')
      db.users.push({ userId: id(), nama, email, sandi: await hash(email, body.password), role: 'BUYER', alamat: null, noTelepon: 0, kota: null, img: null })
      return 'Registrasi Berhasil'
    },
    'GET /user/display/:email': (email) => (login().email.toLowerCase() === email.toLowerCase() ? vProfil(me) : fail(403, 'Kamu hanya bisa melihat profilmu sendiri')),
    'PUT /user/update/:id': async (uid) => {
      if (login().userId !== Number(uid)) fail(403, 'Bukan akunmu.')
      const f = body.get('img')
      const img = f?.size ? await bacaFoto(f, 'Foto profil') : null
      Object.assign(me, { nama: body.get('nama'), kota: body.get('kota'), alamat: body.get('alamat'), noTelepon: Number(body.get('noTelepon')), img })
      return 'Update Profile Berhasil'
    },
    'PUT /user/update-role/:id': (uid) => {
      if (login().userId !== Number(uid)) fail(403, 'Bukan akunmu.')
      me.role = 'SELLER'
      return 'Update Seller telah berhasil'
    },

    // Katalog
    'GET /barang': () => db.barang.map(vKatalog),
    'GET /barang/:tipe': (tipe) => db.barang.filter((b) => b.tipeBarang === tipe.toUpperCase()).map(vKatalog),
    'GET /detail-barang/:id': (bid) => vKatalog(barang(bid)),
    'GET /daftar-jual/:id/:status': (uid, st) => db.barang.filter((b) => b.userId === Number(uid) && b.statusId === Number(st)).map(vKatalog),
    'POST /barang/:id/daftar': async (uid) => {
      if (seller().userId !== Number(uid)) fail(403, 'Bukan akunmu.')
      const data = dataBarang()
      const f = body.get('barangImg')
      if (!f?.size) bad('Foto barang wajib diisi.')
      const b = { ...data, barangId: id(), userId: me.userId, barangImg: await bacaFoto(f, 'Foto barang'), statusId: 1, createdAt: now() }
      db.barang.push(b)
      return { status: 201, data: b.barangId }
    },
    'PUT /barang/update/:id/:barang': async (_uid, bid) => {
      const b = barangku(bid)
      const data = dataBarang()
      const f = body.get('barangImg')
      if (f?.size) data.barangImg = await bacaFoto(f, 'Foto barang')
      Object.assign(b, data, { statusId: data.stok > 0 ? 1 : 2 })
      return 'Barang telah di update'
    },
    'DELETE /barang/delete/:id': (bid) => {
      const b = barangku(bid)
      for (const t of ['barang', 'foto', 'wishlist', 'keranjang', 'penawaran']) db[t] = db[t].filter((x) => x.barangId !== b.barangId)
      return true
    },
    'GET /foto-barang/:id': (bid) => db.foto.filter((f) => f.barangId === Number(bid)).map(({ fotoId, img }) => ({ fotoId, img })),
    'POST /foto-barang/:id': async (bid) => {
      const b = barangku(bid)
      const files = body.getAll('foto')
      const ada = db.foto.filter((f) => f.barangId === b.barangId).length
      if (!files.length) bad('Pilih foto yang akan diunggah.')
      if (ada + files.length > 4) bad('Maksimal 4 foto tambahan per barang.')
      for (const f of files) db.foto.push({ fotoId: id(), barangId: b.barangId, img: await bacaFoto(f, 'Foto') })
      return db.foto.filter((f) => f.barangId === b.barangId).map(({ fotoId, img }) => ({ fotoId, img }))
    },
    'DELETE /foto-barang/hapus/:id': (fid) => {
      const f = db.foto.find((x) => x.fotoId === Number(fid)) || fail(404, 'Foto tidak ditemukan.')
      barangku(f.barangId)
      db.foto = db.foto.filter((x) => x !== f)
    },

    // Penawaran
    'GET /penawaran/masuk': () => {
      seller()
      return terbaru(db.penawaran.filter((p) => barang(p.barangId).userId === me.userId)).map(vTawar)
    },
    'GET /penawaran/saya': () => {
      login()
      return terbaru(db.penawaran.filter((p) => p.buyerId === me.userId)).map(vTawar)
    },
    'POST /penawaran/:id': (bid) => {
      buyer()
      const b = barang(bid)
      const jumlah = body.jumlah ?? 1
      const tawar = Number(body.hargaTawar)
      if (b.statusId !== 1) bad('Barang ini sudah tidak tersedia.')
      if (!(jumlah >= 1)) bad('Jumlah minimal 1.')
      if (jumlah > b.stok) bad(`Stok hanya tersisa ${b.stok}.`)
      if (!(tawar > 0)) bad('Masukkan harga tawaran.')
      if (tawar >= harga(b)) bad(`Tawaran harus di bawah harga ${rp(harga(b))}. Masukkan ke keranjang saja untuk membeli dengan harga ini.`)
      if (db.penawaran.some((p) => p.barangId === b.barangId && p.buyerId === me.userId && AKTIF.includes(p.status))) bad('Kamu masih punya tawaran aktif untuk barang ini.')
      const p = { penawaranId: id(), barangId: b.barangId, buyerId: me.userId, status: 'MENUNGGU_PENJUAL', jumlah, hargaAwal: harga(b), hargaTawar: tawar, hargaBalik: null, hargaDeal: null, createdAt: now(), updatedAt: now() }
      db.penawaran.push(p)
      kirim(b.userId, 'TAWARAN_MASUK', `Tawaran baru untuk ${b.namaBarang}`, `${me.nama} menawar ${rp(tawar)} per unit untuk ${jumlah} unit.`, LINK_PENJUAL)
      return vTawar(p)
    },
    'PUT /penawaran/:id/terima': (pid) => {
      const { p, b, isSeller, isBuyer } = tawaran(pid)
      let deal
      if (isSeller && p.status === 'MENUNGGU_PENJUAL') deal = p.hargaTawar
      else if (isBuyer && p.status === 'MENUNGGU_PEMBELI') deal = p.hargaBalik
      else bad('Tawaran ini tidak bisa diterima saat ini.')
      if (b.statusId !== 1 || b.stok < p.jumlah) bad('Stok barang sudah tidak mencukupi.')
      Object.assign(p, { hargaDeal: deal, status: 'DITERIMA', updatedAt: now() })
      db.keranjang.push({ itemId: id(), buyerId: p.buyerId, barangId: b.barangId, jumlah: p.jumlah, hargaDeal: deal, penawaranId: p.penawaranId })
      if (isSeller) kirim(p.buyerId, 'TAWARAN_DITERIMA', 'Tawaranmu diterima', `${b.namaBarang} seharga ${rp(deal)} per unit sudah masuk ke keranjangmu.`, '/keranjang')
      else kirim(b.userId, 'HARGA_BALIK_DITERIMA', 'Harga balikmu diterima', `${me.nama} setuju membeli ${b.namaBarang} seharga ${rp(deal)} per unit.`, LINK_PENJUAL)
      return vTawar(p)
    },
    'PUT /penawaran/:id/tolak': (pid) => {
      const { p, b, isSeller, isBuyer } = tawaran(pid)
      if (isSeller && AKTIF.includes(p.status)) {
        p.status = 'DITOLAK'
        kirim(p.buyerId, 'TAWARAN_DITOLAK', 'Tawaranmu ditolak', `Penjual menolak tawaran ${rp(p.hargaTawar)} untuk ${b.namaBarang}.`, '/tawaran')
      } else if (isBuyer && p.status === 'MENUNGGU_PEMBELI') {
        p.status = 'DITOLAK'
        kirim(b.userId, 'HARGA_BALIK_DITOLAK', 'Harga balikmu ditolak', `${me.nama} menolak harga ${rp(p.hargaBalik)} untuk ${b.namaBarang}.`, LINK_PENJUAL)
      } else if (isBuyer && p.status === 'MENUNGGU_PENJUAL') {
        p.status = 'DIBATALKAN'
        kirim(b.userId, 'TAWARAN_DIBATALKAN', 'Tawaran dibatalkan', `${me.nama} membatalkan tawarannya untuk ${b.namaBarang}.`, LINK_PENJUAL)
      } else bad('Tawaran ini tidak bisa ditolak saat ini.')
      p.updatedAt = now()
      return vTawar(p)
    },
    'PUT /penawaran/:id/balas': (pid) => {
      const { p, b, isSeller } = tawaran(pid)
      const balik = Number(body.hargaBalik)
      if (!isSeller) fail(403, 'Bukan barangmu.')
      if (p.status !== 'MENUNGGU_PENJUAL') bad('Tawaran ini sudah dijawab.')
      if (!(balik > p.hargaTawar)) bad(`Harga balik harus di atas tawaran pembeli (${rp(p.hargaTawar)}).`)
      if (balik >= harga(b)) bad(`Harga balik harus di bawah harga barang (${rp(harga(b))}).`)
      Object.assign(p, { hargaBalik: balik, status: 'MENUNGGU_PEMBELI', updatedAt: now() })
      kirim(p.buyerId, 'HARGA_BALIK', 'Penjual mengajukan harga baru', `Untuk ${b.namaBarang}, penjual menawarkan ${rp(balik)} per unit. Terima atau tolak?`, '/tawaran')
      return vTawar(p)
    },

    // Keranjang
    'GET /keranjang': () => keranjangku().map(vItem),
    'POST /keranjang': () => {
      buyer()
      const b = barang(body.barangId)
      const tambah = body.jumlah ?? 1
      if (b.statusId !== 1) bad('Barang ini sudah tidak tersedia.')
      if (!(tambah >= 1)) bad('Jumlah minimal 1.')
      let k = keranjangku().find((x) => x.barangId === b.barangId && x.penawaranId == null)
      const total = (k?.jumlah || 0) + tambah
      if (total > b.stok) bad(`Stok hanya tersisa ${b.stok}${k ? `, dan ${k.jumlah} sudah ada di keranjangmu.` : '.'}`)
      if (!k) {
        k = { itemId: id(), buyerId: me.userId, barangId: b.barangId, hargaDeal: null, penawaranId: null }
        db.keranjang.push(k)
      }
      k.jumlah = total
      return vItem(k)
    },
    'PUT /keranjang/:id': (iid) => {
      const k = itemku(iid)
      const { stok } = barang(k.barangId)
      if (k.penawaranId != null) bad('Jumlah barang hasil tawar tidak bisa diubah.')
      if (!(body.jumlah >= 1)) bad('Jumlah minimal 1.')
      if (body.jumlah > stok) bad(`Stok hanya tersisa ${stok}.`)
      k.jumlah = body.jumlah
      return vItem(k)
    },
    'DELETE /keranjang/:id': (iid) => {
      const k = itemku(iid)
      const p = db.penawaran.find((x) => x.penawaranId === k.penawaranId)
      if (p?.status === 'DITERIMA') Object.assign(p, { status: 'DIBATALKAN', updatedAt: now() })
      db.keranjang = db.keranjang.filter((x) => x !== k)
    },

    // Pesanan
    'POST /pesanan': () => {
      buyer()
      const metode = String(body.metodeBayar ?? '').toUpperCase()
      const bank = body.bank ? String(body.bank).toUpperCase() : null
      const lewatBank = metode === 'VIRTUAL_ACCOUNT' || metode === 'TRANSFER_BANK'
      const alamat = String(body.alamat ?? '').trim()
      if (!body.itemIds?.length) bad('Pilih minimal satu barang.')
      if (!METODE.includes(metode)) bad('Pilih metode pembayaran.')
      if (lewatBank && !BANK.includes(bank)) bad('Pilih bank tujuan.')
      if (metode === 'KARTU' && !/^\d{4}$/.test(body.kartuAkhir || '')) bad('Data kartu tidak lengkap.')
      if (alamat.length < 5) bad('Isi alamat pengiriman.')
      const list = [...new Set(body.itemIds)].map(itemku)
      const butuh = {}
      for (const k of list) {
        const b = barang(k.barangId)
        butuh[b.barangId] = (butuh[b.barangId] || 0) + k.jumlah
        if (b.statusId !== 1 || b.stok < butuh[b.barangId]) bad(`${b.namaBarang} stoknya tidak mencukupi. Ubah jumlahnya dulu.`)
      }
      const items = list.map((k) => {
        const b = barang(k.barangId)
        const hargaSatuan = k.hargaDeal ?? harga(b)
        const t = db.penawaran.find((x) => x.penawaranId === k.penawaranId)
        if (t) Object.assign(t, { status: 'SELESAI', updatedAt: now() })
        b.stok -= k.jumlah
        if (b.stok <= 0) b.statusId = 2
        return {
          pesananItemId: id(), barangId: b.barangId, sellerId: b.userId, namaSeller: user(b.userId).nama, namaBarang: b.namaBarang, img: b.barangImg,
          hargaSatuan, jumlah: k.jumlah, subtotal: hargaSatuan * k.jumlah, dariTawaran: k.penawaranId != null,
        }
      })
      const pesananId = id()
      const p = {
        pesananId, buyerId: me.userId, metodeBayar: metode, bank: lewatBank ? bank : null, alamat, catatan: body.catatan?.trim() || null, items,
        status: metode === 'KARTU' ? 'DIBAYAR' : metode === 'TUNAI' ? 'BAYAR_DI_TEMPAT' : 'MENUNGGU_PEMBAYARAN',
        // Sengaja bukan nomor sungguhan, supaya tidak ada yang bisa mentransfer uang ke sini.
        kodeBayar: lewatBank ? `DEMO-${pesananId}` : null,
        kartuAkhir: metode === 'KARTU' ? body.kartuAkhir : null,
        total: items.reduce((n, i) => n + i.subtotal, 0),
        createdAt: now(),
        batasBayar: lewatBank ? new Date(Date.now() + 864e5).toISOString() : null,
        dibayarAt: metode === 'KARTU' ? now() : null,
      }
      db.pesanan.unshift(p)
      db.keranjang = db.keranjang.filter((k) => !list.includes(k))
      for (const t of db.penawaran.filter((x) => AKTIF.includes(x.status) && barang(x.barangId).stok <= 0)) {
        Object.assign(t, { status: 'DITOLAK', updatedAt: now() })
        kirim(t.buyerId, 'STOK_HABIS', 'Stok habis', `${barang(t.barangId).namaBarang} sudah habis terjual, jadi tawaranmu ditutup.`, '/tawaran')
      }
      kabariPenjual(p, metode === 'KARTU' ? 'Pesanan baru sudah dibayar' : 'Pesanan baru masuk')
      return vPesanan(p, true)
    },
    'GET /pesanan': () => {
      login()
      return db.pesanan.filter((p) => p.buyerId === me.userId).map((p) => vPesanan(p, false))
    },
    'GET /pesanan/:id': (pid) => {
      login()
      const p = db.pesanan.find((x) => x.pesananId === Number(pid)) || fail(404, 'Pesanan tidak ditemukan.')
      return p.buyerId === me.userId || p.items.some((i) => i.sellerId === me.userId) ? vPesanan(p, true) : fail(403, 'Bukan pesananmu.')
    },
    'PUT /pesanan/:id/bayar': (pid) => {
      const p = pesananku(pid)
      if (p.status !== 'MENUNGGU_PEMBAYARAN') bad('Pesanan ini tidak menunggu pembayaran.')
      Object.assign(p, { status: 'DIBAYAR', dibayarAt: now() })
      kabariPenjual(p, 'Pembayaran pesanan diterima')
      return vPesanan(p, true)
    },
    'PUT /pesanan/:id/batal': (pid) => {
      const p = pesananku(pid)
      if (!['MENUNGGU_PEMBAYARAN', 'BAYAR_DI_TEMPAT'].includes(p.status)) bad('Pesanan yang sudah dibayar tidak bisa dibatalkan.')
      p.status = 'DIBATALKAN'
      for (const i of p.items) {
        const b = db.barang.find((x) => x.barangId === i.barangId)
        if (b) Object.assign(b, { stok: b.stok + i.jumlah, statusId: 1 })
      }
      kabariPenjual(p, 'Pesanan dibatalkan pembeli')
      return vPesanan(p, true)
    },
    'GET /penjualan': () => {
      seller()
      return db.pesanan.flatMap((p) =>
        p.items
          .filter((i) => i.sellerId === me.userId)
          .map((i) => ({ ...i, pesananId: p.pesananId, kode: kode(p.pesananId), status: p.status, metodeBayar: p.metodeBayar, createdAt: p.createdAt, alamat: p.alamat, buyer: vUser(user(p.buyerId)) })),
      )
    },

    // Wishlist
    'GET /wishlist': () => {
      login()
      return db.wishlist.filter((w) => w.userId === me.userId).map((w) => ({ ...vBarang(barang(w.barangId)), wishlistId: w.wishlistId }))
    },
    'GET /wishlist/ids': () => {
      login()
      return db.wishlist.filter((w) => w.userId === me.userId).map((w) => w.barangId)
    },
    'POST /wishlist/:id': (bid) => {
      login()
      const { barangId } = barang(bid)
      if (!db.wishlist.some((w) => w.userId === me.userId && w.barangId === barangId)) db.wishlist.unshift({ wishlistId: id(), userId: me.userId, barangId })
    },
    'DELETE /wishlist/:id': (bid) => {
      login()
      db.wishlist = db.wishlist.filter((w) => !(w.userId === me.userId && w.barangId === Number(bid)))
    },

    // Notifikasi
    'GET /pemberitahuan': () => {
      login()
      return db.notif.filter((n) => n.userId === me.userId).slice(0, 50)
    },
    'GET /ringkasan': () => {
      const k = keranjangku().map(vItem)
      return {
        notifikasiBaru: db.notif.filter((n) => n.userId === me.userId && !n.dibaca).length,
        keranjang: k.reduce((n, i) => n + i.jumlah, 0),
        keranjangTotal: k.reduce((n, i) => n + i.jumlah * i.hargaSatuan, 0),
        tawaranMasuk: db.penawaran.filter((p) => p.status === 'MENUNGGU_PENJUAL' && barang(p.barangId).userId === me.userId).length,
      }
    },
    'PUT /pemberitahuan/baca-semua': () => {
      login()
      db.notif.forEach((n) => n.userId === me.userId && (n.dibaca = true))
    },
    'PUT /pemberitahuan/:id/baca': (nid) => {
      login()
      const n = db.notif.find((x) => x.id === Number(nid) && x.userId === me.userId) || fail(404, 'Notifikasi tidak ditemukan.')
      n.dibaca = true
    },
  }
}

/** Cocokkan "PUT /pesanan/5/bayar" dengan pola rute. Rute tanpa parameter didahulukan. */
function cari(rute, method, path) {
  if (rute[`${method} ${path}`]) return [rute[`${method} ${path}`], []]
  const bagian = path.split('/')
  for (const [pola, fn] of Object.entries(rute)) {
    const [m, p] = pola.split(' ')
    const pb = p.split('/')
    if (m !== method || pb.length !== bagian.length) continue
    if (pb.every((x, i) => x.startsWith(':') || x === bagian[i])) return [fn, bagian.filter((_, i) => pb[i].startsWith(':')).map(decodeURIComponent)]
  }
  return fail(404, 'Fitur ini tidak tersedia di mode demo.')
}

const balas = (status, data) => new Response(data === undefined ? null : JSON.stringify(data), { status: data === undefined ? 204 : status })

/** Pengganti fetch(): menerima path tanpa awalan /api dan mengembalikan Response. */
export async function demoFetch(path, init = {}) {
  try {
    const db = load()
    const method = init.method || 'GET'
    const body = typeof init.body === 'string' ? JSON.parse(init.body) : init.body
    const [fn, args] = cari(aksi(db, userDariToken(db, init), body), method, path)
    const hasil = await fn(...args)
    if (method !== 'GET') save(db)
    return hasil?.status === 201 ? balas(201, hasil.data) : balas(200, hasil)
  } catch (e) {
    if (!(e instanceof DemoError)) console.error(e)
    return balas(e.status || 500, { message: e instanceof DemoError ? e.message : 'Terjadi kesalahan di mode demo.' })
  }
}
