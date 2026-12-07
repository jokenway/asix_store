import { useRef } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/Layout'
import { Empty } from './components/ui'
import { useAuth } from './lib/auth'
import { Login, Register } from './pages/Auth'
import Cart from './pages/Cart'
import Catalog from './pages/Catalog'
import Checkout from './pages/Checkout'
import Detail from './pages/Detail'
import Home from './pages/Home'
import MyShop from './pages/MyShop'
import Notifications from './pages/Notifications'
import Offers from './pages/Offers'
import Invoice from './pages/Invoice'
import { OrderDetail, OrderList } from './pages/Orders'
import Profile from './pages/Profile'
import SellForm from './pages/SellForm'
import Wishlist from './pages/Wishlist'

function RequireAuth({ children, role }) {
  const { user, ready, roles } = useAuth()
  const location = useLocation()
  if (!ready) return null
  if (!user) return <Navigate to="/masuk" replace state={{ from: location.pathname }} />
  if (role === 'SELLER' && !roles.includes('SELLER'))
    return (
      <div className="container section">
        <Empty title="Khusus penjual" action={<Link to="/profil" className="btn btn-primary">Ke profil</Link>}>
          Beralih ke akun penjual dari halaman profil untuk mulai berjualan.
        </Empty>
      </div>
    )
  if (role === 'BUYER' && !roles.includes('BUYER'))
    return (
      <div className="container section">
        <Empty title="Khusus pembeli" action={<Link to="/toko" className="btn btn-primary">Ke toko saya</Link>}>
          Keranjang, tawaran, dan pesanan hanya tersedia untuk akun pembeli.
        </Empty>
      </div>
    )
  return children
}

// Halaman masuk/daftar hanya mengalihkan user yang SUDAH login saat halaman dibuka.
// User yang baru login di halaman ini diarahkan oleh halaman itu sendiri (mis. ke /profil);
// tanpa ini, React Router 7 (navigasi via transition) membuat redirect ke "/" menimpa tujuan tersebut.
function GuestOnly({ children }) {
  const { user, ready } = useAuth()
  const sudahLogin = useRef(null)
  if (!ready) return null
  if (sudahLogin.current === null) sudahLogin.current = Boolean(user)
  return sudahLogin.current ? <Navigate to="/" replace /> : children
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="kategori/:tipe" element={<Catalog />} />
        <Route path="cari" element={<Catalog />} />
        <Route path="diskon" element={<Catalog />} />
        <Route path="barang/:id" element={<Detail />} />
        <Route path="masuk" element={<GuestOnly><Login /></GuestOnly>} />
        <Route path="daftar" element={<GuestOnly><Register /></GuestOnly>} />
        <Route path="profil" element={<RequireAuth><Profile /></RequireAuth>} />
        <Route path="wishlist" element={<RequireAuth><Wishlist /></RequireAuth>} />
        <Route path="notifikasi" element={<RequireAuth><Notifications /></RequireAuth>} />
        <Route path="keranjang" element={<RequireAuth role="BUYER"><Cart /></RequireAuth>} />
        <Route path="checkout" element={<RequireAuth role="BUYER"><Checkout /></RequireAuth>} />
        <Route path="tawaran" element={<RequireAuth role="BUYER"><Offers /></RequireAuth>} />
        <Route path="pesanan" element={<RequireAuth role="BUYER"><OrderList /></RequireAuth>} />
        <Route path="pesanan/:id" element={<RequireAuth><OrderDetail /></RequireAuth>} />
        <Route path="pesanan/:id/struk" element={<RequireAuth><Invoice /></RequireAuth>} />
        <Route path="pembelian" element={<Navigate to="/pesanan" replace />} />
        <Route path="toko" element={<RequireAuth role="SELLER"><MyShop /></RequireAuth>} />
        <Route path="jual" element={<RequireAuth role="SELLER"><SellForm /></RequireAuth>} />
        <Route path="jual/:id" element={<RequireAuth role="SELLER"><SellForm /></RequireAuth>} />
        <Route
          path="*"
          element={
            <div className="container section">
              <Empty title="Halaman tidak ditemukan" action={<Link to="/" className="btn btn-primary">Ke beranda</Link>}>
                Tautan yang kamu buka mungkin salah atau sudah tidak berlaku.
              </Empty>
            </div>
          }
        />
      </Route>
    </Routes>
  )
}
