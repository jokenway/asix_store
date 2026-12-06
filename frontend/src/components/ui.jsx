import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Icon, { GuitarArt } from './Icon'
import { formatRupiah, imageSrc, initials, statusLabel, tipeLabel } from '../lib/format'
import { useAuth } from '../lib/auth'
import { useShop } from '../lib/shop'
import { api } from '../lib/api'

// ---------- Toast ----------
const ToastContext = createContext(() => {})

export function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const push = useCallback((message, type = 'ok') => {
    const id = Math.random().toString(36).slice(2)
    setItems((list) => [...list, { id, message, type }])
    setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), 3800)
  }, [])
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`toast ${t.type === 'err' ? 'err' : ''}`}>
            <Icon name={t.type === 'err' ? 'info' : 'check'} size={18} />
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)

// ---------- Gambar barang ----------
export function BarangImage({ src, alt, tipe }) {
  const url = imageSrc(src)
  if (url) return <img src={url} alt={alt} loading="lazy" />
  return (
    <div className="placeholder-img">
      {String(tipe).toUpperCase() === 'AKSESORIS' ? <Icon name="tag" size={40} stroke={1.4} /> : <GuitarArt bg="#fae3b8" />}
    </div>
  )
}

export function Avatar({ name, img, size = '' }) {
  const url = imageSrc(img)
  return <span className={`avatar ${size}`}>{url ? <img src={url} alt="" /> : initials(name)}</span>
}

export function StatusBadge({ status, float }) {
  const s = String(status || '').toUpperCase()
  const cls = s === 'TERJUAL' ? 'dim' : s === 'DITAWAR' ? 'warn' : 'ok'
  return <span className={`badge ${cls} ${float ? 'float' : ''}`}>{statusLabel(s)}</span>
}

// ---------- Harga dengan diskon ----------
export const hargaEfektif = (item) =>
  item.hargaDiskon && item.hargaDiskon > 0 && item.hargaDiskon < item.hargaBarang ? item.hargaDiskon : item.hargaBarang

export const persenDiskon = (item) =>
  hargaEfektif(item) < item.hargaBarang ? Math.round((1 - hargaEfektif(item) / item.hargaBarang) * 100) : 0

export function Price({ item, className = 'card-price' }) {
  const efektif = hargaEfektif(item)
  const diskon = persenDiskon(item)
  return (
    <span className={className}>
      {formatRupiah(efektif)}
      {diskon > 0 && (
        <>
          {' '}
          <span className="strike">{formatRupiah(item.hargaBarang)}</span> <span className="badge sale">-{diskon}%</span>
        </>
      )}
    </span>
  )
}

// ---------- Tombol wishlist ----------
export function HeartButton({ barangId, className = '', size = 20 }) {
  const { user } = useAuth()
  const { wishIds, toggleWish } = useShop()
  const toast = useToast()
  const navigate = useNavigate()
  const on = wishIds.has(barangId)
  return (
    <button
      type="button"
      className={`heart ${on ? 'on' : ''} ${className}`}
      aria-label={on ? 'Hapus dari wishlist' : 'Simpan ke wishlist'}
      aria-pressed={on}
      onClick={async (e) => {
        e.preventDefault()
        e.stopPropagation()
        if (!user) return navigate('/masuk')
        try {
          const now = await toggleWish(barangId)
          toast(now ? 'Disimpan ke wishlist' : 'Dihapus dari wishlist')
        } catch (err) {
          toast(err.message, 'err')
        }
      }}
    >
      <Icon name="heart" size={size} />
    </button>
  )
}

// ---------- Stepper jumlah ----------
export function QtyStepper({ value, min = 1, max = 99, onChange, disabled, label = 'Jumlah' }) {
  return (
    <div className={`stepper ${disabled ? 'disabled' : ''}`} role="group" aria-label={label}>
      <button type="button" aria-label="Kurangi" disabled={disabled || value <= min} onClick={() => onChange(value - 1)}>
        <Icon name="minus" size={16} />
      </button>
      <span aria-live="polite">{value}</span>
      <button type="button" aria-label="Tambah" disabled={disabled || value >= max} onClick={() => onChange(value + 1)}>
        <Icon name="plus" size={16} />
      </button>
    </div>
  )
}

// ---------- Kartu produk ----------
export function AddButton({ item }) {
  const { user, isSeller } = useAuth()
  const { refresh } = useShop()
  const toast = useToast()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const stok = item.stok ?? 1
  const own = user && (user.userId === item.userId || user.userId === item.sellerId)
  if (own || (user && isSeller) || stok <= 0) return null
  return (
    <button
      type="button"
      className="add-btn"
      disabled={busy}
      onClick={async (e) => {
        e.preventDefault()
        e.stopPropagation()
        if (!user) return navigate('/masuk')
        setBusy(true)
        try {
          await api.tambahKeranjang(item.barangId, 1)
          await refresh()
          toast(`${item.namaBarang} masuk keranjang`)
        } catch (err) {
          toast(err.message, 'err')
        } finally {
          setBusy(false)
        }
      }}
    >
      {busy ? <Spinner /> : <><Icon name="plus" size={16} /> Tambah</>}
    </button>
  )
}

export function ProductCard({ item }) {
  const stok = item.stok ?? 1
  const status = String(item.statusBarang || '').toUpperCase()
  const diskon = persenDiskon(item)
  return (
    <Link to={`/barang/${item.barangId}`} className="pcard">
      <div className="pcard-img">
        <BarangImage src={item.barangImg} alt={item.namaBarang} tipe={item.tipeBarang} />
        {status === 'TERJUAL' || stok <= 0 ? (
          <span className="pcard-flag dim">Habis</span>
        ) : diskon > 0 ? (
          <span className="pcard-flag sale">Hemat {diskon}%</span>
        ) : null}
        <HeartButton barangId={item.barangId} className="float-right" size={18} />
      </div>
      <AddButton item={item} />
      <div className="pcard-body">
        <div className="pcard-price">
          {diskon > 0 ? (
            <>
              <span className="now"><small>Sekarang</small>{formatRupiah(hargaEfektif(item))}</span>
              <span className="strike">{formatRupiah(item.hargaBarang)}</span>
            </>
          ) : (
            <span className="reg">{formatRupiah(item.hargaBarang)}</span>
          )}
        </div>
        <span className="pcard-title">{item.namaBarang}</span>
        <span className="pcard-meta">
          {item.namaSeller ? `${item.namaSeller} · ` : ''}
          {item.kota || tipeLabel(item.tipeBarang)}
        </span>
        {stok >= 2 && stok <= 3 && <span className="pcard-stock">Tinggal {stok} lagi</span>}
      </div>
    </Link>
  )
}

// Baris produk yang bisa digeser ke samping, dengan tombol panah.
export function ProductRow({ title, subtitle, items, moreTo }) {
  const ref = useRef(null)
  const geser = (dir) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: 'smooth' })
  if (!items?.length) return null
  return (
    <section className="prow">
      <div className="prow-head">
        <div>
          <h2>{title}</h2>
          {subtitle && <p className="muted small">{subtitle}</p>}
        </div>
        {moreTo && (
          <Link to={moreTo} className="prow-more">
            Lihat semua
          </Link>
        )}
      </div>
      <div className="prow-wrap">
        <button type="button" className="prow-arrow left" aria-label="Geser ke kiri" onClick={() => geser(-1)}>
          <Icon name="back" size={20} />
        </button>
        <div className="prow-track" ref={ref}>
          {items.map((it) => (
            <ProductCard key={it.barangId} item={it} />
          ))}
        </div>
        <button type="button" className="prow-arrow right" aria-label="Geser ke kanan" onClick={() => geser(1)}>
          <Icon name="arrow" size={20} />
        </button>
      </div>
    </section>
  )
}

export function CardSkeleton({ count = 8 }) {
  return Array.from({ length: count }, (_, i) => <div key={i} className="skeleton" style={{ aspectRatio: '3/3.3' }} />)
}

export function Empty({ title, children, action }) {
  return (
    <div className="empty">
      <div style={{ width: 120, height: 96, margin: '0 auto', borderRadius: 16, overflow: 'hidden' }}>
        <GuitarArt bg="#f7e8cc" body="#e3c48d" />
      </div>
      <h3>{title}</h3>
      <p>{children}</p>
      {action}
    </div>
  )
}

// ---------- Modal ----------
export function Modal({ open, onClose, children, label }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    ref.current?.querySelector('input,button')?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={label} ref={ref}>
        {children}
      </div>
    </div>
  )
}

export function Spinner() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ animation: 'spin 0.8s linear infinite' }}>
      <style>{'@keyframes spin{to{transform:rotate(360deg)}}'}</style>
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2.5" opacity=".25" />
      <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}
