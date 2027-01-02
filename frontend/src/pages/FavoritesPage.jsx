import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AttractionCard from '../components/discovery/AttractionCard'
import Icon from '../components/discovery/Icon'
import Toast from '../components/engagement/Toast'
import { fetchFavorites, removeFavorite } from '../services/engagementApi'
import { getCurrentUser } from '../services/session'

export default function FavoritesPage() {
  const loggedIn = !!getCurrentUser()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(loggedIn)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')

  useEffect(() => {
    if (!loggedIn) return
    fetchFavorites()
      .then((d) => setItems(d.items))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [loggedIn])

  const remove = async (a) => {
    const before = items
    setItems((cur) => cur.filter((x) => x._id !== a._id)) // optimistic
    try {
      await removeFavorite(a._id)
      setToast('Removed from your saved places')
    } catch (e) {
      if (e.status !== 404) {
        setItems(before)
        setToast(e.message)
      }
    }
  }

  const empty = (title, copy, action, href) => (
    <div className="py-24 text-center">
      <span className="mx-auto grid size-20 place-items-center rounded-full bg-emerald/10 text-emerald dark:bg-emerald/20 dark:text-emerald-300">
        <Icon name="heart" className="size-8" />
      </span>
      <h2 className="mt-6 font-display text-2xl font-bold">{title}</h2>
      <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-charcoal/55 dark:text-white/50">{copy}</p>
      <Link to={href} className="mt-6 inline-block rounded-xl bg-emerald px-6 py-3 text-sm font-bold text-white">{action}</Link>
    </div>
  )

  return (
    <div className="min-h-screen bg-slate-50 text-charcoal dark:bg-slate-950 dark:text-white">
      <section className="mx-auto min-h-[42rem] max-w-7xl px-5 py-12 lg:px-8">
        <div className="border-b border-charcoal/10 pb-6 dark:border-white/10">
          <h1 className="flex items-center gap-3 font-display text-3xl font-bold sm:text-4xl">
            <Icon name="heart" className="size-8 text-rose-500" filled /> Saved destinations
          </h1>
          <p className="mt-2 text-sm text-charcoal/55 dark:text-white/50">
            Bookmarked places you are planning to visit during your Sri Lankan expedition.
          </p>
        </div>

        {!loggedIn ? (
          empty('Log in to see your saved places', 'Your wishlist is tied to your account so it is there on every device.', 'Log in', '/contributions')
        ) : error ? (
          <p role="alert" className="mt-8 font-semibold text-rose-600">{error}</p>
        ) : loading ? (
          <div className="mt-9 grid gap-7 md:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            {[0, 1, 2].map((i) => <div key={i} className="h-96 animate-pulse rounded-3xl bg-charcoal/10 dark:bg-white/10" />)}
          </div>
        ) : items.length === 0 ? (
          empty('No saved gems yet', 'Use the heart on any destination card to build your personal Sri Lanka travel list.', 'Explore destinations', '/')
        ) : (
          <div className="mt-9 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
            {items.map((a) => <AttractionCard key={a._id} attraction={a} saved onSave={() => remove(a)} />)}
          </div>
        )}
      </section>
      <Toast message={toast} onDone={() => setToast('')} />
    </div>
  )
}
