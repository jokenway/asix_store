import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../components/Icon'
import { Empty, useToast } from '../components/ui'
import { api } from '../lib/api'
import { useShop } from '../lib/shop'
import { formatTanggal } from '../lib/format'

const ICON = {
  TAWARAN_MASUK: 'tag',
  TAWARAN_DITERIMA: 'check',
  TAWARAN_DITOLAK: 'x',
  TAWARAN_DIBATALKAN: 'x',
  HARGA_BALIK: 'repeat',
  HARGA_BALIK_DITERIMA: 'check',
  HARGA_BALIK_DITOLAK: 'x',
  STOK_HABIS: 'info',
  PESANAN: 'receipt',
}

export default function Notifications() {
  const [list, setList] = useState(null)
  const [error, setError] = useState('')
  const { refresh } = useShop()
  const toast = useToast()
  const navigate = useNavigate()

  const load = () =>
    api
      .notifikasi()
      .then(({ data }) => setList(Array.isArray(data) ? data : []))
      .catch((e) => setError(e.message))

  useEffect(() => {
    load()
  }, [])

  async function buka(n) {
    if (!n.dibaca) {
      api.bacaNotifikasi(n.id).then(refresh).catch(() => {})
    }
    if (n.tautan) navigate(n.tautan)
    else setList((l) => l.map((x) => (x.id === n.id ? { ...x, dibaca: true } : x)))
  }

  async function bacaSemua() {
    try {
      await api.bacaSemuaNotifikasi()
      setList((l) => l.map((x) => ({ ...x, dibaca: true })))
      refresh()
    } catch (e) {
      toast(e.message, 'err')
    }
  }

  const belum = (list || []).filter((n) => !n.dibaca).length

  return (
    <div className="container" style={{ paddingBottom: 64, maxWidth: 760 }}>
      <div className="page-head">
        <div>
          <h1>Notifikasi</h1>
          <p className="muted">{belum ? `${belum} belum dibaca` : 'Semua sudah dibaca'}</p>
        </div>
        {belum > 0 && (
          <button className="btn btn-ghost btn-sm" onClick={bacaSemua}>
            <Icon name="check" size={16} /> Tandai semua dibaca
          </button>
        )}
      </div>
      {error ? (
        <Empty title="Notifikasi tidak bisa dimuat">{error}</Empty>
      ) : !list ? (
        <div className="skeleton" style={{ height: 240 }} />
      ) : list.length === 0 ? (
        <Empty title="Belum ada notifikasi">Kabar soal tawaran dan pesanan akan muncul di sini.</Empty>
      ) : (
        <div className="notif-list">
          {list.map((n) => (
            <button key={n.id} className={`notif ${n.dibaca ? '' : 'unread'}`} onClick={() => buka(n)}>
              <span className="n-icon">
                <Icon name={ICON[n.tipe] || 'bell'} size={18} />
              </span>
              <span className="stack gap-4">
                <strong style={{ fontSize: 15 }}>{n.judul}</strong>
                <span className="small" style={{ color: 'var(--ink-soft)' }}>{n.pesan}</span>
                <span className="small muted">{formatTanggal(n.createdAt)}</span>
              </span>
              {!n.dibaca ? <span className="n-dot" aria-label="Belum dibaca" /> : <span />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
