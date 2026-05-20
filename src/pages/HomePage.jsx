import { useState, useRef, useCallback, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { speak, imageUrl } from '../api/api'
import { DOCUMENT_CARDS, CATEGORIES } from '../data/enseignement'

// ─── Composant carte document ──────────────────────────────────────────────────
function DocumentCard({ card, token }) {
  const [playing,    setPlaying]    = useState(false)
  const [loading,    setLoading]    = useState(false)
  const [imgError,   setImgError]   = useState(false)
  const audioRef     = useRef(null)   // instance Audio en cours
  const cachedUrlRef = useRef(null)   // URL blob mis en cache après 1er chargement

  const handleListen = useCallback(async () => {
    if (loading) return
    // Arrêter si déjà en lecture
    if (playing && audioRef.current) {
      audioRef.current.pause()
      setPlaying(false)
      return
    }
    // ── Lecture depuis le cache (2ème appel et suivants) ──────────────────────
    if (cachedUrlRef.current) {
      const audio = new Audio(cachedUrlRef.current)
      audioRef.current = audio
      audio.onended = () => setPlaying(false)
      audio.onerror = () => setPlaying(false)
      await audio.play()
      setPlaying(true)
      return
    }
    // ── Premier chargement : appel TTS avec le texte Pulaar ───────────────────
    setLoading(true)
    try {
      const blob = await speak(card.pulaarText, token)
      const url  = URL.createObjectURL(blob)
      cachedUrlRef.current = url          // mise en cache pour lecture suivante
      const audio = new Audio(url)
      audioRef.current = audio
      audio.onended = () => setPlaying(false)
      audio.onerror = () => setPlaying(false)
      await audio.play()
      setPlaying(true)
    } catch (err) {
      console.error('[DocumentCard] speak error', err)
    } finally {
      setLoading(false)
    }
  }, [card, token, loading, playing])

  // Nettoyage à l'unmount : pause + libération du blob mis en cache
  useEffect(() => () => {
    audioRef.current?.pause()
    if (cachedUrlRef.current) URL.revokeObjectURL(cachedUrlRef.current)
  }, [])

  const imgSrc = imgError ? null : imageUrl(card.image)

  return (
    <div className="card card-hover flex flex-col animate-slide-up group">
      {/* Image */}
      <div className={`relative h-52 bg-gradient-to-br ${card.colorClass} overflow-hidden`}>
        {imgSrc && (
          <img
            src={imgSrc}
            alt={card.title}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-500"
          />
        )}
        {/* Overlay gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

        {/* Category badge */}
        <span className="absolute top-3 left-3 badge bg-white/90 text-gray-700">
          {CATEGORIES.find(c => c.key === card.category)?.emoji} {card.category}
        </span>

        {/* DEM code badge */}
        {card.demCode && (
          <span className="absolute top-3 right-3 badge bg-brand-500 text-white font-bold">
            {card.demCode}
          </span>
        )}

        {/* Emoji overlay */}
        <span className="absolute bottom-3 left-4 text-3xl drop-shadow">{card.emoji}</span>
      </div>

      {/* Body */}
      <div className="flex flex-col flex-1 p-5 gap-3">
        <div>
          <h3 className="font-bold text-gray-900 text-lg leading-tight">{card.title}</h3>
          <p className="text-brand-600 text-sm font-medium mt-0.5">{card.subtitle}</p>
        </div>
        <p className="text-gray-600 text-sm leading-relaxed flex-1">{card.frDescription}</p>

        {/* Bouton Écouter en Pulaar */}
        <button
          onClick={handleListen}
          disabled={loading}
          className={`mt-auto flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl
            font-semibold text-sm transition-all duration-200 active:scale-95
            ${playing
              ? 'bg-brand-600 text-white shadow-md'
              : 'bg-brand-50 text-brand-700 hover:bg-brand-500 hover:text-white border border-brand-200 hover:border-brand-500 hover:shadow-md'
            }
            disabled:opacity-60 disabled:cursor-not-allowed`}
        >
          {loading ? (
            <><AudioSpinner /> Synthèse en cours…</>
          ) : playing ? (
            <><WaveIcon /> Écouter en Pulaar — Arrêter</>
          ) : (
            <><span className="text-base">🔊</span> Écouter en Pulaar</>
          )}
        </button>
      </div>
    </div>
  )
}

// ─── Wave animation ────────────────────────────────────────────────────────────
function WaveIcon() {
  return (
    <span className="flex items-end gap-[3px] h-4 text-white">
      {[1,2,3,4,5].map(i => (
        <span key={i} className="wave-bar bg-white" style={{ height: `${8 + (i % 3) * 4}px` }} />
      ))}
    </span>
  )
}

function AudioSpinner() {
  return (
    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  )
}

// ─── Page principale ───────────────────────────────────────────────────────────
export default function HomePage() {
  const { user, token } = useAuth()
  const navigate = useNavigate()
  const [activeCategory, setActiveCategory] = useState('all')

  const filtered = activeCategory === 'all'
    ? DOCUMENT_CARDS
    : DOCUMENT_CARDS.filter(c => c.category === activeCategory)

  const displayName = user?.prenom
    ? user.prenom
    : user?.email?.split('@')[0] ?? 'Citoyen'

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ── Hero header ── */}
      <header className="grad-header text-white">
        <div className="max-w-6xl mx-auto px-4 py-12 sm:py-16">
          <div className="max-w-2xl">
            <p className="text-white/70 text-sm font-medium uppercase tracking-widest mb-2">
              🏛️ SUNU-MAIRIE
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold leading-tight mb-3">
              Bienvenue, {displayName} 👋
            </h1>
            <p className="text-white/80 text-lg mb-8">
              Découvrez vos démarches administratives expliquées en <strong>Pulaar</strong>.
              Cliquez sur <em>Écouter</em> pour entendre chaque document dans votre langue.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => navigate('/chat')}
                className="inline-flex items-center gap-2 bg-white text-brand-700 font-bold px-6 py-3 rounded-2xl shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200 active:scale-95"
              >
                💬 Parler à l'assistant
              </button>
              <a
                href="#documents"
                className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 text-white font-semibold px-6 py-3 rounded-2xl transition-all duration-200"
              >
                📚 Voir les documents
              </a>
            </div>
          </div>
        </div>

        {/* Stats bar */}
        <div className="border-t border-white/20">
          <div className="max-w-6xl mx-auto px-4 py-4 flex flex-wrap gap-6">
            {[
              { n: DOCUMENT_CARDS.length, label: 'Documents expliqués' },
              { n: '🔊', label: 'Synthèse Pulaar' },
              { n: '24/7', label: 'Assistant disponible' },
            ].map(({ n, label }) => (
              <div key={label} className="flex items-center gap-2">
                <span className="text-xl font-bold">{n}</span>
                <span className="text-white/70 text-sm">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </header>

      {/* ── Catégories filter ── */}
      <div id="documents" className="sticky top-16 z-30 bg-white/90 backdrop-blur border-b border-gray-100 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-3 flex gap-2 overflow-x-auto scrollbar-hide">
          {CATEGORIES.map(cat => (
            <button
              key={cat.key}
              onClick={() => setActiveCategory(cat.key)}
              className={`flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold
                transition-all duration-200 active:scale-95 ${
                activeCategory === cat.key
                  ? 'bg-brand-500 text-white shadow-sm'
                  : 'bg-gray-100 text-gray-600 hover:bg-brand-50 hover:text-brand-700'
              }`}
            >
              {cat.emoji} {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Cards grid ── */}
      <section className="max-w-6xl mx-auto px-4 py-10">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-800">
            {activeCategory === 'all' ? 'Tous les documents' : activeCategory}
            <span className="ml-2 badge bg-brand-100 text-brand-700">{filtered.length}</span>
          </h2>
          <p className="text-sm text-gray-500 hidden sm:block">
            🔊 = Écouter l'explication en Pulaar
          </p>
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <span className="text-5xl mb-4 block">🔍</span>
            <p className="font-medium">Aucun document dans cette catégorie</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map(card => (
              <DocumentCard key={card.key} card={card} token={token} />
            ))}
          </div>
        )}
      </section>

      {/* ── Call to action bas de page ── */}
      <section className="bg-brand-600 text-white">
        <div className="max-w-4xl mx-auto px-4 py-12 text-center">
          <h2 className="text-2xl font-bold mb-3">Prêt à faire votre démarche ?</h2>
          <p className="text-white/80 mb-6 text-lg">
            Notre assistant IA bilingue vous guide étape par étape, en français et en Pulaar.
          </p>
          <button
            onClick={() => navigate('/chat')}
            className="inline-flex items-center gap-2 bg-white text-brand-700 font-bold px-8 py-4 rounded-2xl shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-200 text-lg active:scale-95"
          >
            💬 Commencer avec l'assistant →
          </button>
        </div>
      </section>
    </div>
  )
}
