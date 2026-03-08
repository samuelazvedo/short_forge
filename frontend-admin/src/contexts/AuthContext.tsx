import { createContext, useContext, useState, ReactNode } from 'react'
import { api } from '../api/client'

interface AuthContextType {
  isAuthenticated: boolean
  login: (username: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(
    () => !!localStorage.getItem('sf_token'),
  )

  const login = async (username: string, password: string) => {
    const data = await api.auth.login(username, password)
    localStorage.setItem('sf_token', data.token)
    setIsAuthenticated(true)
  }

  const logout = () => {
    localStorage.removeItem('sf_token')
    setIsAuthenticated(false)
  }

  return (
    <AuthContext.Provider value={{ isAuthenticated, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
