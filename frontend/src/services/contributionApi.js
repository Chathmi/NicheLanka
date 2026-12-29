const BASE = import.meta.env.VITE_API_URL || ''
const TOKEN_KEY = 'nl_token'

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
    throw error
  }
  return json.data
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
  if (params.status) qs.set('status', params.status)
  if (params.type) qs.set('type', params.type)
  const query = qs.toString()
  return request(`/api/contributions/my${query ? `?${query}` : ''}`, { signal })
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

export function deleteContribution(id, signal) {
  return request(`/api/contributions/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    signal,
  })
}
