import { getToken } from './session'

const BASE = import.meta.env.VITE_API_URL || ''

async function request(path, { method = 'GET', body, auth = false } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (auth) headers.Authorization = `Bearer ${getToken()}`
  let res
  try {
    res = await fetch(`${BASE}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  } catch {
    const err = new Error('Cannot reach the server. Check your connection and try again.')
    err.code = 'NETWORK'
    throw err
  }
  const json = await res.json().catch(() => null)
  if (!res.ok || !json?.success) {
    const err = new Error(json?.error?.message || 'Something went wrong. Please try again.')
    err.status = res.status
    err.code = json?.error?.code
    throw err
  }
  return json.data
}

export const registerUser = ({ name, email, password }) => request('/api/auth/register', { method: 'POST', body: { name, email, password } })
export const loginUser = (email, password) => request('/api/auth/login', { method: 'POST', body: { email, password } })
export const fetchMe = () => request('/api/auth/me', { auth: true }).then((d) => d.user)
export const fetchProfile = () => request('/api/auth/profile', { auth: true }).then((d) => d.user)
export const updateProfile = (name) => request('/api/auth/profile', { method: 'PUT', auth: true, body: { name } }).then((d) => d.user)
export const changePassword = (currentPassword, newPassword) =>
  request('/api/auth/password', { method: 'PUT', auth: true, body: { currentPassword, newPassword } })
export const sendInquiry = (data) => request('/api/inquiries', { method: 'POST', body: data })
