// Browser session storage for the logged-in user. Used by the auth module and by anything that
// needs the token or the current user (for example the engagement/reviews code).
const TOKEN_KEY = 'nl_token'
const USER_KEY = 'nl_user'
export const SESSION_KEYS = [TOKEN_KEY, USER_KEY]

export const getToken = () => localStorage.getItem(TOKEN_KEY) || ''

// Expiry time (ms) read from the JWT's "exp" claim; 0 when the token is missing or unreadable.
export function tokenExpiresAt(token = getToken()) {
  try {
    const raw = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const payload = JSON.parse(atob(raw))
    return payload.exp ? payload.exp * 1000 : 0
  } catch {
    return 0
  }
}

// The user is only "logged in" while the token exists and has not expired.
export function getCurrentUser() {
  if (!getToken() || tokenExpiresAt() <= Date.now()) return null
  try {
    const user = JSON.parse(localStorage.getItem(USER_KEY) || 'null')
    return user && user.id ? user : null
  } catch {
    return null
  }
}

export function saveSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export const saveUser = (user) => localStorage.setItem(USER_KEY, JSON.stringify(user))

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}
