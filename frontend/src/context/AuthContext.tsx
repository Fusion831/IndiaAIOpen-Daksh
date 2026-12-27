import { useCallback, useEffect, useState } from 'react'
import { fetchCurrentUser, loginUser, logoutUser, registerUser } from '../api'
import type { AuthUser, LoginPayload, RegisterPayload } from '../types'
import { AuthContext } from './AuthContextDef'

const STORAGE_KEY = 'dellivery_auth_token'

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEY)
    } catch {
      return null
    }
  })
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState<boolean>(() => Boolean(token))

  useEffect(() => {
    if (!token) {
      setUser(null)
      setLoading(false)
      return
    }
    let active = true
    setLoading(true)
    void fetchCurrentUser(token)
      .then((res) => {
        if (active) setUser(res.user)
      })
      .catch(() => {
        if (active) {
          setUser(null)
          setToken(null)
          try {
            window.localStorage.removeItem(STORAGE_KEY)
          } catch {
            return
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [token])

  const persistToken = useCallback((nextToken: string) => {
    setToken(nextToken)
    try {
      window.localStorage.setItem(STORAGE_KEY, nextToken)
    } catch {
      return
    }
  }, [])

  const login = useCallback(
    async (payload: LoginPayload): Promise<AuthUser> => {
      const res = await loginUser(payload)
      persistToken(res.token)
      setUser(res.user)
      return res.user
    },
    [persistToken],
  )

  const register = useCallback(
    async (payload: RegisterPayload): Promise<AuthUser> => {
      const res = await registerUser(payload)
      persistToken(res.token)
      setUser(res.user)
      return res.user
    },
    [persistToken],
  )

  const logout = useCallback(async () => {
    const activeToken = token
    setUser(null)
    setToken(null)
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      return
    }
    if (activeToken) {
      await logoutUser(activeToken).catch(() => null)
    }
  }, [token])

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
