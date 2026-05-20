import { createContext, useContext, useState } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('sm_jwt'))
  const [user,  setUser]  = useState(() => {
    try { return JSON.parse(localStorage.getItem('sm_user') || 'null') }
    catch { return null }
  })

  const login = (jwt, userInfo) => {
    setToken(jwt)
    setUser(userInfo)
    localStorage.setItem('sm_jwt',  jwt)
    localStorage.setItem('sm_user', JSON.stringify(userInfo))
  }

  const logout = () => {
    setToken(null)
    setUser(null)
    localStorage.removeItem('sm_jwt')
    localStorage.removeItem('sm_user')
  }

  return (
    <AuthContext.Provider value={{ token, user, login, logout, isAuthenticated: !!token }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
