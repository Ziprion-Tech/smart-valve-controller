import { createContext, useContext, useState, useEffect, ReactNode } from 'react'

interface User {
  id: number
  username: string
  email: string
  full_name?: string
  role: 'admin' | 'operator' | 'viewer'
}

interface AuthContextType {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (username: string, password: string) => Promise<void>
  logout: () => void
  hasPermission: (requiredRole: 'admin' | 'operator' | 'viewer') => boolean
}

// Demo users for offline/local mode
const DEMO_USERS: Record<string, { password: string; user: User }> = {
  admin: {
    password: 'admin123',
    user: {
      id: 1,
      username: 'admin',
      email: 'admin@smartvalve.local',
      full_name: 'System Administrator',
      role: 'admin'
    }
  },
  operator: {
    password: 'operator123',
    user: {
      id: 2,
      username: 'operator',
      email: 'operator@smartvalve.local',
      full_name: 'System Operator',
      role: 'operator'
    }
  },
  viewer: {
    password: 'viewer123',
    user: {
      id: 3,
      username: 'viewer',
      email: 'viewer@smartvalve.local',
      full_name: 'System Viewer',
      role: 'viewer'
    }
  }
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Check for stored token on mount
    const storedToken = localStorage.getItem('auth_token')
    const storedUser = localStorage.getItem('auth_user')
    
    if (storedToken && storedUser) {
      setToken(storedToken)
      setUser(JSON.parse(storedUser))
    }
    setIsLoading(false)
  }, [])

  const login = async (username: string, password: string) => {
    // Try backend first, fall back to demo mode
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 2000) // 2 second timeout
      const apiUrl = import.meta.env.VITE_API_URL || ''
      
      const response = await fetch(`${apiUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
        signal: controller.signal
      })
      
      clearTimeout(timeoutId)

      if (response.ok) {
        const data = await response.json()
        localStorage.setItem('auth_token', data.access_token)
        localStorage.setItem('auth_user', JSON.stringify(data.user))
        setToken(data.access_token)
        setUser(data.user)
        return
      }
    } catch (error) {
      // Backend not available, fall through to demo mode
      console.log('Backend not available, using demo mode')
    }

    // Demo mode authentication
    const demoUser = DEMO_USERS[username]
    if (demoUser && demoUser.password === password) {
      const demoToken = `demo_token_${Date.now()}`
      localStorage.setItem('auth_token', demoToken)
      localStorage.setItem('auth_user', JSON.stringify(demoUser.user))
      setToken(demoToken)
      setUser(demoUser.user)
      return
    }

    throw new Error('Invalid username or password')
  }

  const logout = () => {
    localStorage.removeItem('auth_token')
    localStorage.removeItem('auth_user')
    setToken(null)
    setUser(null)
  }

  const hasPermission = (requiredRole: 'admin' | 'operator' | 'viewer') => {
    if (!user) return false
    
    const roleHierarchy = { viewer: 0, operator: 1, admin: 2 }
    const userLevel = roleHierarchy[user.role]
    const requiredLevel = roleHierarchy[requiredRole]
    
    return userLevel >= requiredLevel
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user && !!token,
        isLoading,
        login,
        logout,
        hasPermission
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
