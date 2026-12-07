import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Icon from '../components/Icon'
import { BarangImage, Empty, Spinner, useToast } from '../components/ui'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useShop } from '../lib/shop'
import { formatRupiah } from '../lib/format'
import { luhn, masaBerlakuValid } from '../lib/payment'
import { CHECKOUT_KEY } from './Cart'

const METODE = [
  { key: 'VIRTUAL_ACCOUNT', icon: 'va', title: 'Virtual account', desc: 'Bayar lewat m-banking atau ATM, dicek otomatis.' },
  { key: 'TRANSFER_BANK', icon: 'bank', title: 'Transfer bank', desc: 'Transfer manual ke rekening Asix Store.' },
  { key: 'KARTU', icon: 'card', title: 'Kartu kredit/debit', desc: 'Visa, Mastercard, JCB.' },
  { key: 'TUNAI', icon: 'cash', title: 'Tunai', desc: 'Bayar ke kurir atau saat bertemu penjual (COD).' },
]
const BANKS = ['BCA', 'BNI', 'BRI', 'MANDIRI']

function readIds(state) {
  if (state?.itemIds?.length) return state.itemIds
  try {
    return JSON.parse(sessionStorage.getItem(CHECKOUT_KEY)) || []
  } catch {
    return []
  }
}

export default function Checkout() {
  const { user } = useAuth()
  const { refresh } = useShop()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [ids] = useState(() => readIds(location.state))
  const [items, setItems] = useState(null)
  const [metode, setMetode] = useState('VIRTUAL_ACCOUNT')
  const [bank, setBank] = useState('BCA')
  const [alamat, setAlamat] = useState(() => [user.alamat, user.kota].filter(Boolean).join(', '))
  const [catatan, setCatatan] = useState('')
  const [kartu, setKartu] = useState({ nomor: '', nama: '', exp: '', cvv: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api
      .keranjang()
      .then(({ data }) => setItems((data || []).filter((i) => ids.includes(i.itemId))))
      .catch((e) => setErrors({ form: e.message }))
  }, [ids])

  const total = useMemo(() => (items || []).reduce((s, i) => s + i.hargaSatuan * i.jumlah, 0), [items])

  const setK = (k) => (e) => {
    let v = e.target.value
    if (k === 'nomor') v = v.replace(/\D/g, '').slice(0, 19).replace(/(.{4})/g, '$1 ').trim()
    if (k === 'exp') v = v.replace(/\D/g, '').slice(0, 4).replace(/^(\d{2})(\d)/, '$1/$2')
    if (k === 'cvv') v = v.replace(/\D/g, '').slice(0, 4)
    setKartu((s) => ({ ...s, [k]: v }))
    setErrors((er) => ({ ...er, [k]: '' }))
  }

  async function bayar(e) {
    e.preventDefault()
    const er = {}
    if (alamat.trim().length < 5) er.alamat = 'Isi alamat pengiriman lengkap.'
    const nomor = kartu.nomor.replace(/\s/g, '')
    if (metode === 'KARTU') {
      if (!luhn(nomor)) er.nomor = 'Nomor kartu tidak valid. Untuk simulasi, pakai 4111 1111 1111 1111.'
      if (kartu.nama.trim().length < 3) er.nama = 'Isi nama sesuai kartu.'
      if (!masaBerlakuValid(kartu.exp)) er.exp = 'Masa berlaku tidak valid.'
      if (kartu.cvv.length < 3) er.cvv = 'CVV 3–4 digit.'
    }
    if (Object.keys(er).length) return setErrors(er)
    setBusy(true)
    try {
      const { data } = await api.checkout({
        itemIds: items.map((i) => i.itemId),
        metodeBayar: metode,
        bank: ['VIRTUAL_ACCOUNT', 'TRANSFER_BANK'].includes(metode) ? bank : null,
        kartuAkhir: metode === 'KARTU' ? nomor.slice(-4) : null,
        alamat: alamat.trim(),
        catatan: catatan.trim(),
      })
      try {
        sessionStorage.removeItem(CHECKOUT_KEY)
      } catch {
        /* abaikan */
      }
      refresh()
      // Barang dari beberapa penjual dipecah jadi beberapa pesanan; arahkan ke daftar
      // supaya pembeli melihat semuanya, bukan cuma yang pertama.
      const banyak = (data.jumlahPesanan || 1) > 1
      toast(
        banyak
          ? `Pesanan dibuat dan dipecah jadi ${data.jumlahPesanan} pesanan, satu per penjual`
          : data.status === 'DIBAYAR'
            ? 'Pembayaran berhasil'
            : 'Pesanan dibuat',
      )
      navigate(banyak ? '/pesanan' : `/pesanan/${data.pesananId}`, { replace: true })
    } catch (err) {
      setErrors({ form: err.message })
    } finally {
      setBusy(false)
    }
  }

  if (items && items.length === 0)
    return (
      <div className="container section">
        <Empty title="Tidak ada barang untuk dibayar" action={<Link to="/keranjang" className="btn btn-primary">Ke keranjang</Link>}>
          Pilih barang dari keranjang dulu.
        </Empty>
      </div>
    )

  return (
    <div className="container">
      <Link to="/keranjang" className="back">
        <Icon name="back" size={18} /> Kembali ke keranjang
      </Link>
      <div className="page-head" style={{ paddingTop: 0 }}>
        <h1>Checkout</h1>
      </div>
      <form className="cart-layout" onSubmit={bayar} noValidate>
        <div className="stack gap-16">
          {errors.form && <div className="notice err">{errors.form}</div>}
          <section className="panel">
            <h3 style={{ fontSize: 20, marginBottom: 12 }}>Alamat pengiriman</h3>
            <div className="field">
              <label htmlFor="alamat">Alamat lengkap</label>
              <textarea
                id="alamat"
                className={`textarea ${errors.alamat ? 'invalid' : ''}`}
                style={{ minHeight: 80 }}
                value={alamat}
                onChange={(e) => {
                  setAlamat(e.target.value)
                  setErrors((er) => ({ ...er, alamat: '' }))
                }}
                placeholder="Jl. Braga No. 12, Bandung"
              />
              {errors.alamat && <span className="error-text">{errors.alamat}</span>}
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="catatan">Catatan untuk penjual (opsional)</label>
              <input id="catatan" className="input" value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Tolong dibungkus bubble wrap" />
            </div>
          </section>

          <section className="panel">
            <h3 style={{ fontSize: 20, marginBottom: 12 }}>Metode pembayaran</h3>
            <div className="pay-options" role="radiogroup" aria-label="Metode pembayaran">
              {METODE.map((m) => (
                <div key={m.key}>
                  <button type="button" role="radio" aria-checked={metode === m.key} className={`pay-option ${metode === m.key ? 'on' : ''}`} onClick={() => setMetode(m.key)}>
                    <span className="pay-icon">
                      <Icon name={m.icon} size={22} />
                    </span>
                    <span className="stack">
                      <strong>{m.title}</strong>
                      <span className="small muted">{m.desc}</span>
                    </span>
                    <span className="radio" />
                  </button>
                  {metode === m.key && ['VIRTUAL_ACCOUNT', 'TRANSFER_BANK'].includes(m.key) && (
                    <div className="pay-detail" style={{ marginTop: 10 }}>
                      <div className="bank-chips">
                        {BANKS.map((b) => (
                          <button type="button" key={b} className={`chip ${bank === b ? 'on' : ''}`} onClick={() => setBank(b)}>
                            {b}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {metode === m.key && m.key === 'KARTU' && (
                    <div className="pay-detail panel" style={{ marginTop: 10, padding: 16 }}>
                      <div className="field">
                        <label htmlFor="cc">Nomor kartu</label>
                        <input id="cc" className={`input ${errors.nomor ? 'invalid' : ''}`} inputMode="numeric" autoComplete="off" placeholder="4111 1111 1111 1111" value={kartu.nomor} onChange={setK('nomor')} />
                        {errors.nomor && <span className="error-text">{errors.nomor}</span>}
                      </div>
                      <div className="field">
                        <label htmlFor="ccname">Nama di kartu</label>
                        <input id="ccname" className={`input ${errors.nama ? 'invalid' : ''}`} autoComplete="off" placeholder="ANDI PRATAMA" value={kartu.nama} onChange={setK('nama')} />
                        {errors.nama && <span className="error-text">{errors.nama}</span>}
                      </div>
                      <div className="two">
                        <div className="field" style={{ marginBottom: 0 }}>
                          <label htmlFor="ccexp">Berlaku sampai</label>
                          <input id="ccexp" className={`input ${errors.exp ? 'invalid' : ''}`} inputMode="numeric" autoComplete="off" placeholder="12/28" value={kartu.exp} onChange={setK('exp')} />
                          {errors.exp && <span className="error-text">{errors.exp}</span>}
                        </div>
                        <div className="field" style={{ marginBottom: 0 }}>
                          <label htmlFor="cvv">CVV</label>
                          <input id="cvv" className={`input ${errors.cvv ? 'invalid' : ''}`} inputMode="numeric" autoComplete="off" placeholder="123" value={kartu.cvv} onChange={setK('cvv')} />
                          {errors.cvv && <span className="error-text">{errors.cvv}</span>}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <p className="dummy-note">
              <Icon name="info" size={14} /> Mode simulasi: tidak ada uang sungguhan yang diproses. Jangan masukkan data kartu asli.
            </p>
          </section>
        </div>

        <aside className="panel summary">
          <h3 style={{ fontSize: 20, marginBottom: 10 }}>Pesananmu</h3>
          {!items ? (
            <div className="skeleton" style={{ height: 120 }} />
          ) : (
            <div className="stack gap-8" style={{ marginBottom: 8 }}>
              {items.map((i) => (
                <div key={i.itemId} className="row gap-12">
                  <div className="item-img" style={{ width: 52, height: 44 }}>
                    <BarangImage src={i.barang.barangImg} alt="" tipe={i.barang.tipeBarang} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 500, fontSize: 14 }}>{i.barang.namaBarang}</div>
                    <div className="small muted">
                      {i.jumlah} × {formatRupiah(i.hargaSatuan)}
                    </div>
                  </div>
                  <span style={{ fontSize: 14, fontWeight: 500 }}>{formatRupiah(i.jumlah * i.hargaSatuan)}</span>
                </div>
              ))}
            </div>
          )}
          <div className="summary-row">
            <span className="muted">Ongkos kirim</span>
            <span>Gratis</span>
          </div>
          <div className="summary-row summary-total">
            <span>Total bayar</span>
            <b>{formatRupiah(total)}</b>
          </div>
          <button className="btn btn-primary btn-block" style={{ marginTop: 14 }} disabled={busy || !items}>
            {busy ? <Spinner /> : metode === 'KARTU' ? `Bayar ${formatRupiah(total)}` : 'Buat pesanan'}
          </button>
        </aside>
      </form>
    </div>
  )
}
