import { describe, expect, it } from 'vitest'
import { base64ToFile, formatRupiah, imageSrc, initials, jenisBarang, statusLabel } from './format'
import { hargaEfektif, persenDiskon } from '../components/ui'

// Intl memakai spasi tak-putus (U+00A0) antara "Rp" dan angka.
const NBSP = new RegExp(String.fromCharCode(0xa0), 'g')

describe('formatRupiah', () => {
  it('memformat angka ke Rupiah tanpa desimal', () => {
    expect(formatRupiah(1650000).replace(NBSP, ' ')).toBe('Rp 1.650.000')
    expect(formatRupiah(0).replace(NBSP, ' ')).toBe('Rp 0')
  })
  it('membulatkan dan menangani nilai tidak valid', () => {
    expect(formatRupiah(9999.6).replace(NBSP, ' ')).toBe('Rp 10.000')
    expect(formatRupiah(undefined).replace(NBSP, ' ')).toBe('Rp 0')
  })
})

describe('imageSrc', () => {
  it('menebak tipe gambar dari awal base64', () => {
    expect(imageSrc('/9j/4AAQ')).toMatch(/^data:image\/jpeg;base64,/)
    expect(imageSrc('iVBORw0K')).toMatch(/^data:image\/png;base64,/)
    expect(imageSrc('PHN2ZyB4')).toMatch(/^data:image\/svg\+xml;base64,/)
    expect(imageSrc('R0lGODlh')).toMatch(/^data:image\/gif;base64,/)
  })
  it('mengembalikan null untuk data kosong', () => {
    expect(imageSrc(null)).toBeNull()
    expect(imageSrc('')).toBeNull()
  })
})

describe('base64ToFile', () => {
  it('mengubah base64 kembali menjadi File dengan isi dan tipe yang benar', async () => {
    const png = btoa(String.fromCharCode(0x89, 0x50, 0x4e, 0x47, 1, 2, 3))
    const f = base64ToFile(png, 'foto')
    expect(f.type).toBe('image/png')
    expect(new Uint8Array(await f.arrayBuffer())).toEqual(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]))
  })
  it('menghasilkan file kosong bila tidak ada gambar', () => {
    expect(base64ToFile(null).size).toBe(0)
  })
})

describe('jenisBarang', () => {
  const g = (namaBarang, deskripsi = '', tipeBarang = 'GITAR') => jenisBarang({ namaBarang, deskripsi, tipeBarang })
  it('mengenali gitar klasik, elektrik, dan akustik', () => {
    expect(g('Cordoba C9 Cedar')).toBe('klasik')
    expect(g('Yamaha C40 Klasik')).toBe('klasik')
    expect(g('Squier Stratocaster')).toBe('elektrik')
    expect(g('Epiphone Les Paul Special')).toBe('elektrik')
    expect(g('Yamaha F310 Natural')).toBe('akustik')
  })
  it('akustik-elektrik tetap dianggap akustik', () => {
    expect(g('Fender CD-60SCE', 'Akustik-elektrik dreadnought')).toBe('akustik')
  })
  it('mengenali aksesoris', () => {
    expect(g('Capo Kyser', '', 'AKSESORIS')).toBe('capo')
    expect(g('Pick Fender 351', '', 'AKSESORIS')).toBe('pick')
    expect(g('Tali gitar', '', 'AKSESORIS')).toBe('aksesoris')
  })
})

describe('harga dan diskon', () => {
  it('memakai harga diskon hanya bila lebih kecil dari harga normal', () => {
    expect(hargaEfektif({ hargaBarang: 250000, hargaDiskon: 199000 })).toBe(199000)
    expect(hargaEfektif({ hargaBarang: 250000, hargaDiskon: 300000 })).toBe(250000)
    expect(hargaEfektif({ hargaBarang: 250000, hargaDiskon: null })).toBe(250000)
    expect(hargaEfektif({ hargaBarang: 250000, hargaDiskon: 0 })).toBe(250000)
  })
  it('menghitung persen diskon yang dibulatkan', () => {
    expect(persenDiskon({ hargaBarang: 250000, hargaDiskon: 199000 })).toBe(20)
    expect(persenDiskon({ hargaBarang: 250000 })).toBe(0)
  })
})

describe('label', () => {
  it('status dan inisial', () => {
    expect(statusLabel('ditawar')).toBe('Sedang ditawar')
    expect(initials('Andi Pratama Putra')).toBe('AP')
    expect(initials('')).toBe('?')
  })
})
