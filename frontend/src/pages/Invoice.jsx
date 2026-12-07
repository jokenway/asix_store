import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Icon from '../components/Icon'
import Logo from '../components/Logo'
import { StatusPesanan } from '../components/Pesanan'
import { Empty } from '../components/ui'
import { api } from '../lib/api'
import { METODE_BAYAR, formatRupiah, formatTanggal } from '../lib/format'

/** Struk pesanan: tampilan bersih yang enak dibaca dan rapi saat dicetak atau disimpan PDF. */
export default function Invoice() {
  const { id } = useParams()
  const [p, setP] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .pesanan(id)
      .then(({ data }) => setP(data))
      .catch((e) => setError(e.message))
  }, [id])

  if (error) return <div className="container section"><Empty title="Struk tidak bisa dimuat">{error}</Empty></div>
  if (!p) return <div className="container section"><div className="skeleton" style={{ height: 400 }} /></div>

  const bayar = [METODE_BAYAR[p.metodeBayar], p.bank, p.kartuAkhir ? `•••• ${p.kartuAkhir}` : null]
    .filter(Boolean)
    .join(' · ')

  return (
    <div className="container" style={{ paddingBottom: 64, maxWidth: 760 }}>
      <div className="row between wrap gap-8 no-print" style={{ marginBottom: 12 }}>
        <Link to={`/pesanan/${p.pesananId}`} className="back" style={{ margin: 0 }}>
          <Icon name="back" size={18} /> Rincian pesanan
        </Link>
        <button className="btn btn-primary btn-sm" onClick={() => window.print()}>
          <Icon name="receipt" size={16} /> Cetak atau simpan PDF
        </button>
      </div>

      <article className="struk">
        <header className="struk-head">
          <Logo />
          <div className="struk-kode">
            <b>{p.kode}</b>
            <span className="small muted">{formatTanggal(p.createdAt)}</span>
            <StatusPesanan status={p.status} />
          </div>
        </header>

        <div className="struk-pihak">
          <div>
            <div className="small muted">Penjual</div>
            <b>{p.namaSeller}</b>
          </div>
          <div>
            <div className="small muted">Pembeli</div>
            <b>{p.buyer.nama}</b>
            <div className="small">{p.alamat}</div>
          </div>
        </div>

        <table className="struk-tabel">
          <thead>
            <tr>
              <th>Barang</th>
              <th className="angka">Harga</th>
              <th className="angka">Jumlah</th>
              <th className="angka">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {p.items.map((i) => (
              <tr key={i.pesananItemId}>
                <td>
                  {i.namaBarang}
                  {i.dariTawaran && <span className="small muted"> · harga hasil tawar</span>}
                </td>
                <td className="angka">{formatRupiah(i.hargaSatuan)}</td>
                <td className="angka">{i.jumlah}</td>
                <td className="angka">{formatRupiah(i.subtotal)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={3}>Total</td>
              <td className="angka">{formatRupiah(p.total)}</td>
            </tr>
          </tfoot>
        </table>

        <dl className="specs">
          <dt>Pembayaran</dt>
          <dd>{bayar}</dd>
          {p.dibayarAt && (
            <>
              <dt>Dibayar</dt>
              <dd>{formatTanggal(p.dibayarAt)}</dd>
            </>
          )}
          {p.kurir && (
            <>
              <dt>Pengiriman</dt>
              <dd>
                {p.kurir}
                {p.resi ? ` · resi ${p.resi}` : ''}
              </dd>
            </>
          )}
          {p.selesaiAt && (
            <>
              <dt>Diterima</dt>
              <dd>{formatTanggal(p.selesaiAt)}</dd>
            </>
          )}
          {p.catatan && (
            <>
              <dt>Catatan</dt>
              <dd>{p.catatan}</dd>
            </>
          )}
        </dl>

        <p className="struk-kaki">
          Struk ini dibuat otomatis oleh Asix Store dan sah tanpa tanda tangan. Pembayaran di aplikasi ini
          adalah simulasi — tidak ada uang sungguhan yang berpindah.
        </p>
      </article>
    </div>
  )
}
