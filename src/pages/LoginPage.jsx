import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { login as apiLogin, register as apiRegister } from '../api/api'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate   = useNavigate()
  const [mode,   setMode]   = useState('login')  // 'login' | 'register'
  const [error,  setError]  = useState('')
  const [loading, setLoading] = useState(false)

  // Login form state
  const [loginData, setLoginData] = useState({ email: '', password: '' })

  // Register form state
  const [regData, setRegData] = useState({
    nom: '', prenom: '', email: '', password: '', commune: '',
  })

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await apiLogin(loginData.email, loginData.password)
      const token = res.token || res.jwt || res.accessToken || res
      login(token, { email: loginData.email })
      navigate('/')
    } catch (err) {
      setError(err.message || 'Email ou mot de passe incorrect')
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await apiRegister(regData)
      // Auto-login after register
      const res = await apiLogin(regData.email, regData.password)
      const token = res.token || res.jwt || res.accessToken || res
      login(token, { email: regData.email })
      navigate('/')
    } catch (err) {
      setError(err.message || 'Erreur lors de la création du compte')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-700 via-brand-600 to-emerald-500 flex items-center justify-center p-4">
      {/* Card */}
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 backdrop-blur rounded-3xl mb-4 text-4xl shadow-lg">
            🏛️
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">SUNU-MAIRIE</h1>
          <p className="text-white/80 mt-1">Assistant IA des démarches administratives</p>
        </div>

        {/* Form card */}
        <div className="bg-white rounded-3xl shadow-2xl p-8">
          {/* Tab switch */}
          <div className="flex bg-gray-100 rounded-2xl p-1 mb-6">
            <button
              onClick={() => { setMode('login'); setError('') }}
              className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
                mode === 'login' ? 'bg-white text-brand-600 shadow' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Se connecter
            </button>
            <button
              onClick={() => { setMode('register'); setError('') }}
              className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
                mode === 'register' ? 'bg-white text-brand-600 shadow' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Créer un compte
            </button>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm animate-fade-in">
              ⚠️ {error}
            </div>
          )}

          {/* LOGIN FORM */}
          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Adresse e-mail</label>
                <input
                  type="email"
                  className="input-field"
                  placeholder="votre@email.com"
                  value={loginData.email}
                  onChange={e => setLoginData(d => ({ ...d, email: e.target.value }))}
                  required
                  autoComplete="email"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Mot de passe</label>
                <input
                  type="password"
                  className="input-field"
                  placeholder="••••••••"
                  value={loginData.password}
                  onChange={e => setLoginData(d => ({ ...d, password: e.target.value }))}
                  required
                  autoComplete="current-password"
                />
              </div>
              <button type="submit" className="btn-primary w-full justify-center mt-2" disabled={loading}>
                {loading ? <Spinner /> : '🔓 Se connecter'}
              </button>
            </form>
          )}

          {/* REGISTER FORM */}
          {mode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Nom</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="DIALLO"
                    value={regData.nom}
                    onChange={e => setRegData(d => ({ ...d, nom: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Prénom</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Mamadou"
                    value={regData.prenom}
                    onChange={e => setRegData(d => ({ ...d, prenom: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Adresse e-mail</label>
                <input
                  type="email"
                  className="input-field"
                  placeholder="votre@email.com"
                  value={regData.email}
                  onChange={e => setRegData(d => ({ ...d, email: e.target.value }))}
                  required
                  autoComplete="email"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Mot de passe</label>
                <input
                  type="password"
                  className="input-field"
                  placeholder="Minimum 6 caractères"
                  value={regData.password}
                  onChange={e => setRegData(d => ({ ...d, password: e.target.value }))}
                  required
                  minLength={6}
                  autoComplete="new-password"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Commune</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Ex: Dakar Plateau"
                  value={regData.commune}
                  onChange={e => setRegData(d => ({ ...d, commune: e.target.value }))}
                />
              </div>
              <button type="submit" className="btn-primary w-full justify-center mt-2" disabled={loading}>
                {loading ? <Spinner /> : '✨ Créer mon compte'}
              </button>
            </form>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-white/60 text-sm mt-6">
          UADB × Mairie Sénégal — Assistant IA bilingue FR/Pulaar
        </p>
      </div>
    </div>
  )
}

function Spinner() {
  return (
    <span className="inline-flex items-center gap-2">
      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
      </svg>
      Chargement…
    </span>
  )
}
