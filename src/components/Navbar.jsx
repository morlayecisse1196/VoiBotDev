import { useState, useRef } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { user, logout, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  if (!isAuthenticated) return null

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const linkClass = ({ isActive }) =>
    `px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
      isActive
        ? 'bg-brand-500 text-white shadow-sm'
        : 'text-gray-600 hover:text-brand-600 hover:bg-brand-50'
    }`

  return (
    <nav className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-gray-100 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">

        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5 font-bold text-brand-600 text-lg">
          <span className="text-2xl">🏛️</span>
          <span className="tracking-tight">SUNU-MAIRIE</span>
        </Link>

        {/* Desktop nav */}
        <div className="hidden sm:flex items-center gap-1">
          <NavLink to="/"      end className={linkClass}>🏠 Accueil</NavLink>
          <NavLink to="/chat"  className={linkClass}>💬 Assistant</NavLink>
          <NavLink to="/admin" className={linkClass}>⚙️ Admin</NavLink>
        </div>

        {/* User menu */}
        <div className="flex items-center gap-3">
          <span className="hidden sm:block text-sm text-gray-500 max-w-[160px] truncate">
            {user?.prenom ? `${user.prenom} ${user.nom ?? ''}`.trim() : user?.email ?? 'Citoyen'}
          </span>
          <button
            onClick={handleLogout}
            className="btn-ghost text-red-500 hover:bg-red-50 hover:text-red-600 text-sm px-3 py-1.5"
          >
            Déconnexion
          </button>

          {/* Mobile menu button */}
          <button
            onClick={() => setMenuOpen(o => !o)}
            className="sm:hidden btn-icon"
            aria-label="Menu"
          >
            {menuOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>

      {/* Mobile dropdown */}
      {menuOpen && (
        <div className="sm:hidden border-t border-gray-100 bg-white px-4 py-3 flex flex-col gap-1 animate-fade-in">
          <NavLink to="/"      end  className={linkClass} onClick={() => setMenuOpen(false)}>🏠 Accueil</NavLink>
          <NavLink to="/chat"       className={linkClass} onClick={() => setMenuOpen(false)}>💬 Assistant</NavLink>
          <NavLink to="/admin"      className={linkClass} onClick={() => setMenuOpen(false)}>⚙️ Admin</NavLink>
        </div>
      )}
    </nav>
  )
}
