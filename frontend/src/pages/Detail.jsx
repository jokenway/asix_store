import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import Icon from '../components/Icon'
import {
  Avatar,
  BarangImage,
  Empty,
  HeartButton,
  Modal,
  Price,
  QtyStepper,
  Spinner,
  StatusBadge,
  hargaEfektif,
  useToast,
} from '../components/ui'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useShop } from '../lib/shop'
import { Bintang } from '../components/Pesanan'
import { STATUS_TAWAR, formatRupiah, formatTanggal, imageSrc, tipeLabel } from '../lib/format'

/** Rata-rata bintang dan daftar ulasan sebuah barang. Terbuka untuk siapa saja. */
function Ulasan({ barangId }) {
  const [data, setData] = useState(null)
  useEffect(() => {
    let batal = false
    api
      .ulasanBarang(barangId)
      .then(({ data: d }) => {
        if (!batal) setData(d)
      })
      .catch(() => {
        if (!batal) setData({ jumlahUlasan: 0, daftar: [] })
      })
    return () => {
      batal = true
    }
  }, [barangId])

  if (!data) return <div className="skeleton" style={{ height: 90, marginTop: 14 }} />

  return (
    <div className="panel" style={{ marginTop: 14 }}>
      <div className="row between wrap gap-8" style={{ marginBottom: 12 }}>
        <h3 style={{ fontSize: 18 }}>Ulasan pembeli</h3>
        {data.jumlahUlasan > 0 && (
          <div className="row gap-8" style={{ alignItems: 'center' }}>
            <Bintang nilai={data.rataRata} size={16} />
            <b>{Number(data.rataRata).toFixed(1)}</b>
            <span className="small muted">({data.jumlahUlasan})</span>
          </div>
        )}
      </div>
      {data.jumlahUlasan === 0 ? (
        <p className="muted small">
          Belum ada ulasan. Ulasan hanya bisa ditulis pembeli yang pesanannya sudah diterima.
        </p>
      ) : (
        <div className="stack gap-12">
          {data.daftar.map((u) => (
            <div key={u.ulasanId} className="ulasan-item">
              <div className="row gap-8 wrap" style={{ alignItems: 'center' }}>
                <Bintang nilai={u.bintang} size={14} />
                <b className="small">{u.namaBuyer}</b>
                <span className="small muted">{formatTanggal(u.createdAt)}</span>
              </div>
              {u.komentar && <p style={{ margin: '4px 0 0' }}>{u.komentar}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function TawarModal({ item, jumlahAwal, open, onClose, onDone }) {
  const [value, setValue] = useState('')
  const [jumlah, setJumlah] = useState(1)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const harga = hargaEfektif(item)
  const stok = item.stok ?? 1

  useEffect(() => {
    if (open) {
      setValue('')
      setError('')
      setJumlah(Math.min(jumlahAwal, stok))
    }
  }, [open, jumlahAwal, stok])

  const tawar = Number(value.replace(/\D/g, ''))
  const persen = harga ? Math.round((tawar / harga) * 100) : 0
  const opsi = [0.95, 0.9, 0.85].map((f) => Math.round((harga * f) / 1000) * 1000)

  async function submit(e) {
    e.preventDefault()
    if (!tawar) return setError('Masukkan harga tawaranmu.')
    if (tawar >= harga) return setError(`Tawaran harus di bawah ${formatRupiah(harga)}. Untuk harga ini, masukkan saja ke keranjang.`)
    setBusy(true)
    try {
      await api.buatTawaran(item.barangId, jumlah, tawar)
      toast('Tawaran terkirim ke penjual')
      onDone()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} label="Ajukan tawaran">
      <form onSubmit={submit} noValidate>
        <h2>Ajukan tawaran</h2>
        <p className="muted small">
          Penjual bisa menerima, menolak, atau membalas dengan harga lain. Kalau disepakati, barang otomatis masuk keranjangmu.
        </p>
        <div className="modal-item">
          <div className="item-img">
            <BarangImage src={item.barangImg} alt="" tipe={item.tipeBarang} />
          </div>
          <div>
            <div style={{ fontWeight: 600 }}>{item.namaBarang}</div>
            <div className="small muted">
              {formatRupiah(harga)} per unit · stok {stok}
            </div>
          </div>
        </div>
        {stok > 1 && (
          <div className="field">
            <span style={{ fontSize: 14, fontWeight: 500 }}>Jumlah</span>
            <QtyStepper value={jumlah} max={stok} onChange={setJumlah} />
          </div>
        )}
        <div className="field">
          <label htmlFor="tawar">Harga tawaran per unit</label>
          <div className="input-prefix" style={error ? { borderColor: 'var(--danger)' } : null}>
            <span>Rp</span>
            <input
              id="tawar"
              inputMode="numeric"
              autoComplete="off"
              value={tawar ? tawar.toLocaleString('id-ID') : ''}
              onChange={(e) => {
                setValue(e.target.value)
                setError('')
              }}
              placeholder={opsi[1].toLocaleString('id-ID')}
              aria-invalid={!!error}
              aria-describedby="tawar-help"
            />
          </div>
          <div className="quick">
            {opsi.map((v) => (
              <button
                type="button"
                key={v}
                className="chip"
                onClick={() => {
                  setValue(String(v))
                  setError('')
                }}
              >
                {formatRupiah(v)}
              </button>
            ))}
          </div>
          {error ? (
            <span className="error-text" id="tawar-help">
              {error}
            </span>
          ) : (
            tawar > 0 && (
              <span className="hint" id="tawar-help">
                {persen}% dari harga · total {formatRupiah(tawar * jumlah)} untuk {jumlah} unit
              </span>
            )
          )}
        </div>
        <div className="row gap-8" style={{ marginTop: 8 }}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Batal
          </button>
          <button className="btn btn-primary" style={{ flex: 1 }} disabled={busy}>
            {busy ? <Spinner /> : 'Kirim tawaran'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default function Detail() {
  const { id } = useParams()
  const { user, isSeller, isBuyer } = useAuth()
  const { refresh } = useShop()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [item, setItem] = useState(undefined)
  const [fotos, setFotos] = useState([])
  const [aktifFoto, setAktifFoto] = useState(0)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [jumlah, setJumlah] = useState(1)
  const [adding, setAdding] = useState(false)
  const [tawaranku, setTawaranku] = useState(null)

  const load = () => {
    api
      .detailBarang(id)
      .then(({ data }) => setItem(data && typeof data === 'object' ? data : null))
      .catch((e) => setError(e.message))
    api
      .fotoBarang(id)
      .then(({ data }) => setFotos(Array.isArray(data) ? data : []))
      .catch(() => setFotos([]))
  }

  useEffect(() => {
    setAktifFoto(0)
    setJumlah(1)
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  useEffect(() => {
    if (!user || !isBuyer) return setTawaranku(null)
    api
      .tawaranSaya()
      .then(({ data }) => {
        const aktif = (data || []).find(
          (p) => p.barang.barangId === Number(id) && ['MENUNGGU_PENJUAL', 'MENUNGGU_PEMBELI'].includes(p.status),
        )
        setTawaranku(aktif || null)
      })
      .catch(() => {})
  }, [user, isBuyer, id, open])

  if (error)
    return (
      <div className="container section">
        <Empty title="Barang tidak bisa dimuat">{error}</Empty>
      </div>
    )
  if (item === undefined)
    return (
      <div className="container detail" style={{ paddingTop: 64 }}>
        <div className="skeleton" style={{ aspectRatio: '4/3' }} />
        <div className="skeleton" style={{ height: 320 }} />
      </div>
    )
  if (!item)
    return (
      <div className="container section">
        <Empty title="Barang tidak ditemukan" action={<Link to="/" className="btn btn-primary">Kembali ke katalog</Link>}>
          Mungkin barang ini sudah dihapus oleh penjualnya.
        </Empty>
      </div>
    )

  const stok = item.stok ?? 1
  const habis = String(item.statusBarang).toUpperCase() === 'TERJUAL' || stok <= 0
  const own = user && user.userId === item.userId
  const wa = item.noTelepon ? `https://wa.me/62${String(item.noTelepon).replace(/^0+|^62/, '')}` : null
  const gambar = [item.barangImg, ...fotos.map((f) => f.img)].filter(Boolean)

  const perluLogin = () => navigate('/masuk', { state: { from: location.pathname } })

  async function keKeranjang(beliSekarang) {
    if (!user) return perluLogin()
    setAdding(true)
    try {
      await api.tambahKeranjang(item.barangId, jumlah)
      await refresh()
      if (beliSekarang) navigate('/keranjang')
      else toast(`${jumlah} × ${item.namaBarang} masuk keranjang`)
    } catch (e) {
      toast(e.message, 'err')
    } finally {
      setAdding(false)
    }
  }

  let action
  if (own)
    action = (
      <div className="stack gap-8">
        <div className="notice">
          <Icon name="info" size={18} /> Ini barang milikmu.
        </div>
        <Link to={`/jual/${item.barangId}`} className="btn btn-outline btn-block">
          <Icon name="edit" size={18} /> Ubah barang
        </Link>
      </div>
    )
  else if (habis)
    action = (
      <div className="notice">
        <Icon name="info" size={18} /> Stok barang ini sudah habis.
      </div>
    )
  else if (user && isSeller && !isBuyer)
    action = (
      <div className="notice">
        <Icon name="info" size={18} /> Akun penjual tidak bisa membeli atau menawar. Gunakan akun pembeli.
      </div>
    )
  else
    action = (
      <div className="buy-box">
        <div className="row gap-12 wrap">
          <QtyStepper value={jumlah} max={stok} onChange={setJumlah} />
          <span className="small muted">
            Stok {stok}
            {jumlah > 1 ? ` · subtotal ${formatRupiah(hargaEfektif(item) * jumlah)}` : ''}
          </span>
        </div>
        <div className="buy-row">
          <button className="btn btn-primary" onClick={() => keKeranjang(false)} disabled={adding}>
            {adding ? <Spinner /> : <><Icon name="cart" size={18} /> Tambah ke keranjang</>}
          </button>
          <button className="btn btn-outline" onClick={() => keKeranjang(true)} disabled={adding}>
            Beli sekarang
          </button>
        </div>
        {tawaranku ? (
          <Link to="/tawaran" className="notice" style={{ alignItems: 'center' }}>
            <Icon name="tag" size={18} />
            <span style={{ flex: 1 }}>
              Tawaranmu {formatRupiah(tawaranku.hargaTawar)}: <b>{STATUS_TAWAR[tawaranku.status][0].toLowerCase()}</b>
            </span>
            <Icon name="arrow" size={16} />
          </Link>
        ) : (
          <button className="btn btn-ghost btn-block" onClick={() => (user ? setOpen(true) : perluLogin())}>
            <Icon name="tag" size={18} /> Tawar harga
          </button>
        )}
      </div>
    )

  return (
    <div className="container">
      <Link to="/" className="back">
        <Icon name="back" size={18} /> Kembali ke katalog
      </Link>
      <div className="detail">
        <div>
          <div className="detail-img">
            {gambar[aktifFoto] ? (
              <img src={imageSrc(gambar[aktifFoto])} alt={item.namaBarang} />
            ) : (
              <BarangImage src={null} alt={item.namaBarang} tipe={item.tipeBarang} />
            )}
          </div>
          {gambar.length > 1 && (
            <div className="gallery-thumbs" role="tablist" aria-label="Foto barang">
              {gambar.map((g, i) => (
                <button
                  key={i}
                  role="tab"
                  aria-selected={i === aktifFoto}
                  aria-label={`Foto ${i + 1}`}
                  className={i === aktifFoto ? 'on' : ''}
                  onClick={() => setAktifFoto(i)}
                >
                  <img src={imageSrc(g)} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div>
          <div className="row between">
            <div className="row gap-8">
              <span className="badge">{tipeLabel(item.tipeBarang)}</span>
              <StatusBadge status={habis ? 'TERJUAL' : 'TERSEDIA'} />
            </div>
            {!own && <HeartButton barangId={item.barangId} className="big" />}
          </div>
          <h1>{item.namaBarang}</h1>
          <p className="muted">{[item.merk, item.seri].filter(Boolean).join(' · ')}</p>
          <div style={{ margin: '14px 0 22px' }}>
            <Price item={item} className="price-lg" />
          </div>
          {action}

          <div className="panel" style={{ marginTop: 22 }}>
            <h3 style={{ fontSize: 18, marginBottom: 10 }}>Deskripsi</h3>
            <p style={{ whiteSpace: 'pre-line' }}>{item.deskripsi || 'Penjual tidak menambahkan deskripsi.'}</p>
            <dl className="specs" style={{ marginTop: 16 }}>
              <dt>Merk</dt>
              <dd>{item.merk || '–'}</dd>
              <dt>Seri</dt>
              <dd>{item.seri || '–'}</dd>
              <dt>Kategori</dt>
              <dd>{tipeLabel(item.tipeBarang)}</dd>
              <dt>Stok</dt>
              <dd>{stok}</dd>
            </dl>
          </div>

          <Ulasan barangId={item.barangId} />

          <div className="panel row gap-12" style={{ marginTop: 14, marginBottom: 64 }}>
            <Avatar name={item.namaSeller} img={item.profilePenjual} size="lg" />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600 }}>{item.namaSeller}</div>
              <div className="small muted row gap-4">
                <Icon name="pin" size={14} /> {item.kota || 'Kota belum diisi'}
              </div>
            </div>
            {wa && !own && (
              <a href={wa} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm" aria-label="Hubungi penjual lewat WhatsApp">
                <Icon name="phone" size={16} /> Hubungi
              </a>
            )}
          </div>
        </div>
      </div>
      <TawarModal
        item={item}
        jumlahAwal={jumlah}
        open={open}
        onClose={() => setOpen(false)}
        onDone={() => {
          setOpen(false)
          load()
        }}
      />
    </div>
  )
}
