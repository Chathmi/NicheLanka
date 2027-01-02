import { getCurrentUser } from './session'

const BASE = import.meta.env.VITE_API_URL || ''
const TOKEN_KEY = 'nl_token'
const GUEST_DRAFT_KEY = 'nl_contribution_draft:guest'
// One autosaved draft per account, so people sharing a computer don't see each other's
const draftKey = () => `nl_contribution_draft:${getCurrentUser()?.id || 'guest'}`

export function getAuthToken() {
  try {
    return window.localStorage.getItem(TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_KEY, token)
    } else {
      window.localStorage.removeItem(TOKEN_KEY)
    }
  } catch {
    // Ignore storage access errors (e.g. private mode restrictions)
  }
}

export function clearAuthToken() {
  setAuthToken('')
}

export function loadLocalDraft() {
  try {
    const raw = window.localStorage.getItem(draftKey())
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || !parsed.values) return null
    return parsed
  } catch {
    return null
  }
}

export function saveLocalDraft(values) {
  try {
    const savedAt = new Date().toISOString()
    window.localStorage.setItem(draftKey(), JSON.stringify({ values, savedAt }))
    return savedAt
  } catch {
    return null
  }
}

export function clearLocalDraft() {
  try {
    window.localStorage.removeItem(draftKey())
  } catch {
    // Ignore storage access errors
  }
}

export function clearGuestDraft() {
  try {
    window.localStorage.removeItem(GUEST_DRAFT_KEY)
  } catch {
    // Ignore storage access errors
  }
}

async function request(path, { method = 'GET', body, signal, auth = true } = {}) {
  const headers = {}
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }
  if (auth) {
    const token = getAuthToken()
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }
  }

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  })

  const json = await res.json().catch(() => null)
  if (!res.ok || !json?.success) {
    const error = new Error(json?.error?.message || 'Something went wrong. Please try again.')
    error.code = json?.error?.code || 'REQUEST_FAILED'
    error.status = res.status
    error.fields = json?.error?.fields || null
    throw error
  }
  return json.data
}

export function fetchApprovedServices(signal) {
  return request('/api/contributions/services', { signal, auth: false })
}

export function loginContributor({ email, password }, signal) {
  return request('/api/auth/login', {
    method: 'POST',
    body: { email, password },
    signal,
    auth: false,
  })
}

export function fetchCurrentUser(signal) {
  return request('/api/auth/me', { signal })
}

export function fetchMyContributions(params = {}, signal) {
  const qs = new URLSearchParams()
  if (params.status && params.status !== 'all') qs.set('status', params.status)
  if (params.type && params.type !== 'all') qs.set('type', params.type)
  if (params.q?.trim()) qs.set('q', params.q.trim())
  if (params.sort) qs.set('sort', params.sort)
  const query = qs.toString()
  return request(`/api/contributions/my${query ? `?${query}` : ''}`, { signal })
}

export function fetchMyContributionSummary(signal) {
  return request('/api/contributions/my/summary', { signal })
}

export function fetchContributionById(id, signal) {
  return request(`/api/contributions/${encodeURIComponent(id)}`, { signal })
}

export function createContribution({ type, status, payload }, signal) {
  return request('/api/contributions', {
    method: 'POST',
    body: { type, status, payload },
    signal,
  })
}

export function updateContribution(id, { type, status, payload }, signal) {
  return request(`/api/contributions/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: { type, status, payload },
    signal,
  })
}

export function submitRevision(id, payload) {
  return request(`/api/contributions/${encodeURIComponent(id)}/revision`, { method: 'PUT', body: { payload } })
}

export function submitContributionDraft(id, signal) {
  return request(`/api/contributions/${encodeURIComponent(id)}/submit`, {
    method: 'PATCH',
    signal,
  })
}

export function deleteContribution(id, signal) {
  return request(`/api/contributions/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    signal,
  })
}
