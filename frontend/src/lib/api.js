// Klien API untuk backend Asix Store.
// Token JWT disimpan di localStorage. Access token dari /login hanya berlaku 10 menit,
// jadi saat backend membalas 403 karena token kedaluwarsa, kita coba /refresh-token sekali.

const BASE = import.meta.env.VITE_API_BASE || '/api'
const KEY = 'asix.tokens'

// Mode demo: tanpa backend, data contoh disimpan di browser (lihat demo.js dan .env.production).
export const DEMO = import.meta.env.VITE_DEMO === 'true'

const http = async (path, init) => {
  if (!DEMO) return fetch(`${BASE}${path}`, init)
  const { demoFetch } = await import('./demo')
  return demoFetch(path, init)
}

export function getTokens() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || null
  } catch {
    return null
  }
}

export function setTokens(tokens) {
  try {
    if (tokens) localStorage.setItem(KEY, JSON.stringify(tokens))
    else localStorage.removeItem(KEY)
  } catch {
    /* penyimpanan diblokir, abaikan */
  }
}

export function decodeToken(token) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(decodeURIComponent(escape(atob(payload))))
  } catch {
    return null
  }
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

async function parse(res) {
  const text = await res.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

// Server di hosting gratis tidur saat sepi; selama dinyalakan, Vercel bisa membalas error.
const PESAN_TIDUR = 'Server sedang dinyalakan. Tunggu sebentar lalu muat ulang halaman.'
const serverTidur = (res, data) =>
  [502, 503, 504].includes(res.status) || (res.status === 500 && typeof data === 'string' && data.includes('FUNCTION_INVOCATION'))

let refreshing = null

export async function refreshAccessToken() {
  const tokens = getTokens()
  if (!tokens?.refresh_token) throw new ApiError('Sesi kamu sudah berakhir. Masuk lagi.', 401)
  if (!refreshing) {
    refreshing = http('/refresh-token', {
      headers: { Authorization: `Bearer ${tokens.refresh_token}` },
    })
      .then(async (res) => {
        const data = await parse(res)
        if (serverTidur(res, data)) throw new ApiError(PESAN_TIDUR, res.status) // jangan logout hanya karena server tidur
        if (!res.ok || !data?.access_token) {
          setTokens(null)
          throw new ApiError('Sesi kamu sudah berakhir. Masuk lagi.', 401)
        }
        const next = { access_token: data.access_token, refresh_token: data.refresh_token }
        setTokens(next)
        return next
      })
      .finally(() => {
        refreshing = null
      })
  }
  return refreshing
}

/**
 * request('/barang') untuk endpoint publik.
 * request('/barang/tawar/1', { method: 'PUT', auth: true, form: { hargaTawar: 1000 } })
 * `form` dikirim sebagai x-www-form-urlencoded, `multipart` sebagai FormData,
 * `json` sebagai JSON. Backend memakai @ModelAttribute, jadi kebanyakan pakai form.
 */
export async function request(path, { method = 'GET', auth = false, form, multipart, json, retry = true, ulang = 2 } = {}) {
  const headers = {}
  let body
  if (json !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(json)
  } else if (form) {
    body = new URLSearchParams(Object.entries(form).map(([k, v]) => [k, v ?? '']))
  } else if (multipart) {
    body = multipart
  }
  if (auth) {
    const tokens = getTokens()
    if (!tokens?.access_token) throw new ApiError('Masuk dulu untuk melanjutkan.', 401)
    headers.Authorization = `Bearer ${tokens.access_token}`
  }

  let res
  try {
    res = await http(path, { method, headers, body })
  } catch {
    throw new ApiError('Tidak bisa terhubung ke server. Pastikan backend sudah berjalan.', 0)
  }
  const data = await parse(res)

  const expired = res.status === 403 && typeof data === 'object' && /expired/i.test(data?.error_message || '')
  if (auth && expired && retry) {
    await refreshAccessToken()
    return request(path, { method, auth, form, multipart, json, retry: false })
  }
  if (serverTidur(res, data)) {
    // Hanya GET yang diulang otomatis, supaya pesanan atau tawaran tidak terkirim dua kali.
    if (method === 'GET' && ulang > 0) {
      await new Promise((r) => setTimeout(r, 1000))
      return request(path, { auth, retry, ulang: ulang - 1 })
    }
    throw new ApiError(PESAN_TIDUR, res.status)
  }
  if (!res.ok) {
    const msg =
      (typeof data === 'string' && data) ||
      data?.error_message ||
      data?.message ||
      (res.status === 403 ? 'Kamu tidak punya akses untuk aksi ini.' : `Terjadi kesalahan (${res.status}).`)
    throw new ApiError(msg, res.status)
  }
  return { data, status: res.status }
}

// ---------- Endpoint ----------

export const api = {
  login: (email, password) => request('/login', { method: 'POST', json: { email, password } }),
  register: (payload) => request('/Buyer/registrasi', { method: 'POST', json: payload }),
  userByEmail: (email) => request(`/user/display/${encodeURIComponent(email)}`, { auth: true }),
  updateProfile: (userId, fd) => request(`/user/update/${userId}`, { method: 'PUT', auth: true, multipart: fd }),
  becomeSeller: (userId) => request(`/user/update-role/${userId}`, { method: 'PUT', auth: true }),

  allBarang: () => request('/barang'),
  barangByTipe: (tipe) => request(`/barang/${encodeURIComponent(tipe)}`),
  detailBarang: (id) => request(`/detail-barang/${id}`),

  submitBarang: (userId, fd) => request(`/barang/${userId}/daftar`, { method: 'POST', auth: true, multipart: fd }),
  updateBarang: (userId, barangId, fd) =>
    request(`/barang/update/${userId}/${barangId}`, { method: 'PUT', auth: true, multipart: fd }),
  deleteBarang: (barangId) => request(`/barang/delete/${barangId}`, { method: 'DELETE', auth: true }),
  daftarJual: (userId, statusId) => request(`/daftar-jual/${userId}/${statusId}`, { auth: true }),

  tawar: (barangId, hargaTawar) =>
    request(`/barang/tawar/${barangId}`, { method: 'PUT', auth: true, form: { hargaTawar } }),
  notifSeller: (userId, status) => request(`/user/notifikasi-seller/${userId}/${status}`, { auth: true }),
  terima: (sellerId, barangId) => request(`/transaksi/${sellerId}/${barangId}`, { auth: true }),
  tolak: (sellerId, barangId) => request(`/transaksi/tolak/${sellerId}/${barangId}`, { method: 'DELETE', auth: true }),
  daftarBeli: (userId, status) => request(`/daftar-beli/${userId}/${status}`, { auth: true }),

  // ----- Fitur baru -----
  ringkasan: () => request('/ringkasan', { auth: true }),

  buatTawaran: (barangId, jumlah, hargaTawar) =>
    request(`/penawaran/${barangId}`, { method: 'POST', auth: true, json: { jumlah, hargaTawar } }),
  tawaranMasuk: () => request('/penawaran/masuk', { auth: true }),
  tawaranSaya: () => request('/penawaran/saya', { auth: true }),
  terimaTawaran: (id) => request(`/penawaran/${id}/terima`, { method: 'PUT', auth: true }),
  tolakTawaran: (id) => request(`/penawaran/${id}/tolak`, { method: 'PUT', auth: true }),
  balasTawaran: (id, hargaBalik) => request(`/penawaran/${id}/balas`, { method: 'PUT', auth: true, json: { hargaBalik } }),

  keranjang: () => request('/keranjang', { auth: true }),
  tambahKeranjang: (barangId, jumlah) => request('/keranjang', { method: 'POST', auth: true, json: { barangId, jumlah } }),
  ubahKeranjang: (itemId, jumlah) => request(`/keranjang/${itemId}`, { method: 'PUT', auth: true, json: { jumlah } }),
  hapusKeranjang: (itemId) => request(`/keranjang/${itemId}`, { method: 'DELETE', auth: true }),

  checkout: (payload) => request('/pesanan', { method: 'POST', auth: true, json: payload }),
  pesananSaya: () => request('/pesanan', { auth: true }),
  pesanan: (id) => request(`/pesanan/${id}`, { auth: true }),
  bayarPesanan: (id) => request(`/pesanan/${id}/bayar`, { method: 'PUT', auth: true }),
  batalPesanan: (id, alasan) =>
    request(`/pesanan/${id}/batal`, { method: 'PUT', auth: true, json: { alasan: alasan || null } }),
  // Langkah penjual
  konfirmasiPesanan: (id) => request(`/pesanan/${id}/konfirmasi`, { method: 'PUT', auth: true }),
  siapkanPesanan: (id) => request(`/pesanan/${id}/siap`, { method: 'PUT', auth: true }),
  kirimPesanan: (id, kurir, resi) =>
    request(`/pesanan/${id}/kirim`, { method: 'PUT', auth: true, json: { kurir, resi } }),
  // Pembeli menutup pesanan
  terimaPesanan: (id) => request(`/pesanan/${id}/terima`, { method: 'PUT', auth: true }),
  penjualan: () => request('/penjualan', { auth: true }),

  ulasanBarang: (barangId) => request(`/ulasan/barang/${barangId}`),
  tulisUlasan: (pesananItemId, bintang, komentar) =>
    request(`/ulasan/${pesananItemId}`, { method: 'POST', auth: true, json: { bintang, komentar } }),

  wishlist: () => request('/wishlist', { auth: true }),
  wishlistIds: () => request('/wishlist/ids', { auth: true }),
  tambahWishlist: (barangId) => request(`/wishlist/${barangId}`, { method: 'POST', auth: true }),
  hapusWishlist: (barangId) => request(`/wishlist/${barangId}`, { method: 'DELETE', auth: true }),

  notifikasi: () => request('/pemberitahuan', { auth: true }),
  bacaNotifikasi: (id) => request(`/pemberitahuan/${id}/baca`, { method: 'PUT', auth: true }),
  bacaSemuaNotifikasi: () => request('/pemberitahuan/baca-semua', { method: 'PUT', auth: true }),

  fotoBarang: (barangId) => request(`/foto-barang/${barangId}`),
  unggahFoto: (barangId, files) => {
    const fd = new FormData()
    files.forEach((f) => fd.append('foto', f))
    return request(`/foto-barang/${barangId}`, { method: 'POST', auth: true, multipart: fd })
  },
  hapusFoto: (fotoId) => request(`/foto-barang/hapus/${fotoId}`, { method: 'DELETE', auth: true }),
}

export const STATUS = { TERSEDIA: 1, TERJUAL: 2, DITAWAR: 3 }
