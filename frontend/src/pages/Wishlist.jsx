import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Empty, ProductCard } from '../components/ui'
import { api } from '../lib/api'
import { useShop } from '../lib/shop'

export default function Wishlist() {
  const [list, setList] = useState(null)
  const [error, setError] = useState('')
  const { wishIds, loaded } = useShop()

  useEffect(() => {
    api
      .wishlist()
      .then(({ data }) => setList(Array.isArray(data) ? data : []))
      .catch((e) => setError(e.message))
  }, [])

  // Saat hati di kartu diklik, barang langsung hilang dari daftar.
  const shown = (list || []).filter((b) => !loaded || wishIds.has(b.barangId))

  return (
    <div className="container" style={{ paddingBottom: 64 }}>
      <div className="page-head">
        <div>
          <h1>Wishlist</h1>
          <p className="muted">Barang incaran yang kamu simpan.</p>
        </div>
      </div>
      {error ? (
        <Empty title="Wishlist tidak bisa dimuat">{error}</Empty>
      ) : !list ? (
        <div className="grid">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ aspectRatio: '3/3.3' }} />)}</div>
      ) : shown.length === 0 ? (
        <Empty title="Wishlist masih kosong" action={<Link to="/" className="btn btn-primary">Jelajahi katalog</Link>}>
          Ketuk ikon hati di kartu barang untuk menyimpannya di sini.
        </Empty>
      ) : (
        <div className="grid">
          {shown.map((b) => (
            <ProductCard key={b.barangId} item={b} />
          ))}
        </div>
      )}
    </div>
  )
}
