import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { api, clearStoredToken, getStoredToken, storeToken } from '@/lib/api'
import type { LoginResponse, User } from '@/lib/types'

interface RegisterInput {
  username: string
  password: string
  fullName: string
}

interface AuthContextValue {
  user: User | null
  token: string | null
  isReady: boolean
  login: (username: string, password: string) => Promise<void>
  register: (input: RegisterInput) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    const storedToken = getStoredToken()

    if (!storedToken) {
      queueMicrotask(() => {
        if (!cancelled) {
          setIsReady(true)
        }
      })
      return () => {
        cancelled = true
      }
    }

    api
      .get<User>('/auth/me')
      .then(({ data }) => {
        if (!cancelled) {
          setUser(data)
          setToken(storedToken)
        }
      })
      .catch(() => {
        if (!cancelled) {
          clearStoredToken()
          setUser(null)
          setToken(null)
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsReady(true)
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null)
      setToken(null)
    }

    window.addEventListener('auth:unauthorized', handleUnauthorized)

    return () => {
      window.removeEventListener('auth:unauthorized', handleUnauthorized)
    }
  }, [])

  const login = useCallback(async (username: string, password: string) => {
    const { data } = await api.post<LoginResponse>('/auth/login', {
      username,
      password,
    })

    storeToken(data.accessToken)
    setToken(data.accessToken)
    setUser(data.user)
  }, [])

  const register = useCallback(
    async (input: RegisterInput) => {
      await api.post('/users', input)
      await login(input.username, input.password)
    },
    [login],
  )

  const logout = useCallback(() => {
    clearStoredToken()
    setToken(null)
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, token, isReady, login, register, logout }),
    [user, token, isReady, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}
