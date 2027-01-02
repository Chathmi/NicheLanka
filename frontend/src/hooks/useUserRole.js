import { useEffect, useState } from 'react'
import { getCurrentUser } from '../lib/api.js'

// Role of the logged-in user, or '' for visitors. Only used to show or hide buttons;
// the backend still checks permissions on every request.
export function useUserRole() {
  const [role, setRole] = useState('')
  useEffect(() => {
    let cancelled = false
    getCurrentUser()
      .then((d) => !cancelled && setRole(d.user.role))
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])
  return role
}
