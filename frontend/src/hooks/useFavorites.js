import { useCallback, useEffect, useState } from 'react'
import { addFavorite, fetchFavoriteIds, removeFavorite } from '../services/engagementApi'
import { getCurrentUser } from '../services/session'

// Tracks which attractions the logged-in user has saved. toggle() returns a message to show in a toast.
export function useFavorites() {
  const [ids, setIds] = useState(() => new Set())
  const loggedIn = !!getCurrentUser()

  useEffect(() => {
    if (!loggedIn) return
    fetchFavoriteIds()
      .then((d) => setIds(new Set(d.attractionIds)))
      .catch(() => {})
  }, [loggedIn])

  const isSaved = useCallback((id) => ids.has(id), [ids])

  const toggle = useCallback(
    async (id) => {
      if (!getCurrentUser()) return 'Please log in to save places.'
      const wasSaved = ids.has(id)
      const set = (on) =>
        setIds((cur) => {
          const next = new Set(cur)
          if (on) next.add(id)
          else next.delete(id)
          return next
        })
      set(!wasSaved) // optimistic
      try {
        if (wasSaved) await removeFavorite(id)
        else await addFavorite(id)
        return wasSaved ? 'Removed from your saved places' : 'Saved to your travel list'
      } catch (e) {
        if (e.code === 'ALREADY_FAVORITED') return 'Already in your saved places' // stays saved
        if (wasSaved && e.status === 404) return 'Removed from your saved places'
        set(wasSaved) // roll back
        return e.status === 401 ? 'Your session expired. Please log in again.' : e.message
      }
    },
    [ids],
  )

  return { isSaved, toggle, loggedIn }
}
