import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import Icon from './Icon'
import Logo from './Logo'
import { Avatar } from './ui'
import { DEMO } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useShop } from '../lib/shop'
import { formatRupiah } from '../lib/format'

const KATEGORI = [
  { to: '/kategori/gitar', label: 'Semua gitar' },
  { to: '/cari?jenis=akustik', label: 'Akustik' },
  { to: '/cari?jenis=klasik', label: 'Klasik' },
  { to: '/cari?jenis=elektrik', label: 'Elektrik' },
  { to: '/cari?jenis=pick', label: 'Pick' },
  { to: '/cari?jenis=capo', label: 'Capo' },
  { to: '/diskon', label: 'Diskon' },
]

function AccountMenu() {
  const { user, isSeller, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  useEffect(() => {
    setOpen(false)
  }, [pathname])
  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  if (!user)
    return (
      <Link to="/masuk" className="hdr-action">
        <Icon name="user" size={24} />
        <span className="hdr-text">
          <small>Masuk</small>
          <b>Akun</b>
        </span>
      </Link>
    )

  return (
    <div className="menu" ref={ref}>
      <button className="hdr-action" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Menu akun">
        <Avatar name={user.nama} img={user.img} />
        <span className="hdr-text">
          <small>Halo, {user.nama.split(' ')[0]}</small>
          <b>Akun</b>
        </span>
      </button>
      {open && (
        <div className="menu-pop">
          <div className="menu-head">
            <div style={{ fontWeight: 600 }}>{user.nama}</div>
            <div className="small muted">
              {user.email} · {isSeller ? 'Penjual' : 'Pembeli'}
            </div>
          </div>
          <Link to="/profil">
            <Icon name="user" size={18} /> Profil saya
          </Link>
          {isSeller ? (
            <>
              <Link to="/toko">
                <Icon name="store" size={18} /> Toko saya
              </Link>
              <Link to="/jual">
                <Icon name="plus" size={18} /> Jual barang
              </Link>
            </>
          ) : (
            <>
              <Link to="/pesanan">
                <Icon name="receipt" size={18} /> Pesanan saya
              </Link>
              <Link to="/tawaran">
                <Icon name="tag" size={18} /> Tawaran saya
              </Link>
            </>
          )}
          <Link to="/wishlist">
            <Icon name="heart" size={18} /> Wishlist
          </Link>
          <Link to="/notifikasi">
            <Icon name="bell" size={18} /> Notifikasi
          </Link>
          <button
            onClick={() => {
              logout()
              navigate('/')
            }}
          >
            <Icon name="logout" size={18} /> Keluar
          </button>
        </div>
      )}
    </div>
  )
}

function SearchBar() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { pathname } = useLocation()
  const [q, setQ] = useState('')
  useEffect(() => {
    setQ(pathname === '/cari' ? params.get('q') || '' : '')
  }, [pathname, params])
  return (
    <form
      className="hdr-search"
      role="search"
      onSubmit={(e) => {
        e.preventDefault()
        const term = q.trim()
        navigate(term ? `/cari?q=${encodeURIComponent(term)}` : '/cari')
      }}
    >
      <label htmlFor="hdr-q" className="sr-only">
        Cari barang
      </label>
      <input id="hdr-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari gitar, merk, pick, capo…" autoComplete="off" />
      <button type="submit" aria-label="Cari">
        <Icon name="search" size={20} />
      </button>
    </form>
  )
}

export default function Layout() {
  const { user, isSeller, ready } = useAuth()
  const { counts } = useShop()
  const { pathname, search } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  const kota = user?.kota

  return (
    <div className="page">
      {DEMO && (
        <div className="demo-bar">Mode demo: barang dan akun hanya contoh, dan data tersimpan di browser ini saja.</div>
      )}
      <header className="hdr">
        <div className="hdr-top">
          <div className="container hdr-inner">
            <Link to="/" className="hdr-logo" aria-label="Asix Store, beranda">
              <Logo mark height={52} title="" />
              <span className="hdr-word">
                Asix
                <small>Store</small>
              </span>
            </Link>
            <Link to={user ? '/profil' : '/masuk'} className="hdr-pill hide-md">
              <Icon name="pin" size={18} />
              <span className="hdr-text">
                <small>Kirim ke</small>
                <b>{kota || 'Atur alamat'}</b>
              </span>
            </Link>
            <SearchBar />
            {ready && user && (
              <Link to="/wishlist" className="hdr-action hide-sm">
                <Icon name="heart" size={24} />
                <span className="hdr-text">
                  <small>Simpan</small>
                  <b>Wishlist</b>
                </span>
              </Link>
            )}
            {ready && <AccountMenu />}
            {ready && user && (
              <Link to="/notifikasi" className="hdr-icon" aria-label={`Notifikasi, ${counts.notifikasiBaru} belum dibaca`}>
                <Icon name="bell" size={24} />
                {counts.notifikasiBaru > 0 && <span className="dot">{counts.notifikasiBaru}</span>}
              </Link>
            )}
            {ready && user && isSeller ? (
              <Link to="/toko" className="hdr-cart" aria-label={`Toko saya, ${counts.tawaranMasuk} tawaran perlu dijawab`}>
                <span className="hdr-cart-icon">
                  <Icon name="store" size={26} />
                  {counts.tawaranMasuk > 0 && <span className="dot">{counts.tawaranMasuk}</span>}
                </span>
                <b>Toko</b>
              </Link>
            ) : (
              ready && (
                <Link to={user ? '/keranjang' : '/masuk'} className="hdr-cart" aria-label={`Keranjang, ${counts.keranjang} barang`}>
                  <span className="hdr-cart-icon">
                    <Icon name="cart" size={26} />
                    <span className="cart-count">{counts.keranjang}</span>
                  </span>
                  <b>{formatRupiah(counts.keranjangTotal || 0)}</b>
                </Link>
              )
            )}
          </div>
        </div>
        <nav className="hdr-sub" aria-label="Kategori">
          <div className="container hdr-sub-inner">
            <NavLink to="/" end className="sub-link strong">
              <Icon name="menu" size={18} /> Beranda
            </NavLink>
            <span className="sub-sep" aria-hidden="true" />
            {KATEGORI.map((k) => (
              <NavLink
                key={k.to}
                to={k.to}
                className={() => `sub-link ${pathname + search === k.to ? 'active' : ''}`}
              >
                {k.label}
              </NavLink>
            ))}
            <span style={{ flex: 1 }} />
            {user && !isSeller && (
              <>
                <NavLink to="/tawaran" className="sub-link">
                  Tawaran saya
                </NavLink>
                <NavLink to="/pesanan" className="sub-link">
                  Pesanan
                </NavLink>
              </>
            )}
            {user && isSeller && (
              <NavLink to="/jual" className="sub-link strong">
                <Icon name="plus" size={16} /> Jual barang
              </NavLink>
            )}
            {!user && (
              <NavLink to="/daftar" className="sub-link strong">
                Daftar gratis
              </NavLink>
            )}
          </div>
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
      <footer className="ftr">
        <div className="container ftr-grid">
          <div>
            <Logo height={150} />
            <p>Marketplace gitar dan aksesoris. Beli langsung atau tawar harga ke penjual.</p>
          </div>
          <div>
            <h4>Belanja</h4>
            <Link to="/kategori/gitar">Semua gitar</Link>
            <Link to="/cari?jenis=pick">Pick</Link>
            <Link to="/cari?jenis=capo">Capo</Link>
            <Link to="/diskon">Diskon</Link>
          </div>
          <div>
            <h4>Akun</h4>
            <Link to="/pesanan">Pesanan saya</Link>
            <Link to="/tawaran">Tawaran saya</Link>
            <Link to="/wishlist">Wishlist</Link>
          </div>
          <div>
            <h4>Jual</h4>
            <Link to="/toko">Toko saya</Link>
            <Link to="/jual">Pasang barang</Link>
            <Link to="/profil">Jadi penjual</Link>
          </div>
        </div>
        <div className="container ftr-bottom">Mode simulasi · pembayaran tidak memproses uang sungguhan</div>
      </footer>
    </div>
  )
}
