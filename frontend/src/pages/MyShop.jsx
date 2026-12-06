import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Icon from '../components/Icon'
import { Avatar, BarangImage, Empty, Modal, Price, Spinner, StatusBadge, useToast } from '../components/ui'
import { api, STATUS } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useShop } from '../lib/shop'
import { METODE_BAYAR, STATUS_PESANAN, formatRupiah, formatTanggal, tipeLabel } from '../lib/format'
import { OfferFlow, OfferStatus } from './Offers'

const TABS = [
  { key: 'tawaran', label: 'Tawaran masuk' },
  { key: 'barang', label: 'Barang saya' },
  { key: 'penjualan', label: 'Penjualan' },
]
const AKTIF = ['MENUNGGU_PENJUAL', 'MENUNGGU_PEMBELI']

function Confirm({ state, onClose }) {
  const [busy, setBusy] = useState(false)
  if (!state) return null
  return (
    <Modal open onClose={onClose} label={state.title}>
      <h2>{state.title}</h2>
      <p className="muted" style={{ margin: '8px 0 22px' }}>{state.text}</p>
      <div className="row gap-8">
        <button className="btn btn-ghost" onClick={onClose}>Batal</button>
        <button
          className={`btn ${state.danger ? 'btn-danger' : 'btn-primary'}`}
          style={{ flex: 1 }}
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            try {
              await state.run()
            } finally {
              setBusy(false)
              onClose()
            }
          }}
        >
          {busy ? <Spinner /> : state.cta}
        </button>
      </div>
    </Modal>
  )
}

function BalasModal({ offer, onClose, onDone }) {
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  useEffect(() => {
    if (offer) {
      setError('')
      setValue(String(Math.round((offer.hargaTawar + offer.hargaAwal) / 2 / 1000) * 1000))
    }
  }, [offer])
  if (!offer) return null
  const harga = Number(value.replace(/\D/g, ''))
  async function submit(e) {
    e.preventDefault()
    if (harga <= offer.hargaTawar) return setError(`Harus di atas tawaran pembeli (${formatRupiah(offer.hargaTawar)}).`)
    if (harga >= offer.hargaAwal) return setError(`Harus di bawah harga barang (${formatRupiah(offer.hargaAwal)}).`)
    setBusy(true)
    try {
      await api.balasTawaran(offer.penawaranId, harga)
      toast('Harga balik dikirim ke pembeli')
      onDone()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal open onClose={onClose} label="Balas dengan harga lain">
      <form onSubmit={submit} noValidate>
        <h2>Balas dengan harga lain</h2>
        <p className="muted small">
          {offer.buyer.nama} menawar {formatRupiah(offer.hargaTawar)} per unit untuk {offer.jumlah} unit {offer.barang.namaBarang}. Ajukan harga di antara tawaran itu dan harga barangmu.
        </p>
        <div className="field" style={{ marginTop: 18 }}>
          <label htmlFor="balik">Harga balik per unit</label>
          <div className="input-prefix" style={error ? { borderColor: 'var(--danger)' } : null}>
            <span>Rp</span>
            <input
              id="balik"
              inputMode="numeric"
              value={harga ? harga.toLocaleString('id-ID') : ''}
              onChange={(e) => {
                setValue(e.target.value)
                setError('')
              }}
            />
          </div>
          {error ? (
            <span className="error-text">{error}</span>
          ) : (
            <span className="hint">
              Rentang: {formatRupiah(offer.hargaTawar + 1)} – {formatRupiah(offer.hargaAwal - 1)}
              {harga ? ` · total ${formatRupiah(harga * offer.jumlah)}` : ''}
            </span>
          )}
        </div>
        <div className="row gap-8">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Batal</button>
          <button className="btn btn-primary" style={{ flex: 1 }} disabled={busy}>
            {busy ? <Spinner /> : 'Kirim harga balik'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default function MyShop() {
  const { user } = useAuth()
  const { refresh } = useShop()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'tawaran'
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState(null)
  const [balas, setBalas] = useState(null)
  const [showRiwayat, setShowRiwayat] = useState(false)

  const load = useCallback(async () => {
    try {
      const [tawaran, tersedia, habis, lama, penjualan] = await Promise.all([
        api.tawaranMasuk(),
        api.daftarJual(user.userId, STATUS.TERSEDIA),
        api.daftarJual(user.userId, STATUS.TERJUAL),
        api.daftarJual(user.userId, STATUS.DITAWAR),
        api.penjualan(),
      ])
      const arr = (r) => (Array.isArray(r.data) ? r.data : [])
      setData({
        tawaran: arr(tawaran),
        barang: [...arr(lama), ...arr(tersedia), ...arr(habis)],
        penjualan: arr(penjualan),
      })
    } catch (e) {
      setError(e.message)
    }
  }, [user.userId])

  useEffect(() => {
    load()
  }, [load])

  const act = (fn, msg) => async () => {
    try {
      await fn()
      toast(msg)
      await load()
      refresh()
    } catch (e) {
      toast(e.message, 'err')
    }
  }

  const perluJawab = data ? data.tawaran.filter((t) => t.status === 'MENUNGGU_PENJUAL') : []
  const tawaranAktif = data ? data.tawaran.filter((t) => AKTIF.includes(t.status)) : []
  const tawaranRiwayat = data ? data.tawaran.filter((t) => !AKTIF.includes(t.status)) : []
  const aktif = data ? data.barang.filter((b) => b.statusId !== STATUS.TERJUAL && (b.stok ?? 1) > 0).length : 0
  const pendapatan = data ? data.penjualan.filter((p) => p.status === 'DIBAYAR').reduce((s, p) => s + p.subtotal, 0) : 0

  // Kelompokkan item penjualan per pesanan.
  const pesanan = data
    ? Object.values(
        data.penjualan.reduce((acc, it) => {
          acc[it.pesananId] = acc[it.pesananId] || { ...it, items: [] }
          acc[it.pesananId].items.push(it)
          return acc
        }, {}),
      ).sort((a, b) => b.pesananId - a.pesananId)
    : []

  const renderTawaran = (t) => (
    <div className={`item ${t.status === 'MENUNGGU_PENJUAL' ? 'offer' : ''}`} key={t.penawaranId}>
      <Link to={`/barang/${t.barang.barangId}`} className="item-img">
        <BarangImage src={t.barang.barangImg} alt="" tipe={t.barang.tipeBarang} />
      </Link>
      <div className="stack gap-4" style={{ minWidth: 0 }}>
        <div className="row gap-8 wrap">
          <span className="item-title">{t.barang.namaBarang}</span>
          <OfferStatus status={t.status} seller />
        </div>
        <OfferFlow p={t} />
        <div className="row gap-8 small muted">
          <Avatar name={t.buyer.nama} img={t.buyer.img} />
          <span>
            {t.buyer.nama}
            {t.buyer.kota ? ` · ${t.buyer.kota}` : ''} · {formatTanggal(t.updatedAt)}
          </span>
        </div>
      </div>
      {t.status === 'MENUNGGU_PENJUAL' && (
        <div className="item-actions">
          <button
            className="btn btn-danger btn-sm"
            onClick={() =>
              setConfirm({
                title: 'Tolak tawaran?',
                text: `Tawaran ${formatRupiah(t.hargaTawar)} dari ${t.buyer.nama} akan ditolak.`,
                cta: 'Tolak',
                danger: true,
                run: act(() => api.tolakTawaran(t.penawaranId), 'Tawaran ditolak'),
              })
            }
          >
            <Icon name="x" size={16} /> Tolak
          </button>
          <button className="btn btn-outline btn-sm" onClick={() => setBalas(t)}>
            <Icon name="repeat" size={16} /> Balas harga
          </button>
          <button
            className="btn btn-primary btn-sm"
            onClick={() =>
              setConfirm({
                title: 'Terima tawaran?',
                text: `${t.jumlah} unit ${t.barang.namaBarang} seharga ${formatRupiah(t.hargaTawar)} per unit akan masuk ke keranjang ${t.buyer.nama}. Stok berkurang saat dia checkout.`,
                cta: 'Terima tawaran',
                run: act(() => api.terimaTawaran(t.penawaranId), 'Tawaran diterima'),
              })
            }
          >
            <Icon name="check" size={16} /> Terima
          </button>
        </div>
      )}
    </div>
  )

  return (
    <div className="container" style={{ paddingBottom: 64 }}>
      <div className="page-head">
        <div>
          <h1>Toko saya</h1>
          <p className="muted">Kelola barang, tawaran, dan penjualan.</p>
        </div>
        <Link to="/jual" className="btn btn-primary">
          <Icon name="plus" size={18} /> Jual barang
        </Link>
      </div>

      <div className="stat-cards">
        <div className="stat"><span>Barang aktif</span><b>{data ? aktif : '–'}</b></div>
        <div className="stat"><span>Tawaran perlu dijawab</span><b>{data ? perluJawab.length : '–'}</b></div>
        <div className="stat"><span>Pendapatan (dibayar)</span><b style={{ fontSize: 'clamp(16px, 3vw, 28px)' }}>{data ? formatRupiah(pendapatan) : '–'}</b></div>
      </div>

      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.key} role="tab" aria-selected={tab === t.key} className={`tab ${tab === t.key ? 'on' : ''}`} onClick={() => setParams({ tab: t.key })}>
            {t.label}
            {data && <span className="count">{t.key === 'tawaran' ? tawaranAktif.length : t.key === 'barang' ? data.barang.length : pesanan.length}</span>}
          </button>
        ))}
      </div>

      {error ? (
        <Empty title="Data toko tidak bisa dimuat">{error}</Empty>
      ) : !data ? (
        <div className="list">{[0, 1, 2].map((i) => <div key={i} className="skeleton" style={{ height: 100 }} />)}</div>
      ) : tab === 'tawaran' ? (
        <>
          {tawaranAktif.length === 0 ? (
            <Empty title="Belum ada tawaran berjalan">Tawaran dari pembeli akan muncul di sini.</Empty>
          ) : (
            <div className="list">{tawaranAktif.map(renderTawaran)}</div>
          )}
          {tawaranRiwayat.length > 0 && (
            <div style={{ marginTop: 24 }}>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowRiwayat((s) => !s)} aria-expanded={showRiwayat}>
                {showRiwayat ? 'Sembunyikan' : 'Tampilkan'} riwayat tawaran ({tawaranRiwayat.length})
              </button>
              {showRiwayat && <div className="list" style={{ marginTop: 12 }}>{tawaranRiwayat.map(renderTawaran)}</div>}
            </div>
          )}
        </>
      ) : tab === 'barang' ? (
        data.barang.length === 0 ? (
          <Empty title="Belum ada barang dijual" action={<Link to="/jual" className="btn btn-primary">Jual barang</Link>}>Pasang barang pertamamu, gratis.</Empty>
        ) : (
          <div className="list">
            {data.barang.map((b) => {
              const habis = b.statusId === STATUS.TERJUAL || (b.stok ?? 1) <= 0
              return (
                <div className="item" key={b.barangId}>
                  <Link to={`/barang/${b.barangId}`} className="item-img"><BarangImage src={b.barangImg} alt="" tipe={b.tipeBarang} /></Link>
                  <div className="stack gap-4">
                    <span className="item-title">{b.namaBarang}</span>
                    <span className="small muted">{tipeLabel(b.tipeBarang)} · {[b.merk, b.seri].filter(Boolean).join(' ')} · stok {b.stok ?? 1}</span>
                    <div className="row gap-8 wrap">
                      <Price item={b} className="" />
                      <StatusBadge status={habis ? 'TERJUAL' : 'TERSEDIA'} />
                    </div>
                  </div>
                  <div className="item-actions">
                    <Link to={`/jual/${b.barangId}`} className="btn btn-outline btn-sm"><Icon name="edit" size={16} /> {habis ? 'Isi stok' : 'Ubah'}</Link>
                    <button className="btn btn-danger btn-sm" onClick={() => setConfirm({ title: 'Hapus barang?', text: `${b.namaBarang} akan dihapus permanen, termasuk tawaran, wishlist, dan isi keranjang pembeli untuk barang ini. Riwayat pesanan tetap tersimpan.`, cta: 'Hapus', danger: true, run: act(() => api.deleteBarang(b.barangId), 'Barang dihapus') })}>
                      <Icon name="trash" size={16} /> Hapus
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )
      ) : pesanan.length === 0 ? (
        <Empty title="Belum ada penjualan">Pesanan dari pembeli akan tercatat di sini.</Empty>
      ) : (
        <div className="list">
          {pesanan.map((p) => {
            const [label, cls] = STATUS_PESANAN[p.status] || [p.status, 'dim']
            const subtotal = p.items.reduce((s, i) => s + i.subtotal, 0)
            return (
              <Link to={`/pesanan/${p.pesananId}`} className="item" key={p.pesananId}>
                <div className="item-img"><BarangImage src={p.items[0].img} alt="" /></div>
                <div className="stack gap-4">
                  <span className="item-title">{p.items.map((i) => `${i.jumlah}× ${i.namaBarang}`).join(', ')}</span>
                  <span className="small muted">{p.kode} · {p.buyer.nama} · {formatTanggal(p.createdAt)} · {METODE_BAYAR[p.metodeBayar]}</span>
                  <span style={{ fontWeight: 600, color: 'var(--wood-dark)' }}>{formatRupiah(subtotal)}</span>
                </div>
                <span className={`badge ${cls}`}>{label}</span>
              </Link>
            )
          })}
        </div>
      )}
      <Confirm state={confirm} onClose={() => setConfirm(null)} />
      <BalasModal
        offer={balas}
        onClose={() => setBalas(null)}
        onDone={() => {
          setBalas(null)
          load()
          refresh()
        }}
      />
    </div>
  )
}
