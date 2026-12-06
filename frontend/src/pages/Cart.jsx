import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Icon from '../components/Icon'
import { BarangImage, Empty, QtyStepper, useToast } from '../components/ui'
import { api } from '../lib/api'
import { useShop } from '../lib/shop'
import { formatRupiah } from '../lib/format'

export const CHECKOUT_KEY = 'asix.checkout'

export default function Cart() {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(() => new Set())
  const [busyId, setBusyId] = useState(null)
  const { refresh } = useShop()
  const toast = useToast()
  const navigate = useNavigate()

  const load = () =>
    api
      .keranjang()
      .then(({ data }) => {
        const list = Array.isArray(data) ? data : []
        setItems(list)
        setSelected((prev) => {
          // Pilih otomatis semua item yang bisa dibeli saat pertama kali dimuat.
          const ok = list.filter((i) => i.tersedia).map((i) => i.itemId)
          if (!prev.size) return new Set(ok)
          return new Set([...prev].filter((id) => ok.includes(id)))
        })
      })
      .catch((e) => setError(e.message))

  useEffect(() => {
    load()
  }, [])

  const chosen = useMemo(() => (items || []).filter((i) => selected.has(i.itemId) && i.tersedia), [items, selected])
  const total = chosen.reduce((s, i) => s + i.hargaSatuan * i.jumlah, 0)
  const hemat = chosen.reduce((s, i) => s + (i.barang.hargaBarang - i.hargaSatuan) * i.jumlah, 0)
  const unit = chosen.reduce((s, i) => s + i.jumlah, 0)
  const allOk = (items || []).filter((i) => i.tersedia)
  const allChecked = allOk.length > 0 && allOk.every((i) => selected.has(i.itemId))

  const toggle = (id) =>
    setSelected((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })

  async function ubah(item, jumlah) {
    setBusyId(item.itemId)
    try {
      const { data } = await api.ubahKeranjang(item.itemId, jumlah)
      setItems((list) => list.map((i) => (i.itemId === item.itemId ? data : i)))
      refresh()
    } catch (e) {
      toast(e.message, 'err')
    } finally {
      setBusyId(null)
    }
  }

  async function hapus(item) {
    setBusyId(item.itemId)
    try {
      await api.hapusKeranjang(item.itemId)
      setItems((list) => list.filter((i) => i.itemId !== item.itemId))
      refresh()
      toast(item.dariTawaran ? 'Dihapus. Kesepakatan tawar ikut dibatalkan.' : 'Dihapus dari keranjang')
    } catch (e) {
      toast(e.message, 'err')
    } finally {
      setBusyId(null)
    }
  }

  function checkout() {
    try {
      sessionStorage.setItem(CHECKOUT_KEY, JSON.stringify(chosen.map((i) => i.itemId)))
    } catch {
      /* abaikan */
    }
    navigate('/checkout', { state: { itemIds: chosen.map((i) => i.itemId) } })
  }

  return (
    <div className="container">
      <div className="page-head">
        <div>
          <h1>Keranjang</h1>
          <p className="muted">Barang hasil tawar memakai harga yang sudah disepakati.</p>
        </div>
      </div>
      {error ? (
        <Empty title="Keranjang tidak bisa dimuat">{error}</Empty>
      ) : !items ? (
        <div className="list" style={{ paddingBottom: 64 }}>
          {[0, 1].map((i) => <div key={i} className="skeleton" style={{ height: 100 }} />)}
        </div>
      ) : items.length === 0 ? (
        <div style={{ paddingBottom: 64 }}>
          <Empty title="Keranjangmu masih kosong" action={<Link to="/" className="btn btn-primary">Mulai belanja</Link>}>
            Tambahkan barang dari katalog, atau tawar harga dan tunggu penjual setuju.
          </Empty>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="list">
            <label className="check" style={{ padding: '0 4px 4px' }}>
              <input
                type="checkbox"
                checked={allChecked}
                onChange={() => setSelected(allChecked ? new Set() : new Set(allOk.map((i) => i.itemId)))}
              />
              Pilih semua ({allOk.length})
            </label>
            {items.map((i) => (
              <div key={i.itemId} className={`cart-item ${i.tersedia ? '' : 'off'}`}>
                <input
                  type="checkbox"
                  className="check"
                  style={{ width: 18, height: 18, accentColor: 'var(--wood-dark)' }}
                  aria-label={`Pilih ${i.barang.namaBarang}`}
                  checked={selected.has(i.itemId) && i.tersedia}
                  disabled={!i.tersedia}
                  onChange={() => toggle(i.itemId)}
                />
                <Link to={`/barang/${i.barang.barangId}`} className="item-img">
                  <BarangImage src={i.barang.barangImg} alt="" tipe={i.barang.tipeBarang} />
                </Link>
                <div className="stack gap-4" style={{ minWidth: 0 }}>
                  <Link to={`/barang/${i.barang.barangId}`} className="item-title">
                    {i.barang.namaBarang}
                  </Link>
                  <span className="small muted">
                    {i.barang.namaSeller}
                    {i.barang.kota ? ` · ${i.barang.kota}` : ''}
                  </span>
                  <div className="row gap-8 wrap">
                    <span style={{ fontWeight: 600, color: 'var(--wood-dark)' }}>{formatRupiah(i.hargaSatuan)}</span>
                    {i.hargaSatuan < i.barang.hargaBarang && <span className="strike">{formatRupiah(i.barang.hargaBarang)}</span>}
                    {i.dariTawaran && <span className="badge ok">Harga tawar</span>}
                  </div>
                  {!i.tersedia && <span className="error-text">Stok tidak mencukupi (sisa {i.barang.stok}).</span>}
                </div>
                <div className="cart-actions stack gap-8" style={{ alignItems: 'flex-end' }}>
                  {i.dariTawaran ? (
                    <span className="small muted" title="Jumlah barang hasil tawar tidak bisa diubah">
                      {i.jumlah} unit
                    </span>
                  ) : (
                    <QtyStepper
                      value={i.jumlah}
                      max={Math.max(i.barang.stok, 1)}
                      onChange={(n) => ubah(i, n)}
                      disabled={busyId === i.itemId}
                    />
                  )}
                  <button className="btn btn-ghost btn-sm" onClick={() => hapus(i)} disabled={busyId === i.itemId}>
                    <Icon name="trash" size={16} /> Hapus
                  </button>
                </div>
              </div>
            ))}
          </div>
          <aside className="panel summary">
            <h3 style={{ fontSize: 20, marginBottom: 10 }}>Ringkasan</h3>
            <div className="summary-row">
              <span className="muted">Total harga ({unit} barang)</span>
              <span>{formatRupiah(total + hemat)}</span>
            </div>
            {hemat > 0 && (
              <div className="summary-row" style={{ color: 'var(--success)' }}>
                <span>Hemat dari diskon dan tawar</span>
                <span>−{formatRupiah(hemat)}</span>
              </div>
            )}
            <div className="summary-row summary-total">
              <span>Total</span>
              <b>{formatRupiah(total)}</b>
            </div>
            <button className="btn btn-primary btn-block" style={{ marginTop: 14 }} disabled={!chosen.length} onClick={checkout}>
              Checkout ({chosen.length})
            </button>
          </aside>
        </div>
      )}
    </div>
  )
}
