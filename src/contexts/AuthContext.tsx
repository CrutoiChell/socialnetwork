'use client'

import { createContext, useContext, useState, useEffect, ReactNode, useCallback, useMemo } from 'react'
import { User } from '@/store/api'
import { toAbsoluteMediaUrl } from '@/lib/media-url'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

function normalizeUserMedia(u: User): User {
  return {
    ...u,
    avatar: toAbsoluteMediaUrl(u.avatar) ?? u.avatar ?? null,
    banner: u.banner != null ? toAbsoluteMediaUrl(u.banner) ?? u.banner : u.banner ?? null,
  }
}

interface AuthContextType {
  user: User | null
  token: string | null
  /**
   * Сохранить пользователя и токен.
   * Если `user === null` (OAuth flow), записывается только токен,
   * а сам пользователь подгружается через `refreshUser()`.
   */
  login: (user: User | null, token: string) => void
  logout: () => void
  /**
   * Подтягивает актуального пользователя через `GET /users/me`.
   * Возвращает `User` при успехе или `null` при отсутствии токена / сетевой ошибке.
   * При 401 выполняет `logout()` и возвращает `null`.
   */
  refreshUser: () => Promise<User | null>
  isLoading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

/**
 * Не читаем localStorage в useState: на сервере user=null, на клиенте при первом
 * рендере из storage — иначе HTML SSR и первый клиентский рендер расходятся (hydration mismatch).
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    const init = async () => {
      let savedToken: string | null = null
      try {
        savedToken = localStorage.getItem('token')
        const savedUser = localStorage.getItem('user')
        if (savedToken && savedUser) {
          const parsed = JSON.parse(savedUser) as User
          setUser(normalizeUserMedia(parsed))
          setToken(savedToken)
        }
      } catch {
        // ignore corrupt storage
      }

      if (savedToken) {
        try {
          const res = await fetch(`${API_URL}/users/me`, {
            headers: { Authorization: `Bearer ${savedToken}` },
          })
          if (cancelled) return
          if (res.status === 401) {
            setUser(null)
            setToken(null)
            localStorage.removeItem('token')
            localStorage.removeItem('user')
          } else if (res.ok) {
            const me = normalizeUserMedia((await res.json()) as User)
            if (!cancelled) {
              setUser(me)
              setToken(savedToken)
              localStorage.setItem('user', JSON.stringify(me))
            }
          }
        } catch {
          // сетевая ошибка — оставляем закэшированного пользователя
        }
      }

      if (!cancelled) setIsLoading(false)
    }

    void init()
    return () => {
      cancelled = true
    }
  }, [])

  const logout = useCallback(() => {
    setUser(null)
    setToken(null)
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  }, [])

  const refreshUser = useCallback(async (): Promise<User | null> => {
    const t =
      token ?? (typeof window !== 'undefined' ? localStorage.getItem('token') : null)
    if (!t) return null
    try {
      const res = await fetch(`${API_URL}/users/me`, {
        headers: { Authorization: `Bearer ${t}` },
      })
      if (res.status === 401) {
        logout()
        return null
      }
      if (!res.ok) return null
      const me = normalizeUserMedia((await res.json()) as User)
      setUser(me)
      setToken(t)
      localStorage.setItem('user', JSON.stringify(me))
      return me
    } catch {
      // сетевая ошибка — не разлогиниваем, просто возвращаем null
      return null
    }
  }, [token, logout])

  const login = useCallback(
    (newUser: User | null, newToken: string) => {
      setToken(newToken)
      localStorage.setItem('token', newToken)
      if (newUser) {
        const normalized = normalizeUserMedia(newUser)
        setUser(normalized)
        localStorage.setItem('user', JSON.stringify(normalized))
      } else {
        // OAuth flow: токен есть, пользователь будет подтянут через /users/me
        void refreshUser()
      }
    },
    [refreshUser],
  )

  const value = useMemo(
    () => ({ user, token, login, logout, refreshUser, isLoading }),
    [user, token, login, logout, refreshUser, isLoading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
