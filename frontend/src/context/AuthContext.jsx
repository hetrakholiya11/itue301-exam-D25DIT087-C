import { createContext, useCallback, useContext, useState } from 'react'

const AuthContext = createContext(null)
const sessionKey = 'swiftparcel-session'
const homeByRole = {
  customer: '/my-parcels',
  agent: '/agent',
  admin: '/admin',
}

function readSession() {
  try {
    const session = JSON.parse(sessionStorage.getItem(sessionKey))
    if (session?.token && Object.hasOwn(homeByRole, session.customer?.role)) return session
  } catch {
    // A blocked or invalid storage entry can be treated as signed out.
  }
  return null
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession)

  const login = useCallback(({ customer, token }) => {
    const nextSession = { customer, token }
    try {
      sessionStorage.setItem(sessionKey, JSON.stringify(nextSession))
    } catch {
      // The current tab can still use the in-memory session.
    }
    setSession(nextSession)
  }, [])

  const logout = useCallback(() => {
    try {
      sessionStorage.removeItem(sessionKey)
    } catch {
      // Clear in-memory state even if browser storage is blocked.
    }
    setSession(null)
  }, [])

  const role = session?.customer.role ?? null
  const value = {
    customer: session?.customer ?? null,
    token: session?.token ?? null,
    role,
    homePath: homeByRole[role] ?? '/',
    login,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
