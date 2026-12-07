const rupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })

export const formatRupiah = (n) => rupiah.format(Math.round(Number(n) || 0))

export function formatTanggal(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

// Backend mengirim gambar sebagai byte[] → base64 string. Tebak tipe dari beberapa byte pertama.
export function imageSrc(b64) {
  if (!b64 || typeof b64 !== 'string') return null
  if (b64.startsWith('/demo/')) return b64 // foto contoh mode demo
  let mime = 'image/jpeg'
  if (b64.startsWith('PHN2') || b64.startsWith('PD94')) mime = 'image/svg+xml'
  else if (b64.startsWith('iVBOR')) mime = 'image/png'
  else if (b64.startsWith('R0lG')) mime = 'image/gif'
  else if (b64.startsWith('UklG')) mime = 'image/webp'
  return `data:${mime};base64,${b64}`
}

// Ubah base64 kembali menjadi File, dipakai saat edit tanpa mengganti foto
// (backend mewajibkan field file di setiap update).
export function base64ToFile(b64, name = 'gambar') {
  const src = imageSrc(b64)
  if (!src) return new File([], name)
  const mime = src.slice(5, src.indexOf(';'))
  const bin = atob(b64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new File([bytes], name, { type: mime })
}

// Jenis gitar ditebak dari nama/seri/deskripsi (backend hanya punya GITAR/AKSESORIS).
export function jenisBarang(b) {
  const teks = `${b.namaBarang} ${b.seri || ''} ${b.deskripsi || ''}`.toLowerCase()
  if (String(b.tipeBarang).toUpperCase() === 'AKSESORIS') {
    if (teks.includes('capo')) return 'capo'
    if (teks.includes('pick')) return 'pick'
    return 'aksesoris'
  }
  if (/klasik|nilon|nylon|cordoba|c40/.test(teks)) return 'klasik'
  if (/akustik/.test(teks)) return 'akustik' // termasuk akustik-elektrik
  if (/elektrik|electric|strat|les paul|ibanez|humbucker|pickup single/.test(teks)) return 'elektrik'
  return 'akustik'
}

export const JENIS = {
  akustik: 'Gitar akustik',
  klasik: 'Gitar klasik',
  elektrik: 'Gitar elektrik',
  pick: 'Pick',
  capo: 'Capo',
  aksesoris: 'Aksesoris lain',
}

export const tipeLabel = (t) => (String(t).toUpperCase() === 'AKSESORIS' ? 'Aksesoris' : 'Gitar')

export const statusLabel = (s) =>
  ({ TERSEDIA: 'Tersedia', DITAWAR: 'Sedang ditawar', TERJUAL: 'Terjual' })[String(s).toUpperCase()] || s

// Status penawaran → [label untuk pembeli, label untuk penjual, kelas badge]
export const STATUS_TAWAR = {
  MENUNGGU_PENJUAL: ['Menunggu penjual', 'Perlu dijawab', 'warn'],
  MENUNGGU_PEMBELI: ['Penjual memberi harga baru', 'Menunggu pembeli', 'warn'],
  DITERIMA: ['Diterima, ada di keranjang', 'Diterima', 'ok'],
  DITOLAK: ['Ditolak', 'Ditolak', 'dim'],
  DIBATALKAN: ['Dibatalkan', 'Dibatalkan', 'dim'],
  SELESAI: ['Sudah dibeli', 'Terjual', 'ok'],
}

export const STATUS_PESANAN = {
  MENUNGGU_PEMBAYARAN: ['Menunggu pembayaran', 'warn'],
  DIBAYAR: ['Menunggu konfirmasi penjual', 'ok'],
  BAYAR_DI_TEMPAT: ['Bayar di tempat', 'warn'],
  DIKONFIRMASI: ['Dikonfirmasi penjual', 'ok'],
  DISIAPKAN: ['Barang disiapkan', 'ok'],
  DIKIRIM: ['Dalam pengiriman', 'ok'],
  SELESAI: ['Selesai', 'ok'],
  DIBATALKAN: ['Dibatalkan', 'dim'],
}

/**
 * Perjalanan pesanan, dipakai untuk menggambar garis waktu.
 * `kunci` menunjuk ke kolom tanggal yang dikirim backend.
 */
export const LANGKAH_PESANAN = [
  { status: 'DIBAYAR', kunci: 'dibayarAt', judul: 'Pembayaran diterima', ikon: 'check' },
  { status: 'DIKONFIRMASI', kunci: 'dikonfirmasiAt', judul: 'Dikonfirmasi penjual', ikon: 'check' },
  { status: 'DISIAPKAN', kunci: 'disiapkanAt', judul: 'Barang disiapkan', ikon: 'box' },
  { status: 'DIKIRIM', kunci: 'dikirimAt', judul: 'Dikirim', ikon: 'truck' },
  { status: 'SELESAI', kunci: 'selesaiAt', judul: 'Diterima pembeli', ikon: 'check' },
]

const URUTAN = ['MENUNGGU_PEMBAYARAN', 'BAYAR_DI_TEMPAT', 'DIBAYAR', 'DIKONFIRMASI', 'DISIAPKAN', 'DIKIRIM', 'SELESAI']

/** Posisi sebuah status di perjalanan pesanan; -1 untuk pesanan batal. */
export const tahapPesanan = (status) => {
  if (status === 'DIBATALKAN') return -1
  // COD belum dibayar, tapi sudah boleh diproses penjual — sejajar dengan DIBAYAR.
  const i = URUTAN.indexOf(status === 'BAYAR_DI_TEMPAT' ? 'DIBAYAR' : status)
  return i < 0 ? 0 : i
}

export const KURIR = ['JNE', 'J&T', 'SICEPAT', 'POS', 'ANTERAJA', 'GOSEND', 'DIANTAR SENDIRI']

/** Teks bintang untuk pembaca layar dan ringkasan singkat. */
export const formatBintang = (nilai, jumlah) =>
  !jumlah ? 'Belum ada ulasan' : `${Number(nilai).toFixed(1)} dari 5 · ${jumlah} ulasan`

export const METODE_BAYAR = {
  TUNAI: 'Tunai (bayar di tempat)',
  KARTU: 'Kartu kredit/debit',
  VIRTUAL_ACCOUNT: 'Virtual account',
  TRANSFER_BANK: 'Transfer bank',
}

export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('') || '?'
