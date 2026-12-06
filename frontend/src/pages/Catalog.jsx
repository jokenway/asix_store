import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import Icon from '../components/Icon'
import { Empty, ProductCard, hargaEfektif, persenDiskon } from '../components/ui'
import { api } from '../lib/api'
import { JENIS, jenisBarang } from '../lib/format'

const angka = (v) => Number(String(v).replace(/\D/g, '')) || 0
const uniq = (arr) => [...new Set(arr.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id'))
const RENTANG = [
  ['', '', 'Semua harga'],
  ['', '100000', 'Di bawah Rp100rb'],
  ['100000', '2000000', 'Rp100rb – Rp2jt'],
  ['2000000', '5000000', 'Rp2jt – Rp5jt'],
  ['5000000', '', 'Di atas Rp5jt'],
]

/** Halaman hasil: /cari?q=…&jenis=…, /kategori/:tipe, /diskon. Filter disimpan di URL. */
export default function Catalog() {
  const { tipe } = useParams()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [showFilter, setShowFilter] = useState(false)

  const q = params.get('q') || ''
  const jenis = params.get('jenis') || ''
  const kota = params.get('kota') || ''
  const merk = params.get('merk') || ''
  const min = params.get('min') || ''
  const max = params.get('max') || ''
  const sort = params.get('sort') || 'relevan'
  const diskonSaja = pathname === '/diskon' || params.get('diskon') === '1'

  useEffect(() => {
    api
      .allBarang()
      .then(({ data }) => setItems(Array.isArray(data) ? data : []))
      .catch((e) => setError(e.message))
  }, [])

  const set = (k, v) => {
    const n = new URLSearchParams(params)
    if (v) n.set(k, v)
    else n.delete(k)
    setParams(n, { replace: true })
  }

  const dasar = useMemo(
    () =>
      (items || []).filter((b) => {
        if (String(b.statusBarang).toUpperCase() === 'TERJUAL' || (b.stok ?? 1) <= 0) return false
        if (tipe && String(b.tipeBarang).toLowerCase() !== tipe) return false
        return true
      }),
    [items, tipe],
  )

  const hasil = useMemo(() => {
    const term = q.trim().toLowerCase()
    let list = dasar
    if (term) list = list.filter((b) => [b.namaBarang, b.merk, b.seri, b.kota, b.namaSeller].some((v) => String(v || '').toLowerCase().includes(term)))
    if (jenis) list = list.filter((b) => jenisBarang(b) === jenis)
    if (kota) list = list.filter((b) => b.kota === kota)
    if (merk) list = list.filter((b) => b.merk === merk)
    if (angka(min)) list = list.filter((b) => hargaEfektif(b) >= angka(min))
    if (angka(max)) list = list.filter((b) => hargaEfektif(b) <= angka(max))
    if (diskonSaja) list = list.filter((b) => persenDiskon(b) > 0)
    const s = [...list]
    if (sort === 'murah') s.sort((a, b) => hargaEfektif(a) - hargaEfektif(b))
    else if (sort === 'mahal') s.sort((a, b) => hargaEfektif(b) - hargaEfektif(a))
    else if (sort === 'baru') s.sort((a, b) => b.barangId - a.barangId)
    else if (sort === 'diskon') s.sort((a, b) => persenDiskon(b) - persenDiskon(a))
    return s
  }, [dasar, q, jenis, kota, merk, min, max, diskonSaja, sort])

  const jenisAda = useMemo(() => {
    const c = {}
    dasar.forEach((b) => (c[jenisBarang(b)] = (c[jenisBarang(b)] || 0) + 1))
    return c
  }, [dasar])
  const kotaList = useMemo(() => uniq(dasar.map((b) => b.kota)), [dasar])
  const merkList = useMemo(() => uniq(dasar.map((b) => b.merk)), [dasar])

  const judul = diskonSaja
    ? 'Diskon'
    : q
      ? `Hasil untuk “${q}”`
      : jenis
        ? JENIS[jenis]
        : tipe === 'gitar'
          ? 'Semua gitar'
          : tipe === 'aksesoris'
            ? 'Aksesoris'
            : 'Semua barang'

  const chips = [
    q && ['q', `“${q}”`],
    jenis && ['jenis', JENIS[jenis]],
    kota && ['kota', kota],
    merk && ['merk', merk],
    (min || max) && ['harga', RENTANG.find(([a, b]) => a === min && b === max)?.[2] || 'Harga'],
  ].filter(Boolean)

  const hapusChip = (k) => {
    const n = new URLSearchParams(params)
    if (k === 'harga') {
      n.delete('min')
      n.delete('max')
    } else n.delete(k)
    setParams(n, { replace: true })
  }

  const sidebar = (
    <aside className={`side ${showFilter ? 'open' : ''}`} aria-label="Filter">
      <div className="side-group">
        <h3>Kategori</h3>
        <button className={`side-opt ${!jenis ? 'on' : ''}`} onClick={() => set('jenis', '')}>
          Semua <span>{dasar.length}</span>
        </button>
        {Object.keys(JENIS)
          .filter((j) => jenisAda[j])
          .map((j) => (
            <button key={j} className={`side-opt ${jenis === j ? 'on' : ''}`} onClick={() => set('jenis', j)}>
              {JENIS[j]} <span>{jenisAda[j]}</span>
            </button>
          ))}
      </div>
      <div className="side-group">
        <h3>Harga</h3>
        {RENTANG.map(([a, b, l]) => (
          <label key={l} className="check">
            <input
              type="radio"
              name="harga"
              checked={min === a && max === b}
              onChange={() => {
                const n = new URLSearchParams(params)
                a ? n.set('min', a) : n.delete('min')
                b ? n.set('max', b) : n.delete('max')
                setParams(n, { replace: true })
              }}
            />
            {l}
          </label>
        ))}
      </div>
      <div className="side-group">
        <h3>Kota penjual</h3>
        <select className="select" value={kota} onChange={(e) => set('kota', e.target.value)} aria-label="Kota penjual">
          <option value="">Semua kota</option>
          {kotaList.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </div>
      <div className="side-group">
        <h3>Merk</h3>
        <select className="select" value={merk} onChange={(e) => set('merk', e.target.value)} aria-label="Merk">
          <option value="">Semua merk</option>
          {merkList.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </div>
      {pathname !== '/diskon' && (
        <div className="side-group">
          <label className="check">
            <input type="checkbox" checked={diskonSaja} onChange={(e) => set('diskon', e.target.checked ? '1' : '')} /> Hanya yang diskon
          </label>
        </div>
      )}
    </aside>
  )

  return (
    <div className="container results">
      <nav className="crumbs" aria-label="Lokasi halaman">
        <Link to="/">Beranda</Link>
        <Icon name="arrow" size={12} />
        <span>{judul}</span>
      </nav>
      <div className="results-layout">
        {sidebar}
        <div>
          <div className="results-head">
            <div>
              <h1>{judul}</h1>
              <p className="muted small">{items ? `${hasil.length} hasil` : 'Memuat…'}</p>
            </div>
            <div className="row gap-8">
              <button className="btn btn-outline btn-sm mobile-only" onClick={() => setShowFilter((s) => !s)} aria-expanded={showFilter}>
                <Icon name="filter" size={16} /> Filter
              </button>
              <label className="sr-only" htmlFor="sort">
                Urutkan
              </label>
              <select id="sort" className="sort" value={sort} onChange={(e) => set('sort', e.target.value === 'relevan' ? '' : e.target.value)}>
                <option value="relevan">Paling sesuai</option>
                <option value="murah">Harga termurah</option>
                <option value="mahal">Harga termahal</option>
                <option value="baru">Terbaru</option>
                <option value="diskon">Diskon terbesar</option>
              </select>
            </div>
          </div>
          {chips.length > 0 && (
            <div className="chips" style={{ marginBottom: 16 }}>
              {chips.map(([k, l]) => (
                <button key={k} className="chip on" onClick={() => hapusChip(k)} aria-label={`Hapus filter ${l}`}>
                  {l} <Icon name="x" size={12} style={{ verticalAlign: -1, marginLeft: 4 }} />
                </button>
              ))}
              <button className="btn btn-ghost btn-sm" onClick={() => navigate(pathname)}>
                Hapus semua
              </button>
            </div>
          )}
          {error ? (
            <Empty title="Katalog belum bisa dimuat">{error}</Empty>
          ) : !items ? (
            <div className="rgrid">{Array.from({ length: 8 }, (_, i) => <div key={i} className="skeleton" style={{ height: 340 }} />)}</div>
          ) : hasil.length === 0 ? (
            <Empty title="Tidak ada yang cocok" action={<button className="btn btn-outline" onClick={() => navigate(pathname)}>Hapus filter</button>}>
              Coba kata kunci lain atau longgarkan filternya.
            </Empty>
          ) : (
            <div className="rgrid">
              {hasil.map((b) => (
                <ProductCard key={b.barangId} item={b} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
