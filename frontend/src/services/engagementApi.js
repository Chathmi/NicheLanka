import { getToken } from './session'

const BASE = import.meta.env.VITE_API_URL || ''

async function api(path, { method = 'GET', body, auth = false } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (auth) headers.Authorization = `Bearer ${getToken()}`
  const res = await fetch(`${BASE}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  const json = await res.json().catch(() => null)
  if (!res.ok || !json?.success) {
    const err = new Error(json?.error?.message || 'Something went wrong. Please try again.')
    err.status = res.status
    err.code = json?.error?.code
    throw err
  }
  return json.data
}

// ---- reviews ----
export const fetchReviews = (attractionId, { page = 1, sort = 'newest', limit = 10 } = {}) =>
  api(`/api/reviews?attraction=${attractionId}&page=${page}&sort=${sort}&limit=${limit}`)
export const fetchMyReviewFor = (attractionId) => api(`/api/reviews/my?attraction=${attractionId}`, { auth: true })
export const createReview = (attractionId, rating, text) =>
  api('/api/reviews', { method: 'POST', auth: true, body: { attractionId, rating, text } })
export const updateReview = (id, rating, text) => api(`/api/reviews/${id}`, { method: 'PUT', auth: true, body: { rating, text } })
export const deleteReview = (id) => api(`/api/reviews/${id}`, { method: 'DELETE', auth: true })

// ---- favorites ----
export const fetchFavoriteIds = () => api('/api/favorites/ids', { auth: true })
export const fetchFavorites = () => api('/api/favorites', { auth: true })
export const addFavorite = (attractionId) => api('/api/favorites', { method: 'POST', auth: true, body: { attractionId } })
export const removeFavorite = (attractionId) => api(`/api/favorites/${attractionId}`, { method: 'DELETE', auth: true })
