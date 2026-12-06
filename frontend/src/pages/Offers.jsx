import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Icon from '../components/Icon'
import { BarangImage, Empty, Spinner, useToast } from '../components/ui'
import { api } from '../lib/api'
import { useShop } from '../lib/shop'
import { STATUS_TAWAR, formatRupiah, formatTanggal } from '../lib/format'

const AKTIF = ['MENUNGGU_PENJUAL', 'MENUNGGU_PEMBELI']

export function OfferStatus({ status, seller }) {
  const [buyerLabel, sellerLabel, cls] = STATUS_TAWAR[status] || [status, status, 'dim']
  return <span className={`badge ${cls}`}>{seller ? sellerLabel : buyerLabel}</span>
}

export function OfferFlow({ p }) {
  return (
    <div className="offer-flow">
      <span>
        Harga <b>{formatRupiah(p.hargaAwal)}</b>
      </span>
      <Icon name="arrow" size={14} />
      <span>
        Tawar <b>{formatRupiah(p.hargaTawar)}</b>
      </span>
      {p.hargaBalik && (
        <>
          <Icon name="arrow" size={14} />
          <span>
            Balik <b>{formatRupiah(p.hargaBalik)}</b>
          </span>
        </>
      )}
      {p.hargaDeal && (
        <>
          <Icon name="arrow" size={14} />
          <span style={{ color: 'var(--success)' }}>
            Deal <b style={{ color: 'inherit' }}>{formatRupiah(p.hargaDeal)}</b>
          </span>
        </>
      )}
      <span>· {p.jumlah} unit</span>
    </div>
  )
}

export default function Offers() {
  const [list, setList] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(null)
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'aktif'
  const toast = useToast()
  const { refresh } = useShop()

  const load = () =>
    api
      .tawaranSaya()
      .then(({ data }) => setList(Array.isArray(data) ? data : []))
      .catch((e) => setError(e.message))

  useEffect(() => {
    load()
  }, [])

  async function aksi(p, jenis) {
    setBusy(`${p.penawaranId}-${jenis}`)
    try {
      if (jenis === 'terima') await api.terimaTawaran(p.penawaranId)
      else await api.tolakTawaran(p.penawaranId)
      toast(
        jenis === 'terima'
          ? 'Harga disepakati. Barang masuk keranjang.'
          : p.status === 'MENUNGGU_PENJUAL'
            ? 'Tawaran dibatalkan'
            : 'Harga balik ditolak',
      )
      await load()
      refresh()
    } catch (e) {
      toast(e.message, 'err')
    } finally {
      setBusy(null)
    }
  }

  const aktif = (list || []).filter((p) => AKTIF.includes(p.status))
  const riwayat = (list || []).filter((p) => !AKTIF.includes(p.status))
  const shown = tab === 'aktif' ? aktif : riwayat

  return (
    <div className="container" style={{ paddingBottom: 64 }}>
      <div className="page-head">
        <div>
          <h1>Tawaran saya</h1>
          <p className="muted">Pantau tawaranmu dan jawab harga balik dari penjual.</p>
        </div>
      </div>
      <div className="tabs" role="tablist">
        {[
          ['aktif', 'Sedang berjalan', aktif.length],
          ['riwayat', 'Riwayat', riwayat.length],
        ].map(([k, l, n]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`tab ${tab === k ? 'on' : ''}`} onClick={() => setParams({ tab: k })}>
            {l}
            {list && <span className="count">{n}</span>}
          </button>
        ))}
      </div>
      {error ? (
        <Empty title="Tawaran tidak bisa dimuat">{error}</Empty>
      ) : !list ? (
        <div className="list">{[0, 1].map((i) => <div key={i} className="skeleton" style={{ height: 110 }} />)}</div>
      ) : shown.length === 0 ? (
        <Empty title={tab === 'aktif' ? 'Tidak ada tawaran berjalan' : 'Belum ada riwayat'} action={<Link to="/" className="btn btn-primary">Cari barang</Link>}>
          Buka halaman barang lalu pilih Tawar harga.
        </Empty>
      ) : (
        <div className="list">
          {shown.map((p) => (
            <div key={p.penawaranId} className={`item ${p.status === 'MENUNGGU_PEMBELI' ? 'offer' : ''}`}>
              <Link to={`/barang/${p.barang.barangId}`} className="item-img">
                <BarangImage src={p.barang.barangImg} alt="" tipe={p.barang.tipeBarang} />
              </Link>
              <div className="stack gap-4" style={{ minWidth: 0 }}>
                <div className="row gap-8 wrap">
                  <Link to={`/barang/${p.barang.barangId}`} className="item-title">
                    {p.barang.namaBarang}
                  </Link>
                  <OfferStatus status={p.status} />
                </div>
                <OfferFlow p={p} />
                <span className="small muted">
                  {p.barang.namaSeller} · {formatTanggal(p.updatedAt)}
                </span>
                {p.status === 'MENUNGGU_PEMBELI' && (
                  <span className="small" style={{ color: 'var(--wood-dark)' }}>
                    Penjual menurunkan harga jadi <b>{formatRupiah(p.hargaBalik)}</b> per unit. Terima?
                  </span>
                )}
              </div>
              <div className="item-actions">
                {p.status === 'MENUNGGU_PEMBELI' && (
                  <>
                    <button className="btn btn-danger btn-sm" disabled={!!busy} onClick={() => aksi(p, 'tolak')}>
                      {busy === `${p.penawaranId}-tolak` ? <Spinner /> : 'Tolak'}
                    </button>
                    <button className="btn btn-primary btn-sm" disabled={!!busy} onClick={() => aksi(p, 'terima')}>
                      {busy === `${p.penawaranId}-terima` ? <Spinner /> : `Terima ${formatRupiah(p.hargaBalik)}`}
                    </button>
                  </>
                )}
                {p.status === 'MENUNGGU_PENJUAL' && (
                  <button className="btn btn-ghost btn-sm" disabled={!!busy} onClick={() => aksi(p, 'tolak')}>
                    {busy === `${p.penawaranId}-tolak` ? <Spinner /> : 'Batalkan tawaran'}
                  </button>
                )}
                {p.status === 'DITERIMA' && (
                  <Link to="/keranjang" className="btn btn-primary btn-sm">
                    <Icon name="cart" size={16} /> Ke keranjang
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
