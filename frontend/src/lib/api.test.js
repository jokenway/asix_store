// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, decodeToken, getTokens, request, setTokens } from './api'

const jsonRes = (status, body) =>
  Promise.resolve(new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }))

beforeEach(() => {
  localStorage.clear()
  vi.stubGlobal('fetch', vi.fn())
})
afterEach(() => vi.unstubAllGlobals())

describe('request', () => {
  it('mengembalikan data dan status untuk respons sukses', async () => {
    fetch.mockReturnValueOnce(jsonRes(202, [{ barangId: 1 }]))
    const { data, status } = await request('/barang')
    expect(status).toBe(202)
    expect(data).toEqual([{ barangId: 1 }])
    expect(fetch).toHaveBeenCalledWith('/api/barang', expect.objectContaining({ method: 'GET' }))
  })

  it('memakai pesan teks dari backend sebagai pesan error', async () => {
    fetch.mockReturnValueOnce(jsonRes(400, 'Harga harus lebih dari 0.'))
    await expect(request('/barang/1/daftar', { method: 'POST' })).rejects.toMatchObject({ status: 400, message: 'Harga harus lebih dari 0.' })
  })

  it('memberi pesan "server sedang dinyalakan" saat backend tidur (502/503/504)', async () => {
    fetch.mockImplementation(() => jsonRes(503, ''))
    await expect(request('/pesanan', { method: 'POST', json: {} })).rejects.toThrow(/dinyalakan/)
    expect(fetch).toHaveBeenCalledTimes(1) // POST tidak boleh diulang otomatis
  })

  it('mengulang GET saat server baru dinyalakan', async () => {
    fetch.mockReturnValueOnce(jsonRes(500, 'A server error has occurred FUNCTION_INVOCATION_FAILED')).mockReturnValueOnce(jsonRes(200, [1]))
    expect((await request('/barang')).data).toEqual([1])
  })

  it('memberi pesan jelas saat server tidak bisa dihubungi', async () => {
    fetch.mockReturnValueOnce(Promise.reject(new TypeError('Failed to fetch')))
    await expect(request('/barang')).rejects.toThrow(/Tidak bisa terhubung/)
  })

  it('menolak request ber-auth bila belum login, tanpa memanggil server', async () => {
    await expect(request('/keranjang', { auth: true })).rejects.toBeInstanceOf(ApiError)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('mengirim token dan, bila kedaluwarsa, refresh lalu mengulang sekali', async () => {
    setTokens({ access_token: 'lama', refresh_token: 'refresh-1' })
    fetch
      .mockReturnValueOnce(jsonRes(403, { error_message: 'The Token has expired on Sat Dec 06' }))
      .mockReturnValueOnce(jsonRes(200, { access_token: 'baru', refresh_token: 'refresh-1' }))
      .mockReturnValueOnce(jsonRes(200, { keranjang: 2 }))

    const { data } = await request('/ringkasan', { auth: true })
    expect(data).toEqual({ keranjang: 2 })
    expect(fetch.mock.calls[0][1].headers.Authorization).toBe('Bearer lama')
    expect(fetch.mock.calls[1][0]).toBe('/api/refresh-token')
    expect(fetch.mock.calls[2][1].headers.Authorization).toBe('Bearer baru')
    expect(getTokens().access_token).toBe('baru')
  })

  it('logout (hapus token) bila refresh juga gagal', async () => {
    setTokens({ access_token: 'lama', refresh_token: 'refresh-kedaluwarsa' })
    fetch
      .mockReturnValueOnce(jsonRes(403, { error_message: 'The Token has expired' }))
      .mockReturnValueOnce(jsonRes(403, { error_message: 'The Token has expired' }))
    await expect(request('/ringkasan', { auth: true })).rejects.toMatchObject({ status: 401 })
    expect(getTokens()).toBeNull()
  })

  it('mengirim form sebagai x-www-form-urlencoded dan json sebagai JSON', async () => {
    fetch.mockImplementation(() => jsonRes(200, {}))
    await request('/a', { method: 'PUT', form: { hargaTawar: 1000 } })
    expect(String(fetch.mock.calls[0][1].body)).toBe('hargaTawar=1000')
    await request('/b', { method: 'POST', json: { x: 1 } })
    expect(fetch.mock.calls[1][1].headers['Content-Type']).toBe('application/json')
  })
})

describe('decodeToken', () => {
  it('membaca payload JWT dan aman untuk token rusak', () => {
    const payload = btoa(JSON.stringify({ sub: 'pembeli@asix.test', roles: ['BUYER'] })).replace(/=+$/, '')
    expect(decodeToken(`x.${payload}.y`)).toEqual({ sub: 'pembeli@asix.test', roles: ['BUYER'] })
    expect(decodeToken('rusak')).toBeNull()
  })
})
