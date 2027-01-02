// One place for all attraction API calls. Pages never call fetch() directly.
const BASE = import.meta.env.VITE_API_URL || '' // empty = use the Vite proxy in development

async function request(path, options = {}) {
  const token = localStorage.getItem('nl_token') || localStorage.getItem('nl_admin_token') // contributor or admin login
  const res = await fetch(`${BASE}/api${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  })
  const body = await res.json().catch(() => null)
  if (!res.ok || !body?.success) {
    throw new Error(body?.error?.message || 'Something went wrong. Please try again.')
  }
  return body.data
}

export const listAttractions = (query = '') => request(`/attractions${query}`)
export const getAttraction = (id) => request(`/attractions/${id}`)
export const getAttractionForEdit = (id) => request(`/attractions/${id}/edit`)
export const createAttraction = (data) =>
  request('/attractions', { method: 'POST', body: JSON.stringify(data) })
export const updateAttraction = (id, data) =>
  request(`/attractions/${id}`, { method: 'PUT', body: JSON.stringify(data) })
export const deleteAttraction = (id) => request(`/attractions/${id}`, { method: 'DELETE' })
export const getCurrentUser = () => request('/auth/me')
