import { useCallback, useEffect, useMemo, useState } from 'react'
import { fetchMe, loginUser, registerUser } from '../services/authApi'
import { SESSION_KEYS, clearSession, getCurrentUser, getToken, saveSession, saveUser, tokenExpiresAt } from '../services/session'
import { AuthContext } from './authContext'

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(getCurrentUser)
  const [ready, setReady] = useState(() => !getToken())

  const logout = useCallback(() => {
    clearSession()
    setUser(null)
  }, [])

  // Confirm the stored session with the server once (picks up role/name changes, drops revoked sessions)
  useEffect(() => {
    if (!getToken()) return
    fetchMe()
      .then((u) => {
        saveUser(u)
        setUser(u)
      })
      .catch((e) => {
        if (e.status === 401 || e.status === 403) logout() // otherwise keep the stored user (e.g. server offline)
      })
      .finally(() => setReady(true))
  }, [logout])

  // Log out automatically when the JWT expires
  useEffect(() => {
    if (!user) return
    const ms = Math.max(tokenExpiresAt() - Date.now(), 0)
    const id = setTimeout(logout, Math.min(ms, 2 ** 31 - 1))
    return () => clearTimeout(id)
  }, [user, logout])

  // Keep several tabs in sync (login/logout in one tab)
  useEffect(() => {
    const onStorage = (e) => {
      if (SESSION_KEYS.includes(e.key)) setUser(getCurrentUser())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const login = useCallback(async (email, password) => {
    const data = await loginUser(email, password)
    saveSession(data.token, data.user)
    setUser(data.user)
    return data.user
  }, [])

  const register = useCallback(
    async ({ name, email, password }) => {
      await registerUser({ name, email, password })
      return login(email, password) // the API does not return a token on sign-up, so log in right away
    },
    [login],
  )

  const updateUser = useCallback((u) => {
    saveUser(u)
    setUser(u)
  }, [])

  const value = useMemo(() => ({ user, ready, login, register, logout, updateUser }), [user, ready, login, register, logout, updateUser])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
