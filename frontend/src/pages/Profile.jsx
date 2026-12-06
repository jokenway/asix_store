import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../components/Icon'
import { Avatar, Modal, Spinner, useToast } from '../components/ui'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { base64ToFile } from '../lib/format'

export default function Profile() {
  const { user, isSeller, reloadUser, reloadSession } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const fileRef = useRef(null)
  const [form, setForm] = useState({ nama: '', kota: '', alamat: '', noTelepon: '' })
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [askSeller, setAskSeller] = useState(false)
  const [sellerBusy, setSellerBusy] = useState(false)

  useEffect(() => {
    setForm({
      nama: user.nama || '',
      kota: user.kota || '',
      alamat: user.alamat || '',
      noTelepon: user.noTelepon ? `0${String(user.noTelepon).replace(/^0+/, '')}` : '',
    })
  }, [user])

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    setErrors((er) => ({ ...er, [k]: '', form: '' }))
  }

  const lengkap = Boolean(user.kota && user.alamat && user.noTelepon)

  async function submit(e) {
    e.preventDefault()
    const er = {}
    if (form.nama.trim().length < 2) er.nama = 'Masukkan nama lengkap.'
    if (!form.kota.trim()) er.kota = 'Masukkan kota.'
    const tel = form.noTelepon.replace(/\D/g, '')
    if (tel.length < 9 || tel.length > 14) er.noTelepon = 'Masukkan nomor HP yang valid, contoh 081234567890.'
    if (Object.keys(er).length) return setErrors(er)

    const fd = new FormData()
    fd.append('nama', form.nama.trim())
    fd.append('kota', form.kota.trim())
    fd.append('alamat', form.alamat.trim())
    fd.append('noTelepon', String(Number(tel)))
    // Backend mewajibkan field img; kirim ulang foto lama bila tidak diganti.
    fd.append('img', file || base64ToFile(user.img, 'profil'))
    setBusy(true)
    try {
      await api.updateProfile(user.userId, fd)
      await reloadUser()
      setFile(null)
      toast('Profil disimpan')
    } catch (err) {
      setErrors({ form: err.message })
    } finally {
      setBusy(false)
    }
  }

  async function becomeSeller() {
    setSellerBusy(true)
    try {
      await api.becomeSeller(user.userId)
      await reloadSession()
      toast('Kamu sekarang penjual. Yuk pasang barang pertama!')
      navigate('/jual')
    } catch (err) {
      toast(err.message, 'err')
    } finally {
      setSellerBusy(false)
      setAskSeller(false)
    }
  }

  return (
    <div className="container">
      <div className="page-head">
        <div>
          <h1>Profil saya</h1>
          <p className="muted">Info ini terlihat oleh pembeli atau penjual yang bertransaksi denganmu.</p>
        </div>
      </div>
      <div className="profile">
        <div className="stack gap-16">
          <div className="panel stack gap-12" style={{ alignItems: 'center', textAlign: 'center' }}>
            <button type="button" onClick={() => fileRef.current?.click()} style={{ border: 0, background: 'none', cursor: 'pointer', position: 'relative', padding: 0 }} aria-label="Ganti foto profil">
              {preview ? <span className="avatar xl"><img src={preview} alt="" /></span> : <Avatar name={user.nama} img={user.img} size="xl" />}
              <span className="icon-btn" style={{ position: 'absolute', right: -4, bottom: -4, background: 'var(--wood-dark)', color: 'var(--cream)', width: 32, height: 32 }}>
                <Icon name="edit" size={16} />
              </span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (!f) return
                if (f.size > 2 * 1024 * 1024) return toast('Foto maksimal 2 MB', 'err')
                setFile(f)
                setPreview(URL.createObjectURL(f))
              }}
            />
            <div>
              <div style={{ fontWeight: 600, fontSize: 17 }}>{user.nama}</div>
              <div className="small muted">{user.email}</div>
            </div>
            <span className="badge">{isSeller ? 'Penjual' : 'Pembeli'}</span>
          </div>

          {!isSeller && (
            <div className="seller-cta">
              <h3>Punya gitar nganggur?</h3>
              <p>Beralih ke akun penjual untuk memasang hingga 4 barang sekaligus.</p>
              <button className="btn btn-primary btn-sm" onClick={() => (lengkap ? setAskSeller(true) : toast('Lengkapi kota, alamat, dan nomor HP dulu', 'err'))}>
                Jadi penjual
              </button>
            </div>
          )}
        </div>

        <form className="panel" onSubmit={submit} noValidate style={{ marginBottom: 64 }}>
          {!lengkap && (
            <div className="notice" style={{ marginBottom: 18 }}>
              <Icon name="info" size={18} /> Lengkapi kota, alamat, dan nomor HP agar penjual atau pembeli bisa menghubungimu.
            </div>
          )}
          {errors.form && <div className="notice err" style={{ marginBottom: 16 }}>{errors.form}</div>}
          <div className="field">
            <label htmlFor="nama">Nama lengkap</label>
            <input id="nama" className={`input ${errors.nama ? 'invalid' : ''}`} value={form.nama} onChange={set('nama')} autoComplete="name" />
            {errors.nama && <span className="error-text">{errors.nama}</span>}
          </div>
          <div className="two">
            <div className="field">
              <label htmlFor="kota">Kota</label>
              <input id="kota" className={`input ${errors.kota ? 'invalid' : ''}`} placeholder="Bandung" value={form.kota} onChange={set('kota')} autoComplete="address-level2" />
              {errors.kota && <span className="error-text">{errors.kota}</span>}
            </div>
            <div className="field">
              <label htmlFor="tel">Nomor HP</label>
              <input id="tel" className={`input ${errors.noTelepon ? 'invalid' : ''}`} inputMode="tel" placeholder="081234567890" value={form.noTelepon} onChange={set('noTelepon')} autoComplete="tel" />
              {errors.noTelepon && <span className="error-text">{errors.noTelepon}</span>}
            </div>
          </div>
          <div className="field">
            <label htmlFor="alamat">Alamat</label>
            <textarea id="alamat" className="textarea" style={{ minHeight: 90 }} placeholder="Jl. Braga No. 12" value={form.alamat} onChange={set('alamat')} autoComplete="street-address" />
          </div>
          <button className="btn btn-primary" disabled={busy}>{busy ? <Spinner /> : 'Simpan profil'}</button>
        </form>
      </div>

      <Modal open={askSeller} onClose={() => setAskSeller(false)} label="Jadi penjual">
        <h2>Beralih jadi penjual?</h2>
        <p className="muted" style={{ margin: '8px 0 22px' }}>
          Akunmu akan diubah menjadi akun penjual. Akun penjual bisa memasang barang, tetapi tidak bisa menawar barang orang lain.
        </p>
        <div className="row gap-8">
          <button className="btn btn-ghost" onClick={() => setAskSeller(false)}>Batal</button>
          <button className="btn btn-primary" style={{ flex: 1 }} disabled={sellerBusy} onClick={becomeSeller}>
            {sellerBusy ? <Spinner /> : 'Ya, jadi penjual'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
