import { useState } from 'react'
import Icon from './Icon'
import { Spinner } from './ui'
import { LANGKAH_PESANAN, STATUS_PESANAN, formatTanggal, tahapPesanan } from '../lib/format'

export function StatusPesanan({ status }) {
  const [label, cls] = STATUS_PESANAN[status] || [status, 'dim']
  return <span className={`badge ${cls}`}>{label}</span>
}

/**
 * Garis waktu perjalanan pesanan. Langkah yang sudah lewat ditandai penuh,
 * langkah berjalan diberi sorotan, sisanya pudar.
 */
export function GarisWaktu({ pesanan }) {
  const tahap = tahapPesanan(pesanan.status)
  if (tahap < 0) {
    return (
      <div className="timeline batal">
        <div className="timeline-step done">
          <span className="timeline-dot"><Icon name="x" size={14} /></span>
          <div>
            <b>Pesanan dibatalkan</b>
            {pesanan.alasanBatal && <div className="small muted">Alasan: {pesanan.alasanBatal}</div>}
            <div className="small muted">Stok barang sudah dikembalikan ke penjual.</div>
          </div>
        </div>
      </div>
    )
  }
  const mulai = tahapPesanan('DIBAYAR')
  return (
    <ol className="timeline">
      {LANGKAH_PESANAN.map((l) => {
        const posisi = tahapPesanan(l.status)
        const lewat = tahap >= posisi
        const sekarang = tahap === posisi
        const tanggal = pesanan[l.kunci]
        // COD belum punya tanggal bayar, tapi langkahnya tetap terhitung selesai.
        const tampilTanggal = tanggal ? formatTanggal(tanggal) : lewat && posisi === mulai ? 'Bayar di tempat' : null
        return (
          <li key={l.status} className={`timeline-step${lewat ? ' done' : ''}${sekarang ? ' now' : ''}`}>
            <span className="timeline-dot">
              <Icon name={lewat ? l.ikon : 'clock'} size={14} />
            </span>
            <div>
              <b>{l.judul}</b>
              {tampilTanggal && <div className="small muted">{tampilTanggal}</div>}
              {sekarang && l.status === 'DIKIRIM' && pesanan.kurir && (
                <div className="small">
                  {pesanan.kurir}
                  {pesanan.resi ? ` · resi ${pesanan.resi}` : ''}
                </div>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

/** Deretan bintang. Beri `onPilih` untuk menjadikannya kolom isian. */
export function Bintang({ nilai = 0, onPilih, size = 18 }) {
  const [hover, setHover] = useState(0)
  const aktif = hover || nilai
  const bintang = [1, 2, 3, 4, 5]
  if (!onPilih) {
    return (
      <span className="bintang" aria-label={`${nilai} dari 5 bintang`}>
        {bintang.map((n) => (
          <Icon key={n} name="star" size={size} className={n <= Math.round(nilai) ? 'isi' : ''} />
        ))}
      </span>
    )
  }
  return (
    <span className="bintang pilih" onMouseLeave={() => setHover(0)}>
      {bintang.map((n) => (
        <button
          key={n}
          type="button"
          aria-label={`Beri ${n} bintang`}
          aria-pressed={n === nilai}
          onMouseEnter={() => setHover(n)}
          onFocus={() => setHover(n)}
          onClick={() => onPilih(n)}
        >
          <Icon name="star" size={size + 6} className={n <= aktif ? 'isi' : ''} />
        </button>
      ))}
    </span>
  )
}

/** Form ulasan untuk satu baris barang di pesanan yang sudah selesai. */
export function FormUlasan({ item, onKirim }) {
  const [bintang, setBintang] = useState(0)
  const [komentar, setKomentar] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function kirim(e) {
    e.preventDefault()
    if (!bintang) {
      setError('Pilih bintangnya dulu.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await onKirim(item.pesananItemId, bintang, komentar.trim())
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="ulasan-form stack gap-8" onSubmit={kirim}>
      <div className="row gap-8 wrap" style={{ alignItems: 'center' }}>
        <span className="small muted">Bagaimana barangnya?</span>
        <Bintang nilai={bintang} onPilih={setBintang} />
      </div>
      <textarea
        rows={2}
        maxLength={1000}
        placeholder="Ceritakan kondisi barang dan pelayanan penjual (opsional)"
        value={komentar}
        onChange={(e) => setKomentar(e.target.value)}
      />
      {error && <p className="small error-text">{error}</p>}
      <div className="row gap-8">
        <button className="btn btn-primary btn-sm" disabled={busy}>
          {busy ? <Spinner /> : 'Kirim ulasan'}
        </button>
      </div>
    </form>
  )
}
