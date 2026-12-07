import { beforeEach, describe, expect, it, vi } from 'vitest'
import { demoFetch } from './demo'

const isi = new Map()
vi.stubGlobal('localStorage', { getItem: (k) => isi.get(k) ?? null, setItem: (k, v) => isi.set(k, v) })

let tok
const call = async (method, path, json) => {
  const res = await demoFetch(path, { method, headers: tok ? { Authorization: `Bearer ${tok}` } : {}, body: json && JSON.stringify(json) })
  const t = await res.text()
  return { status: res.status, data: t ? JSON.parse(t) : null }
}
const masuk = async (email, password = 'asix123') => {
  const r = await call('POST', '/login', { email, password })
  tok = r.data?.access_token
  return r
}

beforeEach(() => {
  isi.clear()
  tok = null
})

describe('mode demo', () => {
  it('menampilkan 14 barang tanpa login dan tanpa nomor telepon penjual', async () => {
    const { data } = await call('GET', '/barang')
    expect(data).toHaveLength(14)
    expect(data.every((b) => b.noTelepon === null && b.barangImg.startsWith('/demo/'))).toBe(true)
  })

  it('menolak password salah dan aksi tanpa login', async () => {
    expect((await call('GET', '/keranjang')).status).toBe(401)
    expect((await masuk('pembeli@asix.test', 'salah')).status).toBe(401)
  })

  it('mendaftarkan akun baru tanpa menyimpan password asli', async () => {
    await call('POST', '/Buyer/registrasi', { nama: 'Tamu', email: 'tamu@contoh.test', password: 'rahasia-tamu' })
    expect(isi.get('asix.demo.v1')).not.toContain('rahasia-tamu')
    expect((await masuk('tamu@contoh.test', 'rahasia-tamu')).status).toBe(200)
    expect((await call('GET', '/user/display/tamu%40contoh.test')).data.roles).toEqual([{ roleName: 'BUYER' }])
  })

  it('tawar, harga balik, deal, checkout, lalu batal mengembalikan stok', async () => {
    await masuk('pembeli@asix.test')
    const t = (await call('POST', '/penawaran/4', { jumlah: 1, hargaTawar: 7000000 })).data
    await masuk('rina@asix.test')
    expect((await call('GET', '/ringkasan')).data.tawaranMasuk).toBe(1)
    expect((await call('PUT', `/penawaran/${t.penawaranId}/balas`, { hargaBalik: 7500000 })).data.status).toBe('MENUNGGU_PEMBELI')
    await masuk('pembeli@asix.test')
    await call('PUT', `/penawaran/${t.penawaranId}/terima`)
    const [item] = (await call('GET', '/keranjang')).data
    expect(item.hargaSatuan).toBe(7500000)
    const p = (await call('POST', '/pesanan', { itemIds: [item.itemId], metodeBayar: 'VIRTUAL_ACCOUNT', bank: 'BCA', alamat: 'Jl. Contoh 1' })).data
    expect(p.total).toBe(7500000)
    expect(p.kodeBayar).toMatch(/^DEMO-/)
    expect((await call('GET', '/detail-barang/4')).data.statusBarang).toBe('TERJUAL')
    await call('PUT', `/pesanan/${p.pesananId}/batal`)
    expect((await call('GET', '/detail-barang/4')).data).toMatchObject({ stok: 1, statusBarang: 'TERSEDIA' })
  })

  it('keranjang menghormati stok', async () => {
    await masuk('pembeli@asix.test')
    expect((await call('POST', '/keranjang', { barangId: 1, jumlah: 2 })).status).toBe(200)
    expect((await call('POST', '/keranjang', { barangId: 1, jumlah: 1 })).status).toBe(400)
  })

  it('menyimpan dan menghapus wishlist', async () => {
    await masuk('pembeli@asix.test')
    expect((await call('POST', '/wishlist/5')).status).toBe(204)
    expect((await call('GET', '/wishlist/ids')).data).toEqual([5])
    await call('DELETE', '/wishlist/5')
    expect((await call('GET', '/wishlist')).data).toEqual([])
  })
})
