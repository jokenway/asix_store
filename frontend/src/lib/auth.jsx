import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, decodeToken, getTokens, refreshAccessToken, setTokens } from './api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [roles, setRoles] = useState([])
  const [ready, setReady] = useState(false)

  const loadUser = useCallback(async () => {
    const tokens = getTokens()
    const claims = tokens && decodeToken(tokens.access_token)
    if (!claims?.sub) {
      setUser(null)
      setRoles([])
      return null
    }
    const { data } = await api.userByEmail(claims.sub)
    // Klaim di token bisa basi setelah ganti role, jadi ambil role dari data user.
    const r = (data?.roles || []).map((x) => x.roleName)
    setUser(data)
    setRoles(r.length ? r : claims.roles || [])
    return data
  }, [])

  useEffect(() => {
    loadUser()
      .catch(() => {
        setTokens(null)
        setUser(null)
      })
      .finally(() => setReady(true))
  }, [loadUser])

  const login = useCallback(
    async (email, password) => {
      const { data } = await api.login(email, password)
      setTokens({ access_token: data.access_token, refresh_token: data.refresh_token })
      // Token dari /refresh-token berlaku jauh lebih lama (24 jam) daripada token login (10 menit).
      await refreshAccessToken().catch(() => {})
      return loadUser()
    },
    [loadUser],
  )

  const logout = useCallback(() => {
    setTokens(null)
    setUser(null)
    setRoles([])
  }, [])

  // Setelah role berubah di server, minta token baru agar klaim role ikut berubah.
  const reloadSession = useCallback(async () => {
    await refreshAccessToken()
    return loadUser()
  }, [loadUser])

  const value = useMemo(
    () => ({
      user,
      ready,
      roles,
      isSeller: roles.includes('SELLER'),
      isBuyer: roles.includes('BUYER'),
      login,
      logout,
      reloadUser: loadUser,
      reloadSession,
    }),
    [user, ready, roles, login, logout, loadUser, reloadSession],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
