import { describe, expect, it } from 'vitest'
import { luhn, masaBerlakuValid } from './payment'

describe('luhn', () => {
  it('menerima nomor kartu uji yang valid', () => {
    expect(luhn('4111 1111 1111 1111')).toBe(true)
    expect(luhn('5555555555554444')).toBe(true)
  })
  it('menolak nomor dengan digit cek salah, terlalu pendek, atau kosong', () => {
    expect(luhn('4111 1111 1111 1112')).toBe(false)
    expect(luhn('4111')).toBe(false)
    expect(luhn('')).toBe(false)
    expect(luhn('abcd efgh ijkl mnop')).toBe(false)
  })
})

describe('masaBerlakuValid', () => {
  const now = new Date(2026, 11, 6) // Desember 2026
  it('menerima bulan ini dan masa depan', () => {
    expect(masaBerlakuValid('12/26', now)).toBe(true)
    expect(masaBerlakuValid('01/30', now)).toBe(true)
  })
  it('menolak yang sudah lewat atau formatnya salah', () => {
    expect(masaBerlakuValid('11/26', now)).toBe(false)
    expect(masaBerlakuValid('13/27', now)).toBe(false)
    expect(masaBerlakuValid('00/27', now)).toBe(false)
    expect(masaBerlakuValid('1227', now)).toBe(false)
  })
})
