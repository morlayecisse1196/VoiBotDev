export const API_BASE = 'http://localhost:8080'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function authHeaders(token) {
  return token
    ? { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }
    : { 'Content-Type': 'application/json' }
}

async function handle(res) {
  if (!res.ok) {
    const msg = await res.text().catch(() => `HTTP ${res.status}`)
    throw new Error(msg || `HTTP ${res.status}`)
  }
  const ct = res.headers.get('content-type') || ''
  if (ct.includes('application/json')) return res.json()
  return res.text()
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export async function login(email, password) {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, motDePasse: password }),
  })
  return handle(res)
}

export async function register({ nom, prenom, email, password, commune }) {
  const res = await fetch(`${API_BASE}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nom, prenom, email, motDePasse: password, commune }),
  })
  return handle(res)
}

// ─── Conversations ────────────────────────────────────────────────────────────

export async function getConversations(token) {
  const res = await fetch(`${API_BASE}/api/chat/conversations`, {
    headers: authHeaders(token),
  })
  return handle(res)
}

export async function getMessages(convId, token) {
  const res = await fetch(`${API_BASE}/api/chat/conversations/${convId}/messages`, {
    headers: authHeaders(token),
  })
  return handle(res)
}

// ─── Récapitulatif ────────────────────────────────────────────────────────────

export async function getRecap(typeDeMarche, token) {
  const res = await fetch(`${API_BASE}/api/voice/recap`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ typeDeMarche }),
  })
  return handle(res)
}

// ─── Voice / TTS ──────────────────────────────────────────────────────────────

export async function speak(text, token) {
  const res = await fetch(`${API_BASE}/api/voice/speak`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ text }),
  })
  if (res.status === 401) throw Object.assign(new Error('Session expirée'), { status: 401 })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.blob()
}

export async function getWelcomeAudio(token) {
  const res = await fetch(`${API_BASE}/api/voice/welcome`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const data = await res.json()
  if (!data.audio_base64) throw new Error('No audio')
  const bytes = Uint8Array.from(atob(data.audio_base64), c => c.charCodeAt(0))
  return new Blob([bytes], { type: 'audio/mpeg' })
}

export async function checkVoiceStatus() {
  try {
    const res = await fetch(`${API_BASE}/api/voice/status`)
    if (!res.ok) return false
    const data = await res.json()
    return data?.pythonApiAvailable === true || data?.status === 'ok' || data?.python === true
  } catch {
    return false
  }
}

// ─── Admin – Stats ─────────────────────────────────────────────────────────────

export async function getStats(token) {
  const res = await fetch(`${API_BASE}/api/admin/stats`, {
    headers: authHeaders(token),
  })
  return handle(res)
}

// ─── Admin – Documents ────────────────────────────────────────────────────────

export async function getDocuments(token) {
  const res = await fetch(`${API_BASE}/api/admin/documents`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return handle(res)
}

export async function ingestDocument(file, nom, type, token) {
  const form = new FormData()
  form.append('file', file)
  form.append('nom',  nom)
  form.append('type', type)
  const res = await fetch(`${API_BASE}/api/admin/documents/ingest`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  })
  return handle(res)
}

export async function deleteDocument(id, token) {
  const res = await fetch(`${API_BASE}/api/admin/documents/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
}

// ─── Admin – Mairies ──────────────────────────────────────────────────────────

export async function getMairies(token) {
  const res = await fetch(`${API_BASE}/api/mairie`, {
    headers: authHeaders(token),
  })
  return handle(res)
}

export async function createMairie(data, token) {
  const res = await fetch(`${API_BASE}/api/mairie`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(data),
  })
  return handle(res)
}

export async function updateMairie(id, data, token) {
  const res = await fetch(`${API_BASE}/api/mairie/${id}`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(data),
  })
  return handle(res)
}

export async function deleteMairie(id, token) {
  const res = await fetch(`${API_BASE}/api/mairie/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
}

// ─── Admin – Feedbacks ────────────────────────────────────────────────────────

export async function getFeedbacks(token) {
  const res = await fetch(`${API_BASE}/api/admin/feedback`, {
    headers: authHeaders(token),
  })
  return handle(res)
}

export async function resolveFeedback(id, token) {
  const res = await fetch(`${API_BASE}/api/admin/feedback/${id}/resolu`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
}

// ─── URL Helpers ──────────────────────────────────────────────────────────────

export function imageUrl(key) {
  return `${API_BASE}/images/${key}.jpg`
}
