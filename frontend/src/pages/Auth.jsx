import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Logo from '../components/Logo'
import { Spinner, useToast } from '../components/ui'
import { DEMO, api } from '../lib/api'
import { useAuth } from '../lib/auth'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function AuthArt({ title, text }) {
  return (
    <aside className="auth-art">
      <Logo height={240} className="auth-logo" />
      <div className="stack gap-12">
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
    </aside>
  )
}

function Field({ id, label, error, ...props }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} className={`input ${error ? 'invalid' : ''}`} aria-invalid={!!error} {...props} />
      {error && <span className="error-text">{error}</span>}
    </div>
  )
}

export function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const toast = useToast()
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    setErrors((er) => ({ ...er, [k]: '', form: '' }))
  }

  async function submit(e) {
    e.preventDefault()
    const er = {}
    if (!EMAIL_RE.test(form.email)) er.email = 'Masukkan email yang valid.'
    if (!form.password) er.password = 'Masukkan password.'
    if (Object.keys(er).length) return setErrors(er)
    setBusy(true)
    try {
      const user = await login(form.email.trim(), form.password)
      toast(`Selamat datang, ${user?.nama?.split(' ')[0] || 'kembali'}`)
      navigate(location.state?.from || '/', { replace: true })
    } catch (err) {
      setErrors({ form: err.status === 401 || err.status === 403 ? 'Email atau password salah.' : err.message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-wrap">
      <AuthArt title="Selamat datang kembali" text="Lanjutkan berburu gitar impian atau cek tawaran yang masuk ke tokomu." />
      <div className="auth-form">
        <form onSubmit={submit} noValidate>
          <h1>Masuk</h1>
          <p className="muted" style={{ marginBottom: 26 }}>
            Belum punya akun? <Link to="/daftar" style={{ color: 'var(--wood-dark)', fontWeight: 600 }}>Daftar gratis</Link>
          </p>
          {errors.form && <div className="notice err" style={{ marginBottom: 16 }}>{errors.form}</div>}
          {DEMO && (
            <div className="notice" style={{ marginBottom: 16, display: 'block' }}>
              Akun demo: <b>pembeli@asix.test</b> atau <b>penjual@asix.test</b>, password <b>asix123</b>.
            </div>
          )}
          <Field id="email" label="Email" type="email" autoComplete="email" placeholder="nama@email.com" value={form.email} onChange={set('email')} error={errors.email} />
          <Field id="password" label="Password" type="password" autoComplete="current-password" value={form.password} onChange={set('password')} error={errors.password} />
          <button className="btn btn-primary btn-block" disabled={busy} style={{ marginTop: 8 }}>
            {busy ? <Spinner /> : 'Masuk'}
          </button>
        </form>
      </div>
    </div>
  )
}

export function Register() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState({ nama: '', email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    setErrors((er) => ({ ...er, [k]: '', form: '' }))
  }

  async function submit(e) {
    e.preventDefault()
    const er = {}
    if (form.nama.trim().length < 2) er.nama = 'Masukkan nama lengkap.'
    if (!EMAIL_RE.test(form.email)) er.email = 'Masukkan email yang valid.'
    if (form.password.length < 6) er.password = 'Password minimal 6 karakter.'
    if (Object.keys(er).length) return setErrors(er)
    setBusy(true)
    try {
      await api.register({ nama: form.nama.trim(), email: form.email.trim(), password: form.password })
      await login(form.email.trim(), form.password)
      toast('Akun dibuat. Lengkapi profilmu dulu ya.')
      navigate('/profil', { replace: true })
    } catch (err) {
      setErrors({ form: /terdaftar/i.test(err.message) ? 'Email ini sudah terdaftar. Coba masuk.' : err.message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-wrap">
      <AuthArt title="Gabung dengan komunitas gitaris" text="Beli dengan harga yang kamu tawar, atau jual gitar yang sudah lama tersimpan." />
      <div className="auth-form">
        <form onSubmit={submit} noValidate>
          <h1>Daftar</h1>
          <p className="muted" style={{ marginBottom: 26 }}>
            Sudah punya akun? <Link to="/masuk" style={{ color: 'var(--wood-dark)', fontWeight: 600 }}>Masuk</Link>
          </p>
          {errors.form && <div className="notice err" style={{ marginBottom: 16 }}>{errors.form}</div>}
          {DEMO && <div className="notice" style={{ marginBottom: 16 }}>Mode demo: akun hanya tersimpan di browser ini. Jangan pakai password asli.</div>}
          <Field id="nama" label="Nama lengkap" autoComplete="name" placeholder="Andi Pratama" value={form.nama} onChange={set('nama')} error={errors.nama} />
          <Field id="email" label="Email" type="email" autoComplete="email" placeholder="nama@email.com" value={form.email} onChange={set('email')} error={errors.email} />
          <Field id="password" label="Password" type="password" autoComplete="new-password" placeholder="Minimal 6 karakter" value={form.password} onChange={set('password')} error={errors.password} />
          <button className="btn btn-primary btn-block" disabled={busy} style={{ marginTop: 8 }}>
            {busy ? <Spinner /> : 'Buat akun'}
          </button>
          <p className="hint" style={{ marginTop: 14 }}>
            Akun baru terdaftar sebagai pembeli. Kamu bisa beralih jadi penjual dari halaman profil.
          </p>
        </form>
      </div>
    </div>
  )
}
