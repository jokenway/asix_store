import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Icon from '../components/Icon'
import { Empty, QtyStepper, Spinner, useToast } from '../components/ui'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { formatRupiah, imageSrc } from '../lib/format'

const MAX_MB = 2
const MAX_EXTRA = 4

export default function SellForm() {
  const { id } = useParams()
  const editing = Boolean(id)
  const { user } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const fileRef = useRef(null)
  const [form, setForm] = useState({ namaBarang: '', merk: '', seri: '', tipeBarang: 'GITAR', hargaBarang: '', hargaDiskon: '', stok: 1, deskripsi: '' })
  const [pakaiDiskon, setPakaiDiskon] = useState(false)
  const [extra, setExtra] = useState([]) // foto tambahan yang sudah tersimpan: { fotoId, img }
  const [pending, setPending] = useState([]) // foto tambahan baru: { file, url }
  const extraRef = useRef(null)
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [existingImg, setExistingImg] = useState(null)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [drag, setDrag] = useState(false)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    if (!editing) return
    api
      .detailBarang(id)
      .then(({ data }) => {
        if (!data || data.userId !== user.userId) return setLoadError('Barang ini bukan milikmu atau sudah dihapus.')
        setForm({
          namaBarang: data.namaBarang || '',
          merk: data.merk || '',
          seri: data.seri || '',
          tipeBarang: String(data.tipeBarang || 'GITAR').toUpperCase(),
          hargaBarang: String(data.hargaBarang || ''),
          hargaDiskon: data.hargaDiskon ? String(data.hargaDiskon) : '',
          stok: data.stok ?? 1,
          deskripsi: data.deskripsi || '',
        })
        setPakaiDiskon(Boolean(data.hargaDiskon))
        setExistingImg(data.barangImg)
        setPreview(imageSrc(data.barangImg))
      })
      .catch((e) => setLoadError(e.message))
    api
      .fotoBarang(id)
      .then(({ data }) => setExtra(Array.isArray(data) ? data : []))
      .catch(() => {})
  }, [editing, id, user.userId])

  useEffect(() => () => preview?.startsWith('blob:') && URL.revokeObjectURL(preview), [preview])

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    setErrors((er) => ({ ...er, [k]: '' }))
  }

  function pick(f) {
    if (!f) return
    if (!f.type.startsWith('image/')) return setErrors((er) => ({ ...er, img: 'File harus berupa gambar.' }))
    if (f.size > MAX_MB * 1024 * 1024) return setErrors((er) => ({ ...er, img: `Ukuran foto maksimal ${MAX_MB} MB.` }))
    setFile(f)
    setPreview(URL.createObjectURL(f))
    setErrors((er) => ({ ...er, img: '' }))
  }

  const harga = Number(String(form.hargaBarang).replace(/\D/g, ''))
  const diskon = pakaiDiskon ? Number(String(form.hargaDiskon).replace(/\D/g, '')) : 0
  const sisaSlot = MAX_EXTRA - extra.length - pending.length

  async function pilihExtra(files) {
    const valid = [...files].filter((f) => f.type.startsWith('image/') && f.size <= MAX_MB * 1024 * 1024).slice(0, sisaSlot)
    if (valid.length < files.length) toast(`Sebagian foto dilewati (bukan gambar, lebih dari ${MAX_MB} MB, atau melebihi ${MAX_EXTRA} foto).`, 'err')
    if (!valid.length) return
    if (editing) {
      try {
        const { data } = await api.unggahFoto(id, valid)
        setExtra(data)
        toast('Foto ditambahkan')
      } catch (err) {
        toast(err.message, 'err')
      }
    } else {
      setPending((p) => [...p, ...valid.map((f) => ({ file: f, url: URL.createObjectURL(f) }))])
    }
  }

  async function hapusExtra(foto) {
    try {
      await api.hapusFoto(foto.fotoId)
      setExtra((l) => l.filter((x) => x.fotoId !== foto.fotoId))
    } catch (err) {
      toast(err.message, 'err')
    }
  }

  async function submit(e) {
    e.preventDefault()
    const er = {}
    if (!form.namaBarang.trim()) er.namaBarang = 'Masukkan nama barang.'
    if (!form.merk.trim()) er.merk = 'Masukkan merk.'
    if (!harga) er.hargaBarang = 'Masukkan harga.'
    if (pakaiDiskon && (!diskon || diskon >= harga)) er.hargaDiskon = 'Harga diskon harus lebih kecil dari harga normal.'
    if (!file && !existingImg) er.img = 'Tambahkan satu foto barang.'
    if (Object.keys(er).length) return setErrors(er)

    const fd = new FormData()
    fd.append('namaBarang', form.namaBarang.trim())
    fd.append('merk', form.merk.trim())
    fd.append('seri', form.seri.trim())
    fd.append('tipeBarang', form.tipeBarang)
    fd.append('hargaBarang', String(harga))
    fd.append('hargaDiskon', diskon ? String(diskon) : '')
    fd.append('stok', String(form.stok))
    fd.append('deskripsi', form.deskripsi.trim())
    // Saat mengubah barang, foto hanya dikirim bila diganti; backend mempertahankan foto lama.
    if (file) fd.append('barangImg', file)

    setBusy(true)
    try {
      if (editing) {
        await api.updateBarang(user.userId, id, fd)
        toast('Perubahan disimpan')
        navigate(`/barang/${id}`)
      } else {
        const { status, data } = await api.submitBarang(user.userId, fd)
        if (status === 201) {
          if (pending.length && Number(data)) {
            await api.unggahFoto(Number(data), pending.map((p) => p.file)).catch((err) => toast(err.message, 'err'))
          }
          toast('Barang dipasang di katalog')
          navigate('/toko?tab=barang')
        } else {
          setErrors({ form: typeof data === 'string' ? data : 'Barang tidak bisa dipasang.' })
        }
      }
    } catch (err) {
      setErrors({ form: err.message })
    } finally {
      setBusy(false)
    }
  }

  if (loadError)
    return (
      <div className="container section">
        <Empty title="Tidak bisa mengubah barang" action={<Link to="/toko" className="btn btn-primary">Ke toko saya</Link>}>
          {loadError}
        </Empty>
      </div>
    )

  return (
    <div className="container" style={{ paddingBottom: 64 }}>
      <Link to={editing ? `/barang/${id}` : '/toko'} className="back">
        <Icon name="back" size={18} /> Kembali
      </Link>
      <div className="page-head" style={{ paddingTop: 0 }}>
        <div>
          <h1>{editing ? 'Ubah barang' : 'Jual barang'}</h1>
          <p className="muted">{editing ? 'Perbarui info, stok, harga, dan foto barangmu.' : 'Isi detail barang. Pembeli bisa langsung membeli atau menawar.'}</p>
        </div>
      </div>
      <form onSubmit={submit} noValidate className="form-grid">
        <div>
          <div
            className={`dropzone ${drag ? 'drag' : ''}`}
            role="button"
            tabIndex={0}
            onClick={() => fileRef.current?.click()}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && fileRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault()
              setDrag(true)
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDrag(false)
              pick(e.dataTransfer.files?.[0])
            }}
            style={errors.img ? { borderColor: 'var(--danger)' } : null}
          >
            {preview ? (
              <>
                <img src={preview} alt="Pratinjau foto barang" />
                <span className="btn btn-primary btn-sm change">
                  <Icon name="upload" size={16} /> Ganti foto
                </span>
              </>
            ) : (
              <>
                <Icon name="upload" size={32} stroke={1.5} />
                <strong>Tambahkan foto</strong>
                <span className="small muted">Klik atau seret gambar ke sini. JPG atau PNG, maks {MAX_MB} MB.</span>
              </>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
          {errors.img && <p className="error-text" style={{ marginTop: 6 }}>{errors.img}</p>}

          <p style={{ fontSize: 14, fontWeight: 500, marginTop: 18 }}>
            Foto tambahan <span className="muted small">({extra.length + pending.length}/{MAX_EXTRA})</span>
          </p>
          <div className="photo-grid">
            {extra.map((f) => (
              <div key={f.fotoId} className="photo-slot">
                <img src={imageSrc(f.img)} alt="" />
                <button type="button" className="rm" aria-label="Hapus foto" onClick={() => hapusExtra(f)}>
                  <Icon name="x" size={14} />
                </button>
              </div>
            ))}
            {pending.map((p, i) => (
              <div key={p.url} className="photo-slot">
                <img src={p.url} alt="" />
                <button type="button" className="rm" aria-label="Hapus foto" onClick={() => setPending((l) => l.filter((_, j) => j !== i))}>
                  <Icon name="x" size={14} />
                </button>
              </div>
            ))}
            {sisaSlot > 0 && (
              <button type="button" className="photo-slot" onClick={() => extraRef.current?.click()} aria-label="Tambah foto">
                <Icon name="plus" size={24} />
              </button>
            )}
          </div>
          <input
            ref={extraRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => {
              pilihExtra(e.target.files || [])
              e.target.value = ''
            }}
          />
        </div>

        <div className="panel">
          {errors.form && <div className="notice err" style={{ marginBottom: 16 }}>{errors.form}</div>}
          <div className="field">
            <span style={{ fontSize: 14, fontWeight: 500 }}>Kategori</span>
            <div className="seg" role="radiogroup" aria-label="Kategori">
              {[
                ['GITAR', 'Gitar'],
                ['AKSESORIS', 'Aksesoris'],
              ].map(([v, l]) => (
                <button type="button" key={v} role="radio" aria-checked={form.tipeBarang === v} className={form.tipeBarang === v ? 'on' : ''} onClick={() => setForm((f) => ({ ...f, tipeBarang: v }))}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <label htmlFor="namaBarang">Nama barang</label>
            <input id="namaBarang" className={`input ${errors.namaBarang ? 'invalid' : ''}`} placeholder="Yamaha F310 Natural" value={form.namaBarang} onChange={set('namaBarang')} />
            {errors.namaBarang && <span className="error-text">{errors.namaBarang}</span>}
          </div>
          <div className="two">
            <div className="field">
              <label htmlFor="merk">Merk</label>
              <input id="merk" className={`input ${errors.merk ? 'invalid' : ''}`} placeholder="Yamaha" value={form.merk} onChange={set('merk')} />
              {errors.merk && <span className="error-text">{errors.merk}</span>}
            </div>
            <div className="field">
              <label htmlFor="seri">Seri</label>
              <input id="seri" className="input" placeholder="F310" value={form.seri} onChange={set('seri')} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="harga">Harga</label>
            <div className="input-prefix" style={errors.hargaBarang ? { borderColor: 'var(--danger)' } : null}>
              <span>Rp</span>
              <input id="harga" inputMode="numeric" placeholder="1.500.000" value={harga ? harga.toLocaleString('id-ID') : ''} onChange={set('hargaBarang')} />
            </div>
            {errors.hargaBarang && <span className="error-text">{errors.hargaBarang}</span>}
          </div>
          <div className="field">
            <label className="check">
              <input
                type="checkbox"
                checked={pakaiDiskon}
                onChange={(e) => {
                  setPakaiDiskon(e.target.checked)
                  setErrors((er) => ({ ...er, hargaDiskon: '' }))
                }}
              />
              Pasang harga diskon
            </label>
            {pakaiDiskon && (
              <>
                <div className="input-prefix" style={errors.hargaDiskon ? { borderColor: 'var(--danger)' } : null}>
                  <span>Rp</span>
                  <input
                    id="diskon"
                    aria-label="Harga setelah diskon"
                    inputMode="numeric"
                    placeholder={harga ? Math.round(harga * 0.9).toLocaleString('id-ID') : '1.350.000'}
                    value={diskon ? diskon.toLocaleString('id-ID') : ''}
                    onChange={set('hargaDiskon')}
                  />
                </div>
                {errors.hargaDiskon ? (
                  <span className="error-text">{errors.hargaDiskon}</span>
                ) : (
                  diskon > 0 &&
                  harga > diskon && (
                    <span className="hint">
                      Hemat {Math.round((1 - diskon / harga) * 100)}% dari {formatRupiah(harga)}. Berlaku untuk semua pembeli.
                    </span>
                  )
                )}
              </>
            )}
          </div>
          <div className="field">
            <span style={{ fontSize: 14, fontWeight: 500 }}>Stok</span>
            <div className="row gap-12">
              <QtyStepper value={Number(form.stok) || 0} min={editing ? 0 : 1} max={999} onChange={(n) => setForm((f) => ({ ...f, stok: n }))} label="Stok" />
              <span className="hint">{Number(form.stok) === 0 ? 'Stok 0: barang ditandai habis.' : 'Jumlah unit yang bisa dibeli.'}</span>
            </div>
          </div>
          <div className="field">
            <label htmlFor="deskripsi">Deskripsi</label>
            <textarea id="deskripsi" className="textarea" placeholder="Kondisi, kelengkapan, alasan dijual…" value={form.deskripsi} onChange={set('deskripsi')} />
          </div>
          <button className="btn btn-primary btn-block" disabled={busy}>
            {busy ? <Spinner /> : editing ? 'Simpan perubahan' : 'Pasang di katalog'}
          </button>
        </div>
      </form>
    </div>
  )
}
