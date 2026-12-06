import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon'
import { BarangImage, Empty, ProductRow, hargaEfektif, persenDiskon } from '../components/ui'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { JENIS, formatRupiah, jenisBarang } from '../lib/format'

const tersedia = (b) => String(b.statusBarang).toUpperCase() !== 'TERJUAL' && (b.stok ?? 1) > 0

export default function Home() {
  const { user, isSeller } = useAuth()
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .allBarang()
      .then(({ data }) => setItems((Array.isArray(data) ? data : []).filter(tersedia)))
      .catch((e) => setError(e.message))
  }, [])

  const data = useMemo(() => {
    const list = items || []
    const byJenis = (j) => list.filter((b) => jenisBarang(b) === j)
    const diskon = [...list].filter((b) => persenDiskon(b) > 0).sort((a, b) => persenDiskon(b) - persenDiskon(a))
    const gitar = list.filter((b) => String(b.tipeBarang).toUpperCase() === 'GITAR')
    const aksesoris = list.filter((b) => String(b.tipeBarang).toUpperCase() === 'AKSESORIS')
    const termurahGitar = gitar.length ? Math.min(...gitar.map(hargaEfektif)) : 0
    const termurahAks = aksesoris.length ? Math.min(...aksesoris.map(hargaEfektif)) : 0
    const contoh = (j) => byJenis(j)[0]
    return {
      diskon,
      gitar: [...gitar].sort((a, b) => b.barangId - a.barangId),
      aksesoris: [...aksesoris].sort((a, b) => hargaEfektif(a) - hargaEfektif(b)),
      terbaru: [...list].sort((a, b) => b.barangId - a.barangId),
      termurahGitar,
      termurahAks,
      kategori: ['akustik', 'klasik', 'elektrik', 'pick', 'capo'].map((j) => ({ j, contoh: contoh(j), n: byJenis(j).length })),
      maxDiskon: diskon.length ? persenDiskon(diskon[0]) : 0,
    }
  }, [items])

  const sellHref = user ? (isSeller ? '/jual' : '/profil') : '/daftar'

  if (error)
    return (
      <div className="container section">
        <Empty title="Katalog belum bisa dimuat">{error}</Empty>
      </div>
    )

  return (
    <div className="container home">
      {/* Ubin promo */}
      <section className="tiles">
        <Link to="/kategori/gitar" className="tile tile-hero">
          <div className="tile-copy">
            <span className="eyebrow">Marketplace gitar</span>
            <h1>Temukan suara gitarmu berikutnya</h1>
            <p>Beli langsung, atau tawar harga dan biarkan penjual memutuskan.</p>
            <span className="btn btn-primary">
              Belanja gitar <Icon name="arrow" size={18} />
            </span>
          </div>
          <div className="tile-art">
            <img src="/img/hero-gitar.jpg" alt="Gitar klasik kayu cedar" className="hero-photo" />
          </div>
        </Link>

        <Link to="/diskon" className="tile tile-deal">
          <span className="tile-tag">Diskon minggu ini</span>
          <h2>Hemat sampai {data.maxDiskon || 20}%</h2>
          <p>Harga coret dari penjual, tanpa perlu tawar.</p>
          <span className="tile-link">
            Lihat diskon <Icon name="arrow" size={16} />
          </span>
          {data.diskon[0] && (
            <div className="tile-thumb">
              <BarangImage src={data.diskon[0].barangImg} alt="" tipe={data.diskon[0].tipeBarang} />
            </div>
          )}
        </Link>

        <Link to={sellHref} className="tile tile-sell">
          <span className="tile-tag">Untuk penjual</span>
          <h2>Jual gitarmu, gratis</h2>
          <p>Pasang barang, atur stok dan diskon, jawab tawaran.</p>
          <span className="tile-link">
            Mulai jual <Icon name="arrow" size={16} />
          </span>
        </Link>

        <Link to="/kategori/gitar" className="tile tile-mini">
          <span className="muted small">Gitar mulai</span>
          <b>{items ? formatRupiah(data.termurahGitar) : '–'}</b>
        </Link>
        <Link to="/kategori/aksesoris" className="tile tile-mini">
          <span className="muted small">Pick dan capo mulai</span>
          <b>{items ? formatRupiah(data.termurahAks) : '–'}</b>
        </Link>
        <Link to="/tawaran" className="tile tile-mini">
          <span className="muted small">Mau lebih murah?</span>
          <b>Tawar harga</b>
        </Link>
      </section>

      {/* Kategori bulat */}
      <section className="cats">
        <h2>Belanja per kategori</h2>
        <div className="cats-row">
          {data.kategori.map(({ j, contoh, n }) => (
            <Link key={j} to={`/cari?jenis=${j}`} className="cat">
              <span className="cat-img">{contoh ? <BarangImage src={contoh.barangImg} alt="" tipe={contoh.tipeBarang} /> : <Icon name="tag" size={28} />}</span>
              <span className="cat-label">{JENIS[j]}</span>
              <span className="small muted">{n} barang</span>
            </Link>
          ))}
          <Link to="/diskon" className="cat">
            <span className="cat-img cat-sale">%</span>
            <span className="cat-label">Diskon</span>
            <span className="small muted">{data.diskon.length} barang</span>
          </Link>
        </div>
      </section>

      {!items ? (
        <div className="prow">
          <div className="skeleton" style={{ height: 320 }} />
        </div>
      ) : (
        <>
          <ProductRow title="Diskon pilihan" subtitle="Harga sudah dipotong penjual" items={data.diskon} moreTo="/diskon" />
          <ProductRow title="Gitar terbaru" subtitle="Akustik, klasik, dan elektrik" items={data.gitar} moreTo="/kategori/gitar" />

          <section className="steps">
            <h2>Cara tawar-menawar</h2>
            <div className="steps-grid">
              {[
                ['tag', 'Ajukan harga', 'Pilih jumlah dan harga per unit yang kamu mau.'],
                ['repeat', 'Penjual menjawab', 'Diterima, ditolak, atau dibalas dengan harga lain.'],
                ['cart', 'Masuk keranjang', 'Harga yang disepakati otomatis masuk keranjangmu.'],
                ['receipt', 'Bayar', 'Virtual account, transfer, kartu, atau tunai.'],
              ].map(([ic, t, d], i) => (
                <div key={t} className="step">
                  <span className="step-n">{i + 1}</span>
                  <Icon name={ic} size={24} />
                  <b>{t}</b>
                  <span className="small muted">{d}</span>
                </div>
              ))}
            </div>
          </section>

          <ProductRow title="Pick dan capo hemat" subtitle="Dari yang paling murah" items={data.aksesoris} moreTo="/kategori/aksesoris" />
          <ProductRow title="Baru masuk" items={data.terbaru} moreTo="/cari" />
        </>
      )}
    </div>
  )
}
