import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'
import {
  getStats, getDocuments, ingestDocument, deleteDocument,
  getMairies, createMairie, updateMairie, deleteMairie,
  getFeedbacks, resolveFeedback,
} from '../api/api'

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({ icon, label, value, sub, colorClass = 'from-brand-500 to-brand-600' }) {
  return (
    <div className="card p-5 flex items-start gap-4">
      <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${colorClass} flex items-center justify-center text-xl text-white flex-shrink-0 shadow`}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-bold text-gray-900 leading-none">{value ?? '—'}</p>
        <p className="text-sm font-medium text-gray-700 mt-1">{label}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

// ─── Composant Tab ────────────────────────────────────────────────────────────
function Tab({ active, onClick, icon, label, badge }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold transition-all duration-200 whitespace-nowrap ${
        active
          ? 'bg-brand-500 text-white shadow-md'
          : 'text-gray-600 hover:bg-brand-50 hover:text-brand-700'
      }`}
    >
      {icon} {label}
      {badge > 0 && (
        <span className={`badge text-xs ${active ? 'bg-white text-brand-600' : 'bg-red-500 text-white'}`}>
          {badge}
        </span>
      )}
    </button>
  )
}

// ─── Confirmation dialog ──────────────────────────────────────────────────────
function ConfirmDialog({ message, onConfirm, onCancel }) {
  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && onCancel()}>
      <div className="bg-white rounded-3xl shadow-2xl p-6 max-w-sm w-full mx-4 animate-slide-up">
        <h3 className="font-bold text-gray-900 mb-2">Confirmer</h3>
        <p className="text-gray-600 mb-6">{message}</p>
        <div className="flex gap-3">
          <button onClick={onCancel}  className="btn-secondary flex-1 justify-center">Annuler</button>
          <button onClick={onConfirm} className="flex-1 btn-primary justify-center bg-red-500 hover:bg-red-600 border-none">Supprimer</button>
        </div>
      </div>
    </div>
  )
}

// ─── ONGLET STATS ─────────────────────────────────────────────────────────────
function StatsTab({ token }) {
  const [stats,   setStats]   = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getStats(token)
      .then(setStats)
      .catch(() => setStats(null))
      .finally(() => setLoading(false))
  }, [token])

  if (loading) return <div className="text-center py-16 text-gray-400"><Spin /> Chargement…</div>
  if (!stats)  return <div className="text-center py-16 text-gray-400">Impossible de charger les statistiques.</div>

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        <StatCard icon="💬" label="Conversations"        value={stats.totalConversations}       colorClass="from-brand-500 to-brand-600" />
        <StatCard icon="✉️" label="Messages échangés"   value={stats.totalMessages}            colorClass="from-blue-500 to-blue-600" />
        <StatCard icon="👤" label="Utilisateurs"         value={stats.totalUsers}               colorClass="from-purple-500 to-purple-600" />
        <StatCard icon="📄" label="Documents ingérés"   value={stats.totalDocuments}           colorClass="from-orange-500 to-amber-600" />
        <StatCard icon="🏛️" label="Mairies enregistrées" value={stats.totalMairies}           colorClass="from-teal-500 to-cyan-600" />
        <StatCard icon="⚠️" label="Feedbacks en attente" value={stats.feedbacksEnAttente}     colorClass="from-red-500 to-red-600" />
        <StatCard icon="✅" label="Taux de complétion"   value={`${stats.tauxCompletion ?? 0}%`} colorClass="from-green-500 to-emerald-600" />
        <StatCard icon="📅" label="Conv. cette semaine"  value={stats.conversationsCetteSemaine} colorClass="from-indigo-500 to-violet-600" />
      </div>

      {/* Top démarches */}
      {stats.top5Demarches?.length > 0 && (
        <div className="card p-6">
          <h3 className="font-bold text-gray-800 mb-4">🏆 Top 5 des démarches</h3>
          <div className="space-y-3">
            {stats.top5Demarches.map((d, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-lg bg-brand-100 text-brand-700 font-bold text-sm flex items-center justify-center flex-shrink-0">
                  {i + 1}
                </span>
                <div className="flex-1">
                  <div className="flex justify-between mb-1">
                    <span className="font-medium text-sm">{d.typeDeMarche}</span>
                    <span className="text-sm text-gray-500">{d.count}</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-brand-500 rounded-full"
                      style={{ width: `${Math.min(100, (d.count / (stats.top5Demarches[0]?.count || 1)) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── ONGLET DOCUMENTS ─────────────────────────────────────────────────────────
function DocumentsTab({ token }) {
  const [docs,    setDocs]    = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [confirm, setConfirm] = useState(null)

  // Upload form state
  const [file,    setFile]    = useState(null)
  const [nom,     setNom]     = useState('')
  const [type,    setType]    = useState('GENERAL')

  const load = useCallback(() => {
    setLoading(true)
    getDocuments(token)
      .then(d => setDocs(Array.isArray(d) ? d : []))
      .catch(() => setDocs([]))
      .finally(() => setLoading(false))
  }, [token])

  useEffect(() => { load() }, [load])

  const handleUpload = async (e) => {
    e.preventDefault()
    if (!file) return
    setUploading(true)
    try {
      await ingestDocument(file, nom || file.name, type, token)
      setFile(null); setNom(''); setType('GENERAL')
      load()
    } catch (err) {
      alert('Erreur lors de l\'ingestion : ' + err.message)
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (id) => {
    try {
      await deleteDocument(id, token)
      load()
    } catch (err) {
      alert('Erreur : ' + err.message)
    } finally {
      setConfirm(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* Upload form */}
      <div className="card p-6">
        <h3 className="font-bold text-gray-800 mb-4">📤 Ingérer un document PDF</h3>
        <form onSubmit={handleUpload} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Nom du document</label>
              <input type="text" className="input-field" value={nom} onChange={e => setNom(e.target.value)} placeholder="Ex: Guide des démarches 2024" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Type</label>
              <select className="input-field" value={type} onChange={e => setType(e.target.value)}>
                <option value="GENERAL">Général</option>
                <option value="DEMARCHE">Démarche</option>
                <option value="LEGISLATION">Législation</option>
                <option value="GUIDE">Guide</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Fichier PDF</label>
            <div className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all duration-200 ${
              file ? 'border-brand-400 bg-brand-50' : 'border-gray-300 hover:border-brand-400 hover:bg-brand-50'
            }`}>
              <input
                type="file"
                accept=".pdf"
                onChange={e => { setFile(e.target.files[0]); if (!nom) setNom(e.target.files[0]?.name ?? '') }}
                className="hidden"
                id="pdf-upload"
              />
              <label htmlFor="pdf-upload" className="cursor-pointer">
                <span className="text-3xl block mb-2">{file ? '✅' : '📄'}</span>
                <span className="text-sm font-medium text-gray-700">
                  {file ? file.name : 'Cliquer pour sélectionner un PDF'}
                </span>
                {file && <span className="text-xs text-gray-400 block mt-1">{(file.size / 1024).toFixed(0)} Ko</span>}
              </label>
            </div>
          </div>
          <button type="submit" className="btn-primary" disabled={!file || uploading}>
            {uploading ? <><Spin /> Ingestion en cours…</> : '📥 Ingérer le document'}
          </button>
        </form>
      </div>

      {/* Liste documents */}
      <div className="card">
        <div className="p-5 border-b border-gray-100">
          <h3 className="font-bold text-gray-800">📚 Documents ingérés ({docs.length})</h3>
        </div>
        {loading ? (
          <div className="p-10 text-center text-gray-400"><Spin /> Chargement…</div>
        ) : docs.length === 0 ? (
          <div className="p-10 text-center text-gray-400">Aucun document ingéré</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {docs.map(doc => (
              <div key={doc.id} className="flex items-center gap-4 px-5 py-4 hover:bg-gray-50 transition-colors">
                <span className="text-2xl flex-shrink-0">📄</span>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 truncate">{doc.nom || doc.name || 'Sans nom'}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {doc.type ?? ''} {doc.dateIngestion ? '• ' + new Date(doc.dateIngestion).toLocaleDateString('fr-SN') : ''}
                  </p>
                </div>
                <button
                  onClick={() => setConfirm(doc)}
                  className="flex-shrink-0 text-red-500 hover:text-red-700 hover:bg-red-50 p-2 rounded-lg transition-colors"
                >
                  🗑️
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {confirm && (
        <ConfirmDialog
          message={`Supprimer le document "${confirm.nom || confirm.name}" ?`}
          onConfirm={() => handleDelete(confirm.id)}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  )
}

// ─── ONGLET MAIRIES ───────────────────────────────────────────────────────────
function MairiesTab({ token }) {
  const [mairies,  setMairies]  = useState([])
  const [loading,  setLoading]  = useState(true)
  const [editing,  setEditing]  = useState(null)    // null | 'new' | {id,...}
  const [confirm,  setConfirm]  = useState(null)
  const [saving,   setSaving]   = useState(false)
  const [form, setForm] = useState({ nom: '', commune: '', adresse: '', telephone: '', email: '', horaires: '' })

  const load = useCallback(() => {
    setLoading(true)
    getMairies(token)
      .then(d => setMairies(Array.isArray(d) ? d : []))
      .catch(() => setMairies([]))
      .finally(() => setLoading(false))
  }, [token])

  useEffect(() => { load() }, [load])

  const openNew  = () => { setForm({ nom:'', commune:'', adresse:'', telephone:'', email:'', horaires:'' }); setEditing('new') }
  const openEdit = (m) => { setForm({ nom: m.nom||'', commune: m.commune||'', adresse: m.adresse||'', telephone: m.telephone||'', email: m.email||'', horaires: m.horaires||'' }); setEditing(m) }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (editing === 'new') await createMairie(form, token)
      else await updateMairie(editing.id, form, token)
      setEditing(null)
      load()
    } catch (err) {
      alert('Erreur : ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    try {
      await deleteMairie(id, token)
      load()
    } catch (err) {
      alert('Erreur : ' + err.message)
    } finally {
      setConfirm(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button onClick={openNew} className="btn-primary">+ Ajouter une mairie</button>
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400"><Spin /> Chargement…</div>
      ) : mairies.length === 0 ? (
        <div className="card p-12 text-center text-gray-400">
          <span className="text-5xl block mb-3">🏛️</span>
          <p>Aucune mairie enregistrée</p>
          <button onClick={openNew} className="btn-primary mt-4">+ Ajouter la première</button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {mairies.map(m => (
            <div key={m.id} className="card p-5 flex flex-col gap-3">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-bold text-gray-900">{m.nom}</h4>
                  <p className="text-brand-600 text-sm font-medium">{m.commune}</p>
                </div>
                <div className="flex gap-1.5">
                  <button onClick={() => openEdit(m)} className="btn-icon text-sm">✏️</button>
                  <button onClick={() => setConfirm(m)}  className="btn-icon text-sm text-red-500 hover:bg-red-50 hover:border-red-300">🗑️</button>
                </div>
              </div>
              <div className="space-y-1 text-sm text-gray-600">
                {m.adresse    && <p>📍 {m.adresse}</p>}
                {m.telephone  && <p>📞 {m.telephone}</p>}
                {m.email      && <p>✉️ {m.email}</p>}
                {m.horaires   && <p>🕐 {m.horaires}</p>}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal formulaire mairie */}
      {editing && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setEditing(null)}>
          <div className="panel sm:max-w-lg" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-gray-900 text-xl">
                {editing === 'new' ? '+ Nouvelle mairie' : `✏️ Modifier — ${editing.nom}`}
              </h3>
              <button onClick={() => setEditing(null)} className="btn-icon">✕</button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              {[
                { key: 'nom',       label: 'Nom de la mairie',  required: true },
                { key: 'commune',   label: 'Commune',           required: true },
                { key: 'adresse',   label: 'Adresse',           required: false },
                { key: 'telephone', label: 'Téléphone',         required: false },
                { key: 'email',     label: 'Email',             required: false },
                { key: 'horaires',  label: 'Horaires d\'ouverture', required: false },
              ].map(f => (
                <div key={f.key}>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    {f.label} {f.required && <span className="text-red-500">*</span>}
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    value={form[f.key]}
                    onChange={e => setForm(v => ({ ...v, [f.key]: e.target.value }))}
                    required={f.required}
                  />
                </div>
              ))}
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setEditing(null)} className="btn-secondary flex-1 justify-center">Annuler</button>
                <button type="submit" className="btn-primary flex-1 justify-center" disabled={saving}>
                  {saving ? <><Spin /> Sauvegarde…</> : '✅ Sauvegarder'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirm && (
        <ConfirmDialog
          message={`Supprimer la mairie "${confirm.nom}" ?`}
          onConfirm={() => handleDelete(confirm.id)}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  )
}

// ─── ONGLET FEEDBACKS ─────────────────────────────────────────────────────────
function FeedbacksTab({ token, onCountChange }) {
  const [feedbacks, setFeedbacks] = useState([])
  const [loading,   setLoading]   = useState(true)
  const [filter,    setFilter]    = useState('pending')  // 'pending' | 'all'

  const load = useCallback(() => {
    setLoading(true)
    getFeedbacks(token)
      .then(d => {
        const arr = Array.isArray(d) ? d : []
        setFeedbacks(arr)
        onCountChange(arr.filter(f => !f.resolu).length)
      })
      .catch(() => setFeedbacks([]))
      .finally(() => setLoading(false))
  }, [token, onCountChange])

  useEffect(() => { load() }, [load])

  const handleResolve = async (id) => {
    try {
      await resolveFeedback(id, token)
      load()
    } catch (err) {
      alert('Erreur : ' + err.message)
    }
  }

  const displayed = filter === 'pending' ? feedbacks.filter(f => !f.resolu) : feedbacks

  return (
    <div className="space-y-4">
      {/* Filter */}
      <div className="flex gap-2">
        {[
          { key: 'pending', label: `En attente (${feedbacks.filter(f => !f.resolu).length})` },
          { key: 'all',     label: `Tous (${feedbacks.length})` },
        ].map(f => (
          <button key={f.key} onClick={() => setFilter(f.key)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
              filter === f.key ? 'bg-brand-500 text-white shadow' : 'bg-gray-100 text-gray-600 hover:bg-brand-50 hover:text-brand-700'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400"><Spin /> Chargement…</div>
      ) : displayed.length === 0 ? (
        <div className="card p-12 text-center text-gray-400">
          <span className="text-5xl block mb-3">✅</span>
          <p>Aucun signalement {filter === 'pending' ? 'en attente' : ''}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {displayed.map(fb => (
            <div key={fb.id} className={`card p-5 flex gap-4 ${fb.resolu ? 'opacity-60' : ''}`}>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2">
                  <span className={`badge ${fb.resolu ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                    {fb.resolu ? '✅ Résolu' : '⚠️ En attente'}
                  </span>
                  <span className="text-xs text-gray-400">
                    {fb.dateSignalement ? new Date(fb.dateSignalement).toLocaleDateString('fr-SN') : ''}
                  </span>
                </div>
                <p className="text-sm font-medium text-gray-700 mb-1">
                  <span className="text-red-500">Signalé :</span> {fb.texteOriginal || fb.textePulaarOriginal || '—'}
                </p>
                {fb.traductionSuggeree && (
                  <p className="text-sm text-green-700">
                    <span className="font-medium">Suggestion :</span> {fb.traductionSuggeree}
                  </p>
                )}
                {fb.commentaire && (
                  <p className="text-xs text-gray-500 mt-1 italic">💬 {fb.commentaire}</p>
                )}
              </div>
              {!fb.resolu && (
                <button
                  onClick={() => handleResolve(fb.id)}
                  className="btn-secondary text-sm flex-shrink-0 self-start"
                >
                  ✅ Résoudre
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Spinner ──────────────────────────────────────────────────────────────────
function Spin() {
  return (
    <svg className="inline animate-spin h-5 w-5 mr-2 text-brand-500" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  )
}

// ─── PAGE PRINCIPALE ADMIN ────────────────────────────────────────────────────
export default function AdminPage() {
  const { token } = useAuth()
  const [activeTab, setActiveTab] = useState('stats')
  const [feedbackCount, setFeedbackCount] = useState(0)

  const tabs = [
    { key: 'stats',     icon: '📊', label: 'Statistiques' },
    { key: 'documents', icon: '📄', label: 'Documents' },
    { key: 'mairies',   icon: '🏛️', label: 'Mairies' },
    { key: 'feedbacks', icon: '⚠️', label: 'Signalements', badge: feedbackCount },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="grad-header text-white px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-2xl font-bold mb-1">⚙️ Administration</h1>
          <p className="text-white/70">Gestion du système Sunu-Mairie</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b border-gray-100 shadow-sm sticky top-16 z-20">
        <div className="max-w-6xl mx-auto px-4 py-3 flex gap-2 overflow-x-auto">
          {tabs.map(t => (
            <Tab
              key={t.key}
              active={activeTab === t.key}
              onClick={() => setActiveTab(t.key)}
              icon={t.icon}
              label={t.label}
              badge={t.badge}
            />
          ))}
        </div>
      </div>

      {/* Contenu */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        {activeTab === 'stats'     && <StatsTab     token={token} />}
        {activeTab === 'documents' && <DocumentsTab token={token} />}
        {activeTab === 'mairies'   && <MairiesTab   token={token} />}
        {activeTab === 'feedbacks' && <FeedbacksTab token={token} onCountChange={setFeedbackCount} />}
      </div>
    </div>
  )
}
