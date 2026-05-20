import { useState, useEffect, useRef, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'
import {
  getConversations, getMessages, getRecap, speak,
  checkVoiceStatus, API_BASE,
} from '../api/api'
import { FORM_SCHEMAS } from '../data/forms'

// ─── Constantes ──────────────────────────────────────────────────────────────

const MAX_EXCHANGES = 8

const CATEGORIES_TUILES = [
  {
    key: 'categorie_etat_civil', title: 'État Civil', emoji: '📄',
    desc: 'Actes officiels de naissance, mariage et décès',
    sousDemarches: [
      { key: 'acte_naissance',       label: 'Acte de naissance',       msg: "Je veux obtenir un acte de naissance" },
      { key: 'acte_mariage',         label: 'Acte de mariage',         msg: "Je veux obtenir un acte de mariage" },
      { key: 'acte_deces',           label: 'Déclaration de décès',    msg: "Je veux déclarer un décès" },
      { key: 'certificat_naissance', label: 'Certificat de naissance', msg: "Je veux un certificat de naissance" },
      { key: 'certificat_celibat',   label: 'Certificat de célibat',   msg: "Je veux un certificat de célibat" },
    ],
  },
  {
    key: 'categorie_residence', title: 'Résidence', emoji: '🏠',
    desc: "Justificatifs de domicile et changement d'adresse",
    sousDemarches: [
      { key: 'certificat_residence', label: 'Certificat de résidence', msg: "Je veux un certificat de résidence" },
      { key: 'changement_adresse',   label: "Changement d'adresse",   msg: "Je veux faire un changement d'adresse" },
    ],
  },
  {
    key: 'categorie_social', title: 'Social & Aide', emoji: '🤝',
    desc: "Aides sociales et certificats d'indigence",
    sousDemarches: [
      { key: 'certificat_indigence', label: "Certificat d'indigence", msg: "Je veux un certificat d'indigence" },
    ],
  },
  {
    key: 'categorie_urbanisme', title: 'Construction', emoji: '🏗️',
    desc: 'Permis, certificats et attestations foncières',
    sousDemarches: [
      { key: 'permis_construire',    label: 'Permis de construire',     msg: "Je veux un permis de construire" },
      { key: 'certificat_urbanisme', label: "Certificat d'urbanisme",   msg: "Je veux un certificat d'urbanisme" },
      { key: 'attestation_fonciere', label: 'Attestation foncière',     msg: "Je veux une attestation foncière" },
    ],
  },
  {
    key: 'categorie_gestion', title: 'Documents Admin.', emoji: '🗂️',
    desc: 'Casier judiciaire et légalisation de documents',
    sousDemarches: [
      { key: 'casier_judiciaire',     label: 'Casier judiciaire',         msg: "Je veux mon casier judiciaire" },
      { key: 'legalisation_document', label: 'Légalisation de document',  msg: "Je veux légaliser un document" },
    ],
  },
]

const DEM_IMAGES = {
  'DEM-01': { main: 'acte_naissance',        docs: ['acte_naissance', 'vignette_fiscale', 'livret_famille'] },
  'DEM-02': { main: 'bebe_nouveau_ne',        docs: ['bebe_nouveau_ne', 'certificat_naissance', 'livret_famille'] },
  'DEM-03': { main: 'couple_mariage',         docs: ['couple_mariage', 'livret_famille', 'vignette_fiscale'] },
  'DEM-04': { main: 'bougie_deuil',           docs: ['bougie_deuil', 'acte_deces', 'carte_identite'] },
  'DEM-05': { main: 'certificat_celibat',     docs: ['certificat_celibat', 'carte_identite', 'vignette_fiscale'] },
  'DEM-06': { main: 'legalisation_document',  docs: ['legalisation_document', 'carte_identite'] },
  'DEM-07': { main: 'carte_identite',         docs: ['acte_naissance', 'carte_identite', 'vignette_fiscale'] },
  'DEM-08': { main: 'certificat_residence',   docs: ['certificat_residence', 'carte_identite'] },
  'DEM-09': { main: 'certificat_indigence',   docs: ['indigent_aide', 'carte_identite'] },
  'DEM-10': { main: 'casier_judiciaire',      docs: ['carte_identite', 'acte_naissance'] },
  'DEM-11': { main: 'permis_construire',      docs: ['terrain_vide', 'permis_construire', 'carte_identite'] },
  'DEM-12': { main: 'certificat_urbanisme',   docs: ['terrain_vide', 'carte_identite'] },
  'DEM-13': { main: 'attestation_fonciere',   docs: ['terrain_vide', 'carte_identite'] },
  'DEM-14': { main: 'changement_adresse',     docs: ['changement_adresse', 'carte_identite'] },
  'DEM-15': { main: 'attestation_fonciere',   docs: ['terrain_vide', 'vignette_fiscale'] },
}

// ─── Utilitaires ──────────────────────────────────────────────────────────────

function newUUID() {
  return ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, c =>
    (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)
  )
}

function looksLikePulaar(txt) {
  if (!txt) return false
  if (/[ɗɓŋƴɲ]/.test(txt)) return true
  const kw = ['njahen', 'baabaajo', 'baayiraa', 'yaayiraa', 'nikaah', 'yiɗi', ' yidi ',
    'wadde ', 'waɗde', 'soodde', 'soodude', 'minen ', 'wallam', 'kaarta',
    'kaarte', 'akti ', 'maayde', 'dewgal', 'mi acc', 'mi ɓeyd', 'biɗo']
  return kw.some(w => txt.toLowerCase().includes(w))
}

function detectDemCode(text) {
  if (!text) return null
  const t = text.toLowerCase()
  const m = t.match(/dem-(\d{2})/)
  if (m) return `DEM-${m[1]}`
  if (/d[eé]c[eè]s|maayde/.test(t)) return 'DEM-04'
  if (/acte\s+de\s+naissance|jibinol/.test(t)) return 'DEM-01'
  if (/acte\s+de\s+mariage|nikaahu/.test(t)) return 'DEM-03'
  if (/certificat\s+de\s+r[eé]sidence/.test(t)) return 'DEM-08'
  if (/c[eé]libat/.test(t)) return 'DEM-05'
  return null
}

function formatInline(txt) {
  return txt
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code class="bg-gray-100 text-xs px-1 rounded font-mono">$1</code>')
}

function mdToHtml(text) {
  if (!text) return ''
  const escaped = text
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const lines = escaped.split('\n')
  let html = ''
  let inList = false
  for (const line of lines) {
    if (/^#{3}\s/.test(line)) {
      if (inList) { html += '</ul>'; inList = false }
      html += `<p class="font-bold text-sm mt-2 mb-0.5">${formatInline(line.replace(/^#{3}\s/, ''))}</p>`
    } else if (/^#{2}\s/.test(line)) {
      if (inList) { html += '</ul>'; inList = false }
      html += `<p class="font-semibold text-sm mt-2 mb-0.5">${formatInline(line.replace(/^#{2}\s/, ''))}</p>`
    } else if (/^#{1}\s/.test(line)) {
      if (inList) { html += '</ul>'; inList = false }
      html += `<p class="font-semibold text-sm mt-2 mb-0.5">${formatInline(line.replace(/^#{1}\s/, ''))}</p>`
    } else if (/^[-*]\s/.test(line)) {
      if (!inList) { html += '<ul class="my-1.5 space-y-0.5 pl-3">'; inList = true }
      html += `<li class="text-sm list-disc ml-2">${formatInline(line.replace(/^[-*]\s/, ''))}</li>`
    } else if (line.trim() === '') {
      if (inList) { html += '</ul>'; inList = false }
      html += '<div class="h-1.5"></div>'
    } else {
      if (inList) { html += '</ul>'; inList = false }
      html += `<span class="block text-sm leading-relaxed">${formatInline(line)}</span>`
    }
  }
  if (inList) html += '</ul>'
  return html
}

function injectImagesInHtml(html) {
  return html.replace(/\[IMAGE:([a-z0-9_]+)\]/gi, (_, key) => {
    const jpgSrc = `${API_BASE}/images/${key}.jpg`
    const pngSrc = `${API_BASE}/images/${key}.png`
    const label  = key.replace(/_/g, ' ')
    return `<span class="chat-img-wrap">
      <img src="${jpgSrc}" alt="${label}"
        onerror="if(this.src.indexOf('.jpg')>-1){this.src='${pngSrc}';}else{this.closest('.chat-img-wrap').style.display='none';}"
        class="chat-img">
      <span class="chat-img-label">${label}</span>
    </span>`
  })
}

function parseMarkers(text) {
  const markers = []
  let clean = text
  if (clean.includes('[OUI_NON]')) {
    markers.push({ type: 'yesno' })
    clean = clean.replace(/\[OUI_NON\]/gi, '')
  }
  const formRe = /\[FORM:([^\]]+)\]/gi
  let m
  while ((m = formRe.exec(text)) !== null) {
    const k = m[1].toUpperCase()
    if (k === 'DONE')        markers.push({ type: 'form_done' })
    else if (k === 'CLOSE')  markers.push({ type: 'form_close' })
    else                     markers.push({ type: 'form', key: m[1].toLowerCase() })
  }
  clean = clean.replace(/\[FORM:[^\]]+\]/gi, '')
  const fieldRe = /\[FIELD:([^=\]]+)=([^\]]*)\]/gi
  while ((m = fieldRe.exec(text)) !== null) markers.push({ type: 'field', k: m[1], v: m[2] })
  clean = clean.replace(/\[FIELD:[^\]]+\]/gi, '')
  if (clean.includes('[MODE_ENSEIGN]')) {
    markers.push({ type: 'enseign' })
    clean = clean.replace(/\[MODE_ENSEIGN\]/gi, '')
  }
  return { clean: clean.trim(), markers }
}

const fmtTimer = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

// ─── Hook TTS par bulle ───────────────────────────────────────────────────────

function useBubbleTTS(token) {
  const [state, setState] = useState('idle')
  const audioRef = useRef(null)

  const play = useCallback(async (text) => {
    if (!text) return
    if (state === 'playing') {
      audioRef.current?.pause()
      audioRef.current = null
      setState('idle')
      return
    }
    setState('loading')
    try {
      const blob  = await speak(text, token)
      const url   = URL.createObjectURL(blob)
      const audio = new Audio(url)
      audioRef.current = audio
      audio.onended = () => { URL.revokeObjectURL(url); setState('idle') }
      audio.onerror = () => { URL.revokeObjectURL(url); setState('idle') }
      await audio.play()
      setState('playing')
    } catch {
      setState('idle')
    }
  }, [state, token])

  useEffect(() => () => { audioRef.current?.pause() }, [])
  return { state, play }
}

// ─── WaveIcon ─────────────────────────────────────────────────────────────────

function WaveIcon() {
  return (
    <span className="flex items-end gap-[2px] h-3.5 text-brand-500">
      {[6, 9, 5, 8, 6].map((h, i) => (
        <span key={i} className="wave-bar" style={{ height: `${h}px`, backgroundColor: 'currentColor' }} />
      ))}
    </span>
  )
}

// ─── SignalButton ─────────────────────────────────────────────────────────────

function SignalButton({ textFR, textPulaar, convId }) {
  const [showModal, setShowModal] = useState(false)
  const [done,      setDone]      = useState(false)

  const doSignal = async () => {
    try {
      await fetch(`${API_BASE}/api/feedback/traduction`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ texteFrancais: textFR || '', textePulaar: textPulaar || '', conversationId: convId || '' }),
      })
    } catch { /* silencieux */ }
    setDone(true)
    setShowModal(false)
  }

  return (
    <>
      <button
        onClick={() => !done && setShowModal(true)}
        className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-full border transition-all ${
          done
            ? 'border-green-200 text-green-600 bg-green-50'
            : 'border-orange-200 text-orange-500 hover:bg-orange-50 hover:border-orange-300'
        }`}
      >
        {done ? '✓ Signalé' : '⚠️ Signaler'}
      </button>

      {showModal && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-[600] animate-fade-in"
          onClick={() => setShowModal(false)}
        >
          <div
            className="bg-white rounded-2xl p-6 max-w-xs mx-4 shadow-2xl animate-slide-up"
            onClick={e => e.stopPropagation()}
          >
            <p className="text-3xl text-center mb-2">⚠️</p>
            <h4 className="text-base font-bold text-center text-gray-900 mb-1">Signaler cette traduction ?</h4>
            <p className="text-xs text-gray-500 text-center mb-5 leading-relaxed">
              Vos retours nous aident à améliorer la qualité des traductions en Pulaar.
            </p>
            <div className="flex gap-2">
              <button onClick={() => setShowModal(false)} className="btn-secondary flex-1 justify-center text-sm py-2">
                Annuler
              </button>
              <button
                onClick={doSignal}
                className="flex-1 py-2 text-sm bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-xl transition-all"
              >
                Signaler
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

// ─── ProgressStrip ────────────────────────────────────────────────────────────

function ProgressStrip({ count }) {
  if (count === 0) return null
  return (
    <div className="flex items-center gap-2 px-4 py-1.5 bg-white border-b border-gray-100 flex-shrink-0">
      <div className="flex gap-1.5 items-center">
        {Array.from({ length: MAX_EXCHANGES }, (_, i) => (
          <span
            key={i}
            className={`rounded-full transition-all duration-300 ${
              i < count ? 'bg-brand-500 w-2.5 h-2.5' : 'bg-gray-200 w-2 h-2'
            }`}
          />
        ))}
      </div>
      <span className="text-[10px] text-gray-400">Échange {count}</span>
    </div>
  )
}

// ─── AudioPreviewBar ──────────────────────────────────────────────────────────

function AudioPreviewBar({ url, label, onClose, onSend, loading }) {
  if (!url) return null
  return (
    <div className="mx-4 mb-2 p-2.5 bg-brand-50 border border-brand-200 rounded-xl flex items-center gap-2 animate-slide-up flex-shrink-0">
      <span className="text-xs text-brand-700 font-medium flex-shrink-0 max-w-[90px] truncate">
        🎙 {label}
      </span>
      <audio controls src={url} className="flex-1 h-7 min-w-0" preload="metadata" />
      <button
        onClick={onSend}
        disabled={loading}
        className="flex-shrink-0 px-3 py-1 bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold rounded-lg transition-all disabled:opacity-50"
      >
        ➤ Envoyer
      </button>
      <button
        onClick={onClose}
        className="flex-shrink-0 w-6 h-6 rounded-full bg-white border border-gray-200 text-gray-400 hover:text-red-500 text-xs flex items-center justify-center transition-all"
      >
        ✕
      </button>
    </div>
  )
}

// ─── ChatBubble ───────────────────────────────────────────────────────────────

function ChatBubble({ msg, token, convId, onShowRecap }) {
  const isUser     = msg.role === 'user'
  const isError    = msg.role === 'error'
  const isTyping   = !!msg.typing
  const isBilingual = !isUser && !isTyping && !isError && msg.text && msg.textPulaar

  const { state: ttsState, play: playTTS } = useBubbleTTS(token)
  const ttsText = msg.textPulaar || msg.text || ''

  const agentHtml = !isUser && !isTyping && !isError && msg.text
    ? injectImagesInHtml(mdToHtml(msg.text))
    : null

  if (isError) {
    return (
      <div className="flex justify-center px-4 animate-slide-up">
        <div className="bg-red-50 border border-red-200 text-red-600 rounded-xl px-4 py-2.5 text-sm max-w-[85%]">
          {msg.text}
        </div>
      </div>
    )
  }

  return (
    <div className={`flex gap-2.5 animate-slide-up ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      <div className={`flex-shrink-0 w-8 h-8 rounded-xl flex items-center justify-center text-sm shadow-sm ${
        isUser ? 'bg-brand-500 text-white' : 'bg-white border-2 border-brand-100'
      }`}>
        {isUser ? '👤' : '🏛️'}
      </div>

      <div className={`flex flex-col gap-1 ${isUser ? 'items-end' : 'items-start'} max-w-[80%]`}>
        {isTyping ? (
          <div className="bubble-agent flex items-center gap-1.5 py-3.5 px-5">
            <span className="typing-dot w-2 h-2 rounded-full bg-brand-400" />
            <span className="typing-dot w-2 h-2 rounded-full bg-brand-400" />
            <span className="typing-dot w-2 h-2 rounded-full bg-brand-400" />
          </div>
        ) : isUser ? (
          <div className="bubble-user text-sm leading-relaxed">{msg.text}</div>
        ) : isBilingual ? (
          <div className="bubble-agent space-y-3 w-full">
            <div className="border-l-4 border-purple-300 pl-3">
              <span className="text-[10px] font-bold text-purple-500 mb-1 block uppercase tracking-wide">🇫🇷 Français</span>
              <div className="text-gray-700 text-sm leading-relaxed chat-md" dangerouslySetInnerHTML={{ __html: agentHtml }} />
            </div>
            <div className="border-l-4 border-brand-300 pl-3">
              <span className="text-[10px] font-bold text-brand-500 mb-1 block uppercase tracking-wide">🌍 Pulaar</span>
              <p className="text-emerald-800 text-sm leading-relaxed italic">{msg.textPulaar}</p>
            </div>
          </div>
        ) : (
          <div
            className="bubble-agent text-sm leading-relaxed chat-md"
            dangerouslySetInnerHTML={{ __html: agentHtml || `<span>${msg.text || ''}</span>` }}
          />
        )}

        {!isUser && !isTyping && (
          <div className="flex flex-wrap items-center gap-1.5 mt-0.5 pl-1">
            {ttsText && (
              <button
                onClick={() => playTTS(ttsText)}
                disabled={ttsState === 'loading'}
                title={ttsState === 'playing' ? 'Arrêter' : 'Écouter en Pulaar'}
                className={`flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-full border transition-all duration-200 ${
                  ttsState === 'playing'
                    ? 'border-brand-400 text-brand-600 bg-brand-50 shadow-sm'
                    : ttsState === 'loading'
                    ? 'border-gray-200 text-gray-300 cursor-not-allowed'
                    : 'border-gray-200 text-gray-500 hover:border-brand-300 hover:text-brand-600 hover:bg-brand-50'
                }`}
              >
                {ttsState === 'loading' ? (
                  <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                  </svg>
                ) : ttsState === 'playing' ? (
                  <WaveIcon />
                ) : (
                  <span>🔊</span>
                )}
                <span>{ttsState === 'playing' ? 'Stop' : ttsState === 'loading' ? '…' : 'Écouter'}</span>
              </button>
            )}
            {isBilingual && (
              <SignalButton textFR={msg.text} textPulaar={msg.textPulaar} convId={convId} />
            )}
            {msg.demCode && (
              <button
                onClick={() => onShowRecap(msg.demCode)}
                className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-full border border-brand-200 bg-brand-50 text-brand-600 hover:bg-brand-100 hover:border-brand-300 transition-all"
              >
                📋 Récapitulatif
              </button>
            )}
          </div>
        )}

        <span className="text-[10px] text-gray-400 px-1">{msg.time}</span>
      </div>
    </div>
  )
}

// ─── FormPanel ────────────────────────────────────────────────────────────────

function FormPanel({ formKey, prefill, token, convId, onClose, onSubmitDone }) {
  const schema = FORM_SCHEMAS[formKey]
  const [values,     setValues]     = useState(() => {
    const init = {}
    schema?.fields.forEach(f => { init[f.key] = prefill?.[f.key] ?? '' })
    return init
  })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!prefill) return
    setValues(v => ({ ...v, ...prefill }))
  }, [prefill])

  if (!schema) return null

  const required = schema.fields.filter(f => f.required)
  const filled   = required.filter(f => values[f.key]?.trim()).length
  const pct      = required.length > 0 ? Math.round((filled / required.length) * 100) : 0

  const colorMap = {
    blue: 'from-blue-500 to-blue-600', purple: 'from-purple-500 to-purple-600',
    red: 'from-red-500 to-red-600',    green:  'from-emerald-500 to-green-600',
    teal: 'from-teal-500 to-cyan-600', pink:   'from-pink-500 to-rose-600',
    slate: 'from-slate-600 to-slate-700', yellow: 'from-yellow-500 to-amber-600',
    emerald: 'from-emerald-500 to-emerald-600', orange: 'from-orange-500 to-amber-500',
  }
  const grad = colorMap[schema.color] || 'from-brand-500 to-brand-600'

  const handleSubmit = async () => {
    setSubmitting(true)
    try {
      await fetch(`${API_BASE}/api/demandes`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body:    JSON.stringify({ typeDeMarche: formKey, champsFilled: values, conversationId: convId }),
      })
    } catch { /* continuer quand même */ }
    setSubmitting(false)
    onSubmitDone(values)
  }

  return (
    <div
      className="fixed inset-0 bg-black/50 z-[300] flex items-end sm:items-center justify-center animate-fade-in"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div
        className="bg-white rounded-t-3xl sm:rounded-3xl w-full sm:max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className={`px-6 pt-6 pb-5 rounded-t-3xl bg-gradient-to-r ${grad} text-white`}>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-white/70 text-xs mb-0.5">{schema.icon} Formulaire guidé</p>
              <h3 className="text-xl font-bold">{schema.title}</h3>
            </div>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-xl bg-white/20 hover:bg-white/30 text-white transition-all">✕</button>
          </div>
          <div className="mt-3">
            <div className="flex justify-between text-xs text-white/80 mb-1">
              <span>Progression</span>
              <span>{filled} / {required.length} champs requis</span>
            </div>
            <div className="h-2 bg-white/30 rounded-full overflow-hidden">
              <div className="h-full bg-white rounded-full transition-all duration-500 ease-out" style={{ width: `${pct}%` }} />
            </div>
          </div>
        </div>

        <div className="p-6 space-y-4">
          <div className="space-y-3 max-h-[42vh] overflow-y-auto pr-1">
            {schema.fields.map(f => (
              <div key={f.key}>
                <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wide">
                  {f.label} {f.required && <span className="text-red-400">*</span>}
                </label>
                <input
                  type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'}
                  value={values[f.key]}
                  onChange={e => setValues(v => ({ ...v, [f.key]: e.target.value }))}
                  placeholder={f.label}
                  className={`input-field text-sm transition-all duration-300 ${
                    prefill?.[f.key] ? 'border-brand-400 bg-brand-50 ring-1 ring-brand-300/30' : ''
                  }`}
                />
              </div>
            ))}
          </div>

          {schema.docs?.length > 0 && (
            <div className="p-3 bg-amber-50 border border-amber-100 rounded-xl">
              <p className="text-xs font-bold text-amber-700 mb-1.5 uppercase tracking-wide">📎 Documents à apporter</p>
              <ul className="space-y-1">
                {schema.docs.map((doc, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-xs text-amber-700">
                    <span className="text-amber-400 mt-0.5 flex-shrink-0">▸</span> {doc}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {schema.note && <p className="text-xs text-gray-400 italic">ℹ️ {schema.note}</p>}

          <div className="flex gap-2 pt-2">
            <button onClick={onClose} className="btn-secondary flex-1 justify-center">Annuler</button>
            <button
              onClick={handleSubmit}
              disabled={filled < required.length || submitting}
              className="btn-primary flex-1 justify-center"
            >
              {submitting ? (
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                </svg>
              ) : '✅ Soumettre'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── RecapPanel ───────────────────────────────────────────────────────────────

function RecapPanel({ demCode, token, onClose }) {
  const [data,    setData]    = useState(null)
  const [loading, setLoading] = useState(true)
  const [checked, setChecked] = useState({})
  const demInfo = DEM_IMAGES[demCode] || null

  useEffect(() => {
    const cKey = `recap_${demCode}`
    try {
      const cached = JSON.parse(localStorage.getItem(cKey) || 'null')
      if (cached) { setData(cached); setLoading(false); return }
    } catch { /* ignore */ }
    getRecap(demCode, token)
      .then(d => {
        setData(d)
        try { localStorage.setItem(cKey, JSON.stringify(d)) } catch { /* ignore */ }
      })
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [demCode, token])

  return (
    <div
      className="fixed inset-0 bg-black/50 z-[200] flex items-end sm:items-center justify-center animate-fade-in"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div
        className="bg-white rounded-t-3xl sm:rounded-3xl w-full sm:max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="px-6 pt-6 pb-5 bg-gradient-to-r from-brand-600 to-brand-500 rounded-t-3xl text-white">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-white/70 text-xs mb-0.5">📋 Récapitulatif</p>
              <h3 className="text-xl font-bold">{demCode}</h3>
            </div>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-xl bg-white/20 hover:bg-white/30 text-white transition-all">✕</button>
          </div>
          {demInfo?.main && (
            <img
              src={`${API_BASE}/images/${demInfo.main}.jpg`}
              alt={demInfo.main}
              onError={e => { e.currentTarget.style.display = 'none' }}
              className="mt-3 w-full h-28 object-cover rounded-xl opacity-80"
            />
          )}
        </div>

        <div className="p-6">
          {loading && (
            <div className="text-center py-10 text-gray-400">
              <svg className="animate-spin h-7 w-7 mx-auto mb-2 text-brand-500" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
              </svg>
              Chargement du récapitulatif…
            </div>
          )}
          {!loading && !data && (
            <p className="text-center text-gray-400 py-8">Aucune information disponible pour {demCode}.</p>
          )}
          {!loading && data && (
            <div className="space-y-5">
              {data.titre && <p className="font-bold text-brand-600 text-lg leading-snug">{data.titre}</p>}
              {data.description && <p className="text-gray-600 text-sm leading-relaxed">{data.description}</p>}
              {data.documents?.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-gray-600 mb-2.5 uppercase tracking-wide">📎 Documents requis</p>
                  <ul className="space-y-2.5">
                    {data.documents.map((doc, i) => {
                      const imgKey = demInfo?.docs?.[i] || null
                      return (
                        <li key={i} className="flex items-center gap-3 p-2 rounded-xl hover:bg-gray-50 transition-all">
                          {imgKey && (
                            <img
                              src={`${API_BASE}/images/${imgKey}.jpg`}
                              alt={imgKey}
                              onError={e => { e.currentTarget.style.display = 'none' }}
                              className="w-10 h-10 rounded-lg object-cover flex-shrink-0 border border-gray-100 shadow-sm"
                            />
                          )}
                          <label
                            htmlFor={`doc-${demCode}-${i}`}
                            className={`flex-1 text-sm cursor-pointer select-none transition-all ${
                              checked[i] ? 'line-through text-gray-400' : 'text-gray-700'
                            }`}
                          >
                            {doc}
                          </label>
                          <input
                            id={`doc-${demCode}-${i}`}
                            type="checkbox"
                            checked={!!checked[i]}
                            onChange={e => setChecked(c => ({ ...c, [i]: e.target.checked }))}
                            className="accent-brand-500 w-4 h-4 flex-shrink-0 cursor-pointer"
                          />
                        </li>
                      )
                    })}
                  </ul>
                  <p className="text-xs text-gray-400 mt-2 text-right">
                    {Object.values(checked).filter(Boolean).length}/{data.documents.length} documents cochés
                  </p>
                </div>
              )}
              {data.delai && (
                <div className="flex items-start gap-2 p-3 bg-blue-50 border border-blue-100 rounded-xl text-xs text-blue-800">
                  <span>⏱️</span>
                  <span><strong>Délai :</strong> {data.delai}</span>
                </div>
              )}
              {data.cout !== undefined && (
                <div className="p-3 bg-green-50 border border-green-100 rounded-xl">
                  <p className="text-xs font-bold text-green-700 mb-1">💰 Coût</p>
                  <p className="text-sm text-green-800 font-medium">
                    {data.cout === 0 || data.cout === 'gratuit' || data.cout === 'Gratuit'
                      ? '✅ Gratuit'
                      : data.cout}
                  </p>
                </div>
              )}
              {data.contact && (
                <a
                  href={`tel:${data.contact}`}
                  className="flex items-center justify-center gap-2 w-full py-3 bg-brand-500 hover:bg-brand-600 text-white rounded-xl font-semibold text-sm transition-all shadow-sm"
                >
                  📞 Appeler la mairie
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── EnseignOverlay ───────────────────────────────────────────────────────────

function EnseignOverlay({ onClose, onSelectProcedure }) {
  const [catIdx, setCatIdx] = useState(0)
  const cat = CATEGORIES_TUILES[catIdx]

  return (
    <div
      className="fixed inset-0 bg-black/60 z-[500] flex items-center justify-center p-4 animate-fade-in"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div
        className="bg-white rounded-3xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl animate-slide-up"
        onClick={e => e.stopPropagation()}
      >
        <div className="px-6 pt-5 pb-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900">📚 Mode Enseignement</h3>
          <button onClick={onClose} className="btn-icon">✕</button>
        </div>

        <div className="flex justify-center gap-2 pt-4 pb-1">
          {CATEGORIES_TUILES.map((_, i) => (
            <button
              key={i}
              onClick={() => setCatIdx(i)}
              className={`rounded-full transition-all duration-200 ${
                i === catIdx ? 'bg-brand-500 w-6 h-2.5' : 'bg-gray-200 w-2.5 h-2.5 hover:bg-gray-300'
              }`}
              aria-label={CATEGORIES_TUILES[i].title}
            />
          ))}
        </div>

        {cat && (
          <div className="p-6 space-y-4 animate-fade-in" key={catIdx}>
            <div className="relative h-36 rounded-2xl overflow-hidden bg-gradient-to-br from-brand-100 to-brand-50">
              <img
                src={`${API_BASE}/images/${cat.key}.jpg`}
                alt={cat.title}
                onError={e => { e.currentTarget.style.display = 'none' }}
                className="w-full h-full object-cover opacity-60"
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
                <span className="text-5xl drop-shadow-lg">{cat.emoji}</span>
                <span className="text-white font-bold text-xl drop-shadow">{cat.title}</span>
              </div>
            </div>

            <p className="text-gray-500 text-sm text-center leading-relaxed">{cat.desc}</p>

            <div className="space-y-2">
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">Démarches disponibles</p>
              {cat.sousDemarches.map(sd => (
                <button
                  key={sd.key}
                  onClick={() => { onSelectProcedure(sd.msg); onClose() }}
                  className="w-full text-left flex items-center gap-3 px-4 py-3 rounded-xl border border-gray-100 hover:border-brand-300 hover:bg-brand-50 transition-all group"
                >
                  <span className="flex-1 text-sm font-medium text-gray-700 group-hover:text-brand-700">{sd.label}</span>
                  <span className="text-gray-300 group-hover:text-brand-400 transition-all">→</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="px-6 pb-4 flex gap-3">
          <button
            onClick={() => setCatIdx(i => Math.max(0, i - 1))}
            disabled={catIdx === 0}
            className="btn-secondary flex-1 justify-center text-sm py-2.5"
          >
            ◀ Précédent
          </button>
          {catIdx < CATEGORIES_TUILES.length - 1 ? (
            <button onClick={() => setCatIdx(i => i + 1)} className="btn-primary flex-1 justify-center text-sm py-2.5">
              Suivant ▶
            </button>
          ) : (
            <button onClick={onClose} className="btn-primary flex-1 justify-center text-sm py-2.5">
              ✅ Terminer
            </button>
          )}
        </div>
        <button
          onClick={onClose}
          className="w-full text-center text-xs text-gray-400 hover:text-gray-600 py-3 border-t border-gray-100 transition-all"
        >
          Passer toutes les catégories
        </button>
      </div>
    </div>
  )
}

// ─── ConvSidebar ──────────────────────────────────────────────────────────────

function ConvSidebar({ open, conversations, activeConvId, onSelect, onNew, onClose }) {
  return (
    <>
      {open && <div className="fixed inset-0 bg-black/30 z-30 lg:hidden" onClick={onClose} />}
      <aside className={`
        fixed lg:static top-0 left-0 h-full z-40 w-64 bg-white border-r border-gray-100
        flex flex-col transition-transform duration-300 shadow-2xl lg:shadow-none
        ${open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <div className="p-4 border-b border-brand-600/20 flex items-center justify-between bg-gradient-to-r from-brand-700 to-brand-500 flex-shrink-0">
          <h2 className="font-bold text-white text-sm">💬 Historique</h2>
          <div className="flex gap-1.5">
            <button
              onClick={onNew}
              title="Nouvelle conversation"
              className="w-7 h-7 bg-white/20 hover:bg-white/30 text-white rounded-lg flex items-center justify-center text-sm font-bold transition-all"
            >+</button>
            <button
              onClick={onClose}
              className="w-7 h-7 bg-white/20 hover:bg-white/30 text-white rounded-lg flex items-center justify-center text-xs lg:hidden transition-all"
            >✕</button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {conversations.length === 0 && (
            <div className="text-center py-12 text-gray-400">
              <div className="text-3xl mb-2">💬</div>
              <p className="text-xs">Aucune conversation</p>
            </div>
          )}
          {conversations.map(conv => (
            <button
              key={conv.conversationId}
              onClick={() => { onSelect(conv); onClose() }}
              className={`w-full text-left px-3 py-2.5 rounded-xl transition-all text-sm ${
                conv.conversationId === activeConvId
                  ? 'bg-brand-50 text-brand-700 font-semibold border border-brand-200'
                  : 'hover:bg-gray-50 text-gray-700'
              }`}
            >
              <div className="font-medium truncate">{conv.titre || 'Conversation'}</div>
              <div className="text-[10px] text-gray-400 mt-0.5">
                {conv.dateDernierMessage ? new Date(conv.dateDernierMessage).toLocaleDateString('fr-SN') : ''}
              </div>
            </button>
          ))}
        </div>
      </aside>
    </>
  )
}

// ─── PAGE PRINCIPALE CHAT ─────────────────────────────────────────────────────

export default function ChatPage() {
  const { token } = useAuth()

  /* ── State ─────────────────────────────────────────────────────────────── */
  const [messages,      setMessages]      = useState([])
  const [input,         setInput]         = useState('')
  const [loading,       setLoading]       = useState(false)
  const [lang,          setLang]          = useState('FR')
  const [exchangeCount, setExchangeCount] = useState(0)
  const [fading,        setFading]        = useState(false)

  // Conversation
  const [convId,        setConvId]        = useState(null)
  const [conversations, setConversations] = useState([])
  const [sidebarOpen,   setSidebarOpen]   = useState(false)

  // Formulaire guidé
  const [formKey,     setFormKey]     = useState(null)
  const [formPrefill, setFormPrefill] = useState({})

  // Récapitulatif
  const [recapCode, setRecapCode] = useState(null)

  // Mode Enseignement
  const [enseignOpen, setEnseignOpen] = useState(false)

  // OUI / NON
  const [yesNoVisible, setYesNoVisible] = useState(false)

  // Microphone
  const [recording, setRecording] = useState(false)
  const [recTimer,  setRecTimer]  = useState(0)
  const mediaRecRef    = useRef(null)
  const recChunksRef   = useRef([])
  const recIntervalRef = useRef(null)

  // Audio preview (enregistrement ou fichier)
  const [audioPreview, setAudioPreview] = useState(null) // { url, label, blob }

  // Upload fichier audio
  const fileInputRef = useRef(null)

  // Statut API Python
  const [pythonOk, setPythonOk] = useState(false)

  // Refs globaux
  const messagesEndRef  = useRef(null)
  const inputRef        = useRef(null)
  const abortRef        = useRef(null)
  const currentAudioRef = useRef(null)
  const welcomeInitRef  = useRef(false) // garde contre le double appel StrictMode

  /* ── Scroll automatique ─────────────────────────────────────────────────── */
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  /* ── Initialisation ─────────────────────────────────────────────────────── */
  useEffect(() => {
    // En React 18 StrictMode l'effet s'exécute 2× en dev — le ref bloque le second passage
    if (welcomeInitRef.current) return
    welcomeInitRef.current = true

    const WELCOME_FR = "Bienvenue ! Je suis votre assistant Sunu-Mairie. Je parle français et pulaar. Comment puis-je vous aider ? 😊"
    const now = new Date().toLocaleTimeString('fr-SN', { hour: '2-digit', minute: '2-digit' })

    checkVoiceStatus().then(setPythonOk)
    getConversations(token)
      .then(data => setConversations(Array.isArray(data) ? data : []))
      .catch(() => {})

    // Afficher le message de bienvenue en français
    setMessages([{ id: newUUID(), role: 'agent', text: WELCOME_FR, time: now }])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* ── Nettoyage ──────────────────────────────────────────────────────────── */
  useEffect(() => () => {
    abortRef.current?.abort()
    currentAudioRef.current?.pause()
  }, [])

  /* ── Helpers messages ───────────────────────────────────────────────────── */
  const addMessage = useCallback((role, text, extras = {}) => {
    const id = newUUID()
    setMessages(prev => [
      ...prev.filter(m => !m.typing),
      {
        id, role, text,
        time: new Date().toLocaleTimeString('fr-SN', { hour: '2-digit', minute: '2-digit' }),
        ...extras,
      },
    ])
    return id
  }, [])

  const addTyping = useCallback(() => {
    const id = newUUID()
    setMessages(prev => [...prev.filter(m => !m.typing), { id, role: 'agent', text: '', typing: true }])
    return id
  }, [])

  const appendToLastAgent = useCallback((chunk) => {
    setMessages(prev => {
      const copy = [...prev]
      const last = copy[copy.length - 1]
      if (last?.role === 'agent') {
        return [...copy.slice(0, -1), { ...last, text: (last.text || '') + chunk, typing: false }]
      }
      return copy
    })
  }, [])

  /* ── Traitement des marqueurs ───────────────────────────────────────────── */
  const processMarkers = useCallback((markers) => {
    for (const m of markers) {
      if (m.type === 'yesno')      setYesNoVisible(true)
      if (m.type === 'enseign')    setEnseignOpen(true)
      if (m.type === 'form')       { setFormKey(m.key); setFormPrefill({}) }
      if (m.type === 'form_close') setFormKey(null)
      if (m.type === 'field')      setFormPrefill(p => ({ ...p, [m.k]: m.v }))
    }
  }, [])

  /* ── Auto-play TTS ──────────────────────────────────────────────────────── */
  const autoPlayText = useCallback(async (text) => {
    if (!text || !pythonOk) return
    try {
      if (currentAudioRef.current) {
        currentAudioRef.current.pause()
        currentAudioRef.current = null
      }
      const blob  = await speak(text, token)
      const url   = URL.createObjectURL(blob)
      const audio = new Audio(url)
      currentAudioRef.current = audio
      audio.play().catch(() => {})
      audio.onended = () => { URL.revokeObjectURL(url); currentAudioRef.current = null }
    } catch { /* silencieux */ }
  }, [token, pythonOk])

  /* ── Stream FR (askAgent) ───────────────────────────────────────────────── */
  const streamFR = useCallback(async (userText) => {
    addTyping()
    abortRef.current?.abort()
    abortRef.current = new AbortController()
    let fullText = ''

    try {
      const res = await fetch(`${API_BASE}/api/chat/askAgent`, {
        method:  'POST',
        signal:  abortRef.current.signal,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body:    JSON.stringify({ conversationId: convId, message: userText }),
      })
      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`)

      const reader  = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer    = ''
      let curEvent  = null

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop()
        for (const line of lines) {
          if (line.startsWith('event: ')) {
            curEvent = line.slice(7).trim()
          } else if (line.startsWith('data: ')) {
            const data = line.slice(6)
            if (curEvent === 'CONVERSATION_ID') {
              if (data && data !== 'null') setConvId(data)
            } else if (!curEvent || curEvent === '') {
              if (data === '[DONE]') continue
              fullText += data
              appendToLastAgent(data)
            }
            curEvent = null
          }
        }
      }
    } catch (e) {
      if (e.name !== 'AbortError') {
        setMessages(prev => prev.filter(m => !m.typing))
        addMessage('error', '❌ Une erreur est survenue. Veuillez réessayer.')
        return
      }
    }

    if (fullText) {
      const { clean, markers } = parseMarkers(fullText)
      const demCode = detectDemCode(clean)
      setMessages(prev => {
        const copy = [...prev]
        for (let i = copy.length - 1; i >= 0; i--) {
          if (copy[i].role === 'agent') {
            copy[i] = { ...copy[i], text: clean, demCode: demCode || undefined }
            return copy
          }
        }
        return copy
      })
      processMarkers(markers)
      setExchangeCount(c => Math.min(c + 1, MAX_EXCHANGES))
    }

    getConversations(token).then(d => setConversations(Array.isArray(d) ? d : [])).catch(() => {})
  }, [token, convId, addMessage, addTyping, appendToLastAgent, processMarkers])

  /* ── Handler SSE Pulaar partagé ─────────────────────────────────────────── */
  const handlePulaarSSE = useCallback(async (res) => {
    const reader  = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer     = ''
    let textFR     = ''
    let textPulaar = ''
    let agentReady = false

    // Convertit le typing-indicator en bulle agent vide
    const ensureAgentBubble = () => {
      if (agentReady) return
      agentReady = true
      setMessages(prev => {
        const copy = [...prev]
        const last = copy[copy.length - 1]
        if (last?.typing) return [...copy.slice(0, -1), { ...last, text: '', typing: false }]
        // Pas de typing bubble — en créer une nouvelle
        const now = new Date().toLocaleTimeString('fr-SN', { hour: '2-digit', minute: '2-digit' })
        return [...prev.filter(m => !m.typing), { id: newUUID(), role: 'agent', text: '', time: now }]
      })
    }

    // Appel anticipé pour convertir le typing bubble immédiatement
    ensureAgentBubble()

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      // Parsing par blocs d'événements (séparés par double saut de ligne) — conforme spec SSE
      const parts = buffer.split(/\n\n/)
      buffer = parts.pop() // conserver le bloc incomplet en attente

      for (const part of parts) {
        if (!part.trim()) continue
        const lines = part.split('\n')
        let eventName = ''
        let dataStr   = ''
        for (const line of lines) {
          if (line.startsWith('event:')) {
            eventName = line.slice(6).trim()
          } else if (line.startsWith('data:')) {
            const chunk = line.slice(5)
            dataStr += (dataStr ? '\n' : '') + (chunk.startsWith(' ') ? chunk.slice(1) : chunk)
          }
        }
        if (!dataStr) continue
        let obj = {}
        try { obj = JSON.parse(dataStr) } catch { obj = { text: dataStr } }

        if (eventName === 'TRANSCRIPTION' || eventName === 'TRANSLATION') {
          const t = obj.textPulaar || obj.textFrench || obj.text || ''
          if (t) {
            setMessages(prev => {
              const copy = [...prev]
              for (let i = copy.length - 1; i >= 0; i--) {
                if (copy[i].role === 'user') { copy[i] = { ...copy[i], text: t }; return copy }
              }
              return copy
            })
          }
          if (obj.conversationId) setConvId(obj.conversationId)
          // Garantit que la bulle agent existe avant les tokens
          ensureAgentBubble()

        } else if (eventName === 'AGENT_TEXT_FR') {
          textFR = obj.text || ''
          ensureAgentBubble()
          const { clean, markers } = parseMarkers(textFR)
          setMessages(prev => {
            const copy = [...prev]
            for (let i = copy.length - 1; i >= 0; i--) {
              if (copy[i].role === 'agent') { copy[i] = { ...copy[i], text: clean }; return copy }
            }
            return copy
          })
          processMarkers(markers)
          if (obj.conversationId) setConvId(obj.conversationId)

        } else if (eventName === 'AGENT_TOKEN') {
          textPulaar += obj.token || ''

        } else if (eventName === 'AGENT_DONE') {
          const demCode = detectDemCode(textFR)
          const { clean: cleanFR } = parseMarkers(textFR)
          setMessages(prev => {
            const copy = [...prev]
            for (let i = copy.length - 1; i >= 0; i--) {
              if (copy[i].role === 'agent') {
                copy[i] = {
                  ...copy[i],
                  text:       copy[i].text || cleanFR || '',
                  textPulaar: textPulaar || undefined,
                  demCode:    demCode || undefined,
                }
                return copy
              }
            }
            return copy
          })
          if (textPulaar) autoPlayText(textPulaar)
          setExchangeCount(c => Math.min(c + 1, MAX_EXCHANGES))
          if (obj.conversationId) setConvId(obj.conversationId)
          getConversations(token).then(d => setConversations(Array.isArray(d) ? d : [])).catch(() => {})

        } else if (eventName === 'ERROR') {
          setMessages(prev => prev.filter(m => !m.typing))
          addMessage('error', `❌ ${obj.message || obj.text || 'Erreur serveur'}`)
        }
      }
    }

    // Fallback : si le flux s'est terminé sans AGENT_DONE mais qu'on a le texte FR
    if (textFR.trim()) {
      const { clean: fallbackClean } = parseMarkers(textFR)
      setMessages(prev => {
        const copy = [...prev]
        for (let i = copy.length - 1; i >= 0; i--) {
          if (copy[i].role === 'agent' && !copy[i].text) {
            copy[i] = { ...copy[i], text: fallbackClean }
            return copy
          }
        }
        return copy
      })
    }
  }, [token, processMarkers, addMessage, autoPlayText])

  /* ── Stream Pulaar (texte) ──────────────────────────────────────────────── */
  const streamPulaar = useCallback(async (userText) => {
    addTyping()
    abortRef.current?.abort()
    abortRef.current = new AbortController()
    try {
      const res = await fetch(`${API_BASE}/api/voice/pulaar-chat`, {
        method:  'POST',
        signal:  abortRef.current.signal,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body:    JSON.stringify({ text: userText, conversationId: convId }),
      })
      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`)
      await handlePulaarSSE(res)
    } catch (e) {
      if (e.name !== 'AbortError') {
        setMessages(prev => prev.filter(m => !m.typing))
        addMessage('error', '❌ Erreur serveur Pulaar.')
      }
    }
  }, [token, convId, addMessage, addTyping, handlePulaarSSE])

  /* ── Envoi message texte ────────────────────────────────────────────────── */
  const sendText = useCallback(async (override) => {
    const text = (override !== undefined ? override : input).trim()
    if (!text || loading) return
    setInput('')
    setYesNoVisible(false)
    setLoading(true)
    addMessage('user', text)
    try {
      if (lang === 'PULAAR' || looksLikePulaar(text)) {
        await streamPulaar(text)
      } else {
        await streamFR(text)
      }
    } finally {
      setLoading(false)
    }
  }, [input, loading, lang, addMessage, streamFR, streamPulaar])

  /* ── Envoi audio (blob) ─────────────────────────────────────────────────── */
  const sendAudio = useCallback(async (blob, label = '🎤 Message vocal') => {
    if (!token) {
      addMessage('error', '❌ Session expirée. Veuillez vous reconnecter.')
      return
    }
    setLoading(true)
    addMessage('user', label)
    addTyping()
    abortRef.current?.abort()
    abortRef.current = new AbortController()
    const formData = new FormData()
    formData.append('audio', blob, 'audio.webm')
    if (convId) formData.append('conversationId', convId)
    try {
      const res = await fetch(`${API_BASE}/api/voice/audio-chat`, {
        method:  'POST',
        signal:  abortRef.current.signal,
        headers: { Authorization: `Bearer ${token}` },
        body:    formData,
      })
      if (res.status === 401) {
        setMessages(prev => prev.filter(m => !m.typing))
        addMessage('error', '❌ Session expirée. Veuillez vous reconnecter.')
        return
      }
      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`)
      await handlePulaarSSE(res)
    } catch (e) {
      if (e.name !== 'AbortError') {
        setMessages(prev => prev.filter(m => !m.typing))
        addMessage('error', '❌ Erreur lors du traitement audio.')
      }
    } finally {
      setLoading(false)
    }
  }, [token, convId, addMessage, addTyping, handlePulaarSSE])

  /* ── Microphone ─────────────────────────────────────────────────────────── */
  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      recChunksRef.current = []
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/ogg'
      const rec = new MediaRecorder(stream, { mimeType })
      rec.ondataavailable = e => { if (e.data.size > 0) recChunksRef.current.push(e.data) }
      rec.onstop = () => {
        stream.getTracks().forEach(t => t.stop())
        const blob = new Blob(recChunksRef.current, { type: mimeType })
        const url  = URL.createObjectURL(blob)
        setAudioPreview({ url, label: 'Enregistrement', blob })
        clearInterval(recIntervalRef.current)
        setRecording(false)
        setRecTimer(0)
      }
      rec.start(200)
      mediaRecRef.current = rec
      setRecording(true)
      setRecTimer(0)
      recIntervalRef.current = setInterval(() => {
        setRecTimer(t => {
          if (t >= 59) { rec.stop(); return 0 }
          return t + 1
        })
      }, 1000)
    } catch {
      addMessage('error', "❌ Impossible d'accéder au microphone.")
    }
  }, [addMessage])

  const stopRecording = useCallback(() => {
    if (mediaRecRef.current?.state !== 'inactive') {
      mediaRecRef.current?.stop()
    }
    clearInterval(recIntervalRef.current)
  }, [])

  /* ── Upload fichier audio ───────────────────────────────────────────────── */
  const handleFileUpload = useCallback((e) => {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''
    const url = URL.createObjectURL(file)
    setAudioPreview({ url, label: file.name, blob: file })
  }, [])

  /* ── Envoyer l'audio prévisualisé ───────────────────────────────────────── */
  const sendPreviewAudio = useCallback(() => {
    if (!audioPreview?.blob) return
    const { url, blob, label } = audioPreview
    setAudioPreview(null)
    URL.revokeObjectURL(url)
    sendAudio(blob, label.startsWith('Enregistrement') ? '🎤 Message vocal' : `📎 ${label}`)
  }, [audioPreview, sendAudio])

  /* ── Charger une conversation historique ────────────────────────────────── */
  const loadConversation = useCallback(async (conv) => {
    try {
      const msgs = await getMessages(conv.conversationId, token)
      setConvId(conv.conversationId)
      setMessages(
        (Array.isArray(msgs) ? msgs : []).map(m => ({
          id:   newUUID(),
          role: m.role === 'USER' ? 'user' : 'agent',
          text: m.contenu || m.content || '',
          time: m.dateCreation
            ? new Date(m.dateCreation).toLocaleTimeString('fr-SN', { hour: '2-digit', minute: '2-digit' })
            : '',
        }))
      )
      setYesNoVisible(false)
      setFormKey(null)
    } catch { /* silencieux */ }
  }, [token])

  /* ── Kiosque : nouvelle démarche avec fade ──────────────────────────────── */
  const newConversation = useCallback(() => {
    abortRef.current?.abort()
    currentAudioRef.current?.pause()
    setFading(true)
    setTimeout(() => {
      setConvId(null)
      setMessages([])
      setYesNoVisible(false)
      setFormKey(null)
      setRecapCode(null)
      setExchangeCount(0)
      setInput('')
      setAudioPreview(null)
      setFading(false)
      addMessage('agent', "Nouvelle démarche démarrée. Comment puis-je vous aider aujourd'hui ? 😊")
    }, 350)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addMessage])

  /* ── Rendu ──────────────────────────────────────────────────────────────── */
  return (
    <div className="flex h-[calc(100vh-64px)] overflow-hidden bg-gray-50">

      {/* ── Sidebar historique ── */}
      <ConvSidebar
        open={sidebarOpen}
        conversations={conversations}
        activeConvId={convId}
        onSelect={loadConversation}
        onNew={newConversation}
        onClose={() => setSidebarOpen(false)}
      />

      {/* ── Zone principale ── */}
      <div className={`flex flex-col flex-1 min-w-0 transition-opacity duration-300 ${fading ? 'opacity-0' : 'opacity-100'}`}>

        {/* ── Header ── */}
        <div className="bg-white border-b border-gray-100 px-4 py-2.5 flex items-center gap-3 shadow-sm flex-shrink-0">
          <button
            onClick={() => setSidebarOpen(o => !o)}
            className="btn-icon lg:hidden flex-shrink-0"
            aria-label="Menu"
          >☰</button>

          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <div className="w-9 h-9 grad-header rounded-xl flex items-center justify-center text-white text-lg shadow-sm flex-shrink-0">
              🏛️
            </div>
            <div className="min-w-0">
              <p className="font-bold text-gray-900 text-sm leading-tight">Sunu-Mairie</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${pythonOk ? 'bg-green-500 animate-pulse' : 'bg-red-400'}`} />
                <span className="text-[10px] text-gray-400 truncate">
                  {pythonOk ? 'Mode vocal actif' : 'Mode vocal indisponible'}
                </span>
              </div>
            </div>
          </div>

          {/* Toggle langue */}
          <button
            onClick={() => setLang(l => l === 'FR' ? 'PULAAR' : 'FR')}
            className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold border-2 transition-all duration-200 ${
              lang === 'PULAAR'
                ? 'bg-brand-500 text-white border-brand-500 shadow-sm'
                : 'bg-white text-gray-600 border-gray-200 hover:border-brand-300 hover:text-brand-600'
            }`}
          >
            {lang === 'FR' ? '🇫🇷 FR' : '🌍 Pulaar'}
          </button>

          <button
            onClick={newConversation}
            title="Nouvelle démarche"
            className="btn-icon flex-shrink-0 text-sm"
            aria-label="Nouvelle démarche"
          >🔄</button>
        </div>

        {/* ── Barre de progression ── */}
        <ProgressStrip count={exchangeCount} />

        {/* ── Messages ── */}
        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-4">
          {messages.map(msg => (
            <ChatBubble
              key={msg.id}
              msg={msg}
              token={token}
              convId={convId}
              onShowRecap={setRecapCode}
            />
          ))}

          {/* OUI / NON / Je sais pas */}
          {yesNoVisible && !loading && (
            <div className="flex flex-wrap gap-2 pl-10 animate-slide-up">
              {[
                { text: '✅ Oui',         cls: 'border-green-400 text-green-600 hover:bg-green-500 hover:text-white hover:border-green-500' },
                { text: '❌ Non',         cls: 'border-red-400 text-red-600 hover:bg-red-500 hover:text-white hover:border-red-500' },
                { text: '❓ Je sais pas', cls: 'border-amber-400 text-amber-600 hover:bg-amber-500 hover:text-white hover:border-amber-500' },
              ].map(({ text, cls }) => (
                <button
                  key={text}
                  onClick={() => sendText(text)}
                  className={`px-4 py-2 rounded-xl border-2 font-semibold text-sm bg-white transition-all duration-200 active:scale-95 ${cls}`}
                >
                  {text}
                </button>
              ))}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* ── Audio preview bar ── */}
        <AudioPreviewBar
          url={audioPreview?.url}
          label={audioPreview?.label}
          loading={loading}
          onSend={sendPreviewAudio}
          onClose={() => {
            if (audioPreview?.url) URL.revokeObjectURL(audioPreview.url)
            setAudioPreview(null)
          }}
        />

        {/* ── Zone de saisie ── */}
        <div className="bg-white border-t border-gray-100 px-4 py-3 flex-shrink-0 shadow-md">
          <div className="flex items-center gap-2 max-w-4xl mx-auto">

            {/* Micro */}
            <button
              onClick={recording ? stopRecording : startRecording}
              disabled={loading}
              title={recording ? 'Arrêter' : 'Enregistrer votre message'}
              className={`btn-icon-lg flex-shrink-0 ${recording ? 'mic-active' : ''}`}
              aria-label={recording ? 'Arrêter enregistrement' : 'Enregistrer'}
            >
              {recording ? '⏹' : '🎤'}
            </button>

            {/* Timer enregistrement */}
            {recording && (
              <span className="text-red-500 font-mono text-sm font-bold flex-shrink-0 min-w-[44px]">
                {fmtTimer(recTimer)}
              </span>
            )}

            {/* Upload fichier audio (caché) */}
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              onChange={handleFileUpload}
              className="hidden"
              aria-hidden="true"
            />
            {!recording && (
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={loading}
                title="Envoyer un fichier audio"
                className="btn-icon flex-shrink-0"
                aria-label="Charger un fichier audio"
              >
                📎
              </button>
            )}

            {/* Champ texte */}
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendText()}
              placeholder={lang === 'PULAAR' ? 'Ekkitaade e Pulaar…' : 'Posez votre question…'}
              disabled={loading || recording}
              className="input-field flex-1 bg-gray-50 focus:bg-white text-sm"
              aria-label="Message"
            />

            {/* Bouton envoyer */}
            <button
              onClick={() => sendText()}
              disabled={!input.trim() || loading || recording}
              className="btn-icon-lg flex-shrink-0 bg-brand-500 border-brand-500 text-white hover:bg-brand-600 hover:border-brand-600 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-brand-500 disabled:hover:border-brand-500"
              aria-label="Envoyer"
            >
              {loading
                ? <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                  </svg>
                : '➤'}
            </button>
          </div>
        </div>
      </div>

      {/* ── Overlays ── */}

      {formKey && (
        <FormPanel
          formKey={formKey}
          prefill={formPrefill}
          token={token}
          convId={convId}
          onClose={() => setFormKey(null)}
          onSubmitDone={() => {
            setFormKey(null)
            addMessage('agent', "✅ Votre demande a bien été enregistrée ! Vous recevrez une confirmation. Besoin d'autre chose ?")
          }}
        />
      )}

      {recapCode && (
        <RecapPanel
          demCode={recapCode}
          token={token}
          onClose={() => setRecapCode(null)}
        />
      )}

      {enseignOpen && (
        <EnseignOverlay
          onClose={() => setEnseignOpen(false)}
          onSelectProcedure={msg => sendText(msg)}
        />
      )}
    </div>
  )
}


