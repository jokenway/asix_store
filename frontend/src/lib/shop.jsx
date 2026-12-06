import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { api } from './api'
import { useAuth } from './auth'

// State bersama untuk badge navbar (keranjang, notifikasi, tawaran) dan daftar wishlist.
const ShopContext = createContext(null)

const EMPTY = { keranjang: 0, keranjangTotal: 0, notifikasiBaru: 0, tawaranMasuk: 0 }

export function ShopProvider({ children }) {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const [counts, setCounts] = useState(EMPTY)
  const [wishIds, setWishIds] = useState(() => new Set())
  const [loaded, setLoaded] = useState(false)

  const refresh = useCallback(async () => {
    if (!user) {
      setCounts(EMPTY)
      setWishIds(new Set())
      return
    }
    try {
      const [{ data: r }, { data: ids }] = await Promise.all([api.ringkasan(), api.wishlistIds()])
      setCounts({ ...EMPTY, ...r })
      setWishIds(new Set(Array.isArray(ids) ? ids : []))
      setLoaded(true)
    } catch {
      /* badge tidak penting; abaikan error */
    }
  }, [user])

  useEffect(() => {
    refresh()
  }, [refresh, pathname])

  useEffect(() => {
    if (!user) return undefined
    const t = setInterval(refresh, 30000)
    return () => clearInterval(t)
  }, [user, refresh])

  const toggleWish = useCallback(
    async (barangId) => {
      const on = wishIds.has(barangId)
      setWishIds((s) => {
        const n = new Set(s)
        if (on) n.delete(barangId)
        else n.add(barangId)
        return n
      })
      try {
        if (on) await api.hapusWishlist(barangId)
        else await api.tambahWishlist(barangId)
        return !on
      } catch (e) {
        refresh()
        throw e
      }
    },
    [wishIds, refresh],
  )

  const value = useMemo(() => ({ counts, wishIds, loaded, refresh, toggleWish }), [counts, wishIds, loaded, refresh, toggleWish])
  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>
}

export const useShop = () => useContext(ShopContext)
