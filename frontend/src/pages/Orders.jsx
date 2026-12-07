import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Icon from '../components/Icon'
import { Bintang, FormUlasan, GarisWaktu, StatusPesanan } from '../components/Pesanan'
import { BarangImage, Empty, Modal, Spinner, useToast } from '../components/ui'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { METODE_BAYAR, formatRupiah, formatTanggal } from '../lib/format'

export function OrderList() {
  const [list, setList] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    api
      .pesananSaya()
      .then(({ data }) => setList(Array.isArray(data) ? data : []))
      .catch((e) => setError(e.message))
  }, [])
  return (
    <div className="container" style={{ paddingBottom: 64 }}>
      <div className="page-head">
        <div>
          <h1>Pesanan saya</h1>
          <p className="muted">Riwayat pembelian, pembayaran, dan pengiriman.</p>
        </div>
      </div>
      {error ? (
        <Empty title="Pesanan tidak bisa dimuat">{error}</Empty>
      ) : !list ? (
        <div className="list">{[0, 1].map((i) => <div key={i} className="skeleton" style={{ height: 100 }} />)}</div>
      ) : list.length === 0 ? (
        <Empty title="Belum ada pesanan" action={<Link to="/" className="btn btn-primary">Mulai belanja</Link>}>
          Pesanan yang kamu buat dari keranjang akan muncul di sini.
        </Empty>
      ) : (
        <div className="list">
          {list.map((p) => (
            <Link to={`/pesanan/${p.pesananId}`} className="item" key={p.pesananId}>
              <div className="item-img">
                <BarangImage src={p.itemPertama?.img} alt="" />
              </div>
              <div className="stack gap-4">
                <span className="item-title">
                  {p.itemPertama?.namaBarang}
                  {p.jumlahBarang > (p.itemPertama?.jumlah || 0) ? ' dan lainnya' : ''}
                </span>
                <span className="small muted">
                  {p.kode} · {p.namaSeller} · {formatTanggal(p.createdAt)} · {METODE_BAYAR[p.metodeBayar]}
                </span>
                <span style={{ fontWeight: 600, color: 'var(--wood-dark)' }}>{formatRupiah(p.total)}</span>
              </div>
              <StatusPesanan status={p.status} />
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

function Countdown({ until }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const ms = Math.max(0, new Date(until).getTime() - now)
  const h = Math.floor(ms / 3600000)
  const m = Math.floor((ms % 3600000) / 60000)
  const s = Math.floor((ms % 60000) / 1000)
  const pad = (n) => String(n).padStart(2, '0')
  return <b>{ms ? `${pad(h)}:${pad(m)}:${pad(s)}` : 'waktu habis'}</b>
}

const HERO = {
  MENUNGGU_PEMBAYARAN: ['wait', 'clock', 'Selesaikan pembayaran', 'Bayar sebelum batas waktu berakhir. Stok sudah disisihkan untukmu.'],
  DIBAYAR: ['ok', 'check', 'Pembayaran berhasil', 'Menunggu penjual mengonfirmasi pesananmu.'],
  BAYAR_DI_TEMPAT: ['wait', 'cash', 'Bayar saat barang diterima', 'Siapkan uang tunai sebesar total pesanan.'],
  DIKONFIRMASI: ['ok', 'check', 'Pesanan dikonfirmasi', 'Penjual sedang menyiapkan barangmu.'],
  DISIAPKAN: ['ok', 'box', 'Barang sudah disiapkan', 'Pesananmu siap diserahkan ke jasa kirim.'],
  DIKIRIM: ['ok', 'truck', 'Pesanan dalam perjalanan', 'Konfirmasi kalau barangnya sudah sampai.'],
  SELESAI: ['ok', 'check', 'Pesanan selesai', 'Terima kasih sudah berbelanja. Ceritakan pengalamanmu lewat ulasan.'],
  DIBATALKAN: ['dim', 'x', 'Pesanan dibatalkan', 'Stok barang sudah dikembalikan ke penjual.'],
}

export function OrderDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const toast = useToast()
  const [p, setP] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  const [askBatal, setAskBatal] = useState(false)
  const [alasan, setAlasan] = useState('')

  useEffect(() => {
    api
      .pesanan(id)
      .then(({ data }) => setP(data))
      .catch((e) => setError(e.message))
  }, [id])

  async function aksi(jenis) {
    setBusy(jenis)
    try {
      const panggil = {
        bayar: () => api.bayarPesanan(id),
        batal: () => api.batalPesanan(id, alasan),
        terima: () => api.terimaPesanan(id),
      }[jenis]
      const { data } = await panggil()
      setP(data)
      toast(
        {
          bayar: 'Pembayaran diterima',
          batal: 'Pesanan dibatalkan, stok dikembalikan',
          terima: 'Pesanan selesai. Terima kasih!',
        }[jenis],
      )
    } catch (e) {
      toast(e.message, 'err')
    } finally {
      setBusy('')
      setAskBatal(false)
    }
  }

  async function kirimUlasan(pesananItemId, bintang, komentar) {
    await api.tulisUlasan(pesananItemId, bintang, komentar)
    const { data } = await api.pesanan(id)
    setP(data)
    toast('Ulasan terkirim. Terima kasih!')
  }

  async function salin(teks) {
    try {
      await navigator.clipboard.writeText(String(teks).replace(/\s/g, ''))
      toast('Disalin')
    } catch {
      toast('Tidak bisa menyalin otomatis', 'err')
    }
  }

  if (error) return <div className="container section"><Empty title="Pesanan tidak bisa dimuat">{error}</Empty></div>
  if (!p) return <div className="container section"><div className="skeleton" style={{ height: 300 }} /></div>

  const pembeli = p.buyer.userId === user.userId
  const [tone, ikon, judul, pesan] = HERO[p.status] || ['dim', 'info', p.status, '']
  const bisaBatal = ['MENUNGGU_PEMBAYARAN', 'BAYAR_DI_TEMPAT', 'DIBAYAR', 'DIKONFIRMASI', 'DISIAPKAN'].includes(p.status)

  return (
    <div className="container" style={{ paddingBottom: 64, maxWidth: 820 }}>
      <Link to={pembeli ? '/pesanan' : '/toko?tab=penjualan'} className="back">
        <Icon name="back" size={18} /> {pembeli ? 'Semua pesanan' : 'Penjualan'}
      </Link>
      <div className={`order-hero ${tone}`}>
        <span className="big-icon">
          <Icon name={ikon} size={28} />
        </span>
        <div>
          <h2>{judul}</h2>
          <p>{pesan}</p>
        </div>
      </div>

      {p.status === 'MENUNGGU_PEMBAYARAN' && (
        <section className="panel stack gap-12" style={{ marginBottom: 16 }}>
          <div className="row between wrap gap-8">
            <span className="muted">
              {p.metodeBayar === 'VIRTUAL_ACCOUNT'
                ? `Nomor virtual account ${p.bank}`
                : `Transfer ke rekening ${p.bank} a.n. PT Asix Store Indonesia`}
            </span>
            <span className="small muted">
              Sisa waktu <Countdown until={p.batasBayar} />
            </span>
          </div>
          <div className="va-box">
            <span className="va-number">
              {p.metodeBayar === 'VIRTUAL_ACCOUNT' ? String(p.kodeBayar).replace(/(\d{4})(?=\d)/g, '$1 ') : p.kodeBayar}
            </span>
            <button className="btn btn-outline btn-sm" onClick={() => salin(p.kodeBayar)}>
              <Icon name="copy" size={16} /> Salin
            </button>
          </div>
          <div className="row between wrap gap-8">
            <span className="muted">Jumlah yang harus dibayar</span>
            <span className="serif" style={{ fontSize: 24, fontWeight: 600, color: 'var(--wood-dark)' }}>
              {formatRupiah(p.total)}
            </span>
          </div>
          {pembeli && (
            <div className="row gap-8 wrap">
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => aksi('bayar')} disabled={!!busy}>
                {busy === 'bayar' ? <Spinner /> : 'Saya sudah bayar (simulasi)'}
              </button>
            </div>
          )}
          <p className="dummy-note" style={{ marginTop: 0 }}>
            <Icon name="info" size={14} /> Ini simulasi. Nomor di atas bukan rekening sungguhan; jangan transfer uang ke sana.
          </p>
        </section>
      )}

      <section className="panel stack gap-12" style={{ marginBottom: 16 }}>
        <h3 style={{ fontSize: 18 }}>Perjalanan pesanan</h3>
        <GarisWaktu pesanan={p} />
        {p.status === 'DIKIRIM' && (
          <div className="resi-box">
            <div>
              <div className="small muted">Jasa kirim</div>
              <b>{p.kurir}</b>
            </div>
            {p.resi && (
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="small muted">Nomor resi</div>
                <b className="resi-nomor">{p.resi}</b>
              </div>
            )}
            {p.resi && (
              <button className="btn btn-outline btn-sm" onClick={() => salin(p.resi)}>
                <Icon name="copy" size={16} /> Salin
              </button>
            )}
          </div>
        )}
        {pembeli && p.status === 'DIKIRIM' && (
          <button className="btn btn-primary" onClick={() => aksi('terima')} disabled={!!busy}>
            {busy === 'terima' ? <Spinner /> : 'Barang sudah saya terima'}
          </button>
        )}
        {pembeli && bisaBatal && (
          <button className="btn btn-danger btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => setAskBatal(true)}>
            Batalkan pesanan
          </button>
        )}
      </section>

      <section className="panel">
        <div className="row between wrap gap-8" style={{ marginBottom: 12 }}>
          <h3 style={{ fontSize: 20 }}>{p.kode}</h3>
          <div className="row gap-8">
            <Link to={`/pesanan/${p.pesananId}/struk`} className="btn btn-outline btn-sm">
              <Icon name="receipt" size={16} /> Struk
            </Link>
            <StatusPesanan status={p.status} />
          </div>
        </div>
        <div className="list" style={{ gap: 0 }}>
          {p.items.map((i) => (
            <div key={i.pesananItemId} className="order-line">
              <div className="row gap-12">
                <Link to={`/barang/${i.barangId}`} className="item-img" style={{ width: 64, height: 52 }}>
                  <BarangImage src={i.img} alt="" />
                </Link>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 500 }}>{i.namaBarang}</div>
                  <div className="small muted">
                    {i.jumlah} × {formatRupiah(i.hargaSatuan)} · {i.namaSeller}
                    {i.dariTawaran ? ' · harga tawar' : ''}
                  </div>
                </div>
                <span style={{ fontWeight: 500 }}>{formatRupiah(i.subtotal)}</span>
              </div>
              {i.ulasan && (
                <div className="ulasan-saya">
                  <Bintang nilai={i.ulasan.bintang} size={15} />
                  {i.ulasan.komentar && <span className="small">{i.ulasan.komentar}</span>}
                  <span className="small muted">Ulasanmu · {formatTanggal(i.ulasan.createdAt)}</span>
                </div>
              )}
              {i.bisaUlas && <FormUlasan item={i} onKirim={kirimUlasan} />}
            </div>
          ))}
        </div>
        <dl className="specs" style={{ marginTop: 16 }}>
          <dt>Tanggal</dt>
          <dd>{formatTanggal(p.createdAt)}</dd>
          <dt>Penjual</dt>
          <dd>{p.namaSeller}</dd>
          <dt>Pembayaran</dt>
          <dd>
            {METODE_BAYAR[p.metodeBayar]}
            {p.bank ? ` · ${p.bank}` : ''}
            {p.kartuAkhir ? ` · •••• ${p.kartuAkhir}` : ''}
          </dd>
          <dt>Pembeli</dt>
          <dd>{p.buyer.nama}</dd>
          <dt>Alamat</dt>
          <dd>{p.alamat}</dd>
          {p.catatan && (
            <>
              <dt>Catatan</dt>
              <dd>{p.catatan}</dd>
            </>
          )}
        </dl>
        <div className="summary-row summary-total" style={{ marginTop: 14 }}>
          <span>Total</span>
          <b>{formatRupiah(p.total)}</b>
        </div>
      </section>

      <Modal open={askBatal} onClose={() => setAskBatal(false)} label="Batalkan pesanan">
        <h2>Batalkan pesanan?</h2>
        <p className="muted" style={{ margin: '8px 0 14px' }}>
          Pesanan {p.kode} akan dibatalkan dan stok barang dikembalikan ke penjual. Ini tidak bisa diurungkan.
        </p>
        <label htmlFor="alasan-batal" className="small muted">Alasan (opsional)</label>
        <textarea
          id="alasan-batal"
          rows={2}
          maxLength={300}
          value={alasan}
          onChange={(e) => setAlasan(e.target.value)}
          placeholder="Misalnya: salah pilih ukuran"
          style={{ margin: '4px 0 18px' }}
        />
        <div className="row gap-8">
          <button className="btn btn-ghost" onClick={() => setAskBatal(false)}>Kembali</button>
          <button className="btn btn-danger" style={{ flex: 1 }} onClick={() => aksi('batal')} disabled={!!busy}>
            {busy === 'batal' ? <Spinner /> : 'Ya, batalkan'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
