import { useEffect, useState } from 'react'
import ContributionsPage from './pages/ContributionsPage'
import DiscoveryPage from './pages/DiscoveryPage'

const getInitialView = () => (window.location.hash === '#/contribute' ? 'contribute' : 'discover')

// Temporary hash switcher: replace with the team's router once available
export default function App() {
  const [view, setView] = useState(getInitialView)

  useEffect(() => {
    const onHashChange = () => setView(getInitialView())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const navigate = (nextView) => {
    setView(nextView)
    window.location.hash = nextView === 'contribute' ? '#/contribute' : '#/discover'
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <header className="sticky top-0 z-40 border-b border-charcoal/10 bg-white/90 backdrop-blur-md dark:border-white/10 dark:bg-slate-950/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 lg:px-8">
          <button
            type="button"
            onClick={() => navigate('discover')}
            className="font-display text-lg font-extrabold tracking-tight text-forest dark:text-emerald-300"
          >
            Niche<span className="text-charcoal dark:text-white">Lanka</span>
          </button>

          <nav aria-label="Primary navigation" className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('discover')}
              aria-current={view === 'discover' ? 'page' : undefined}
              className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
                view === 'discover'
                  ? 'bg-charcoal/5 text-charcoal dark:bg-white/10 dark:text-white'
                  : 'text-charcoal/65 hover:text-charcoal dark:text-white/65 dark:hover:text-white'
              }`}
            >
              Discover
            </button>
            <button
              type="button"
              onClick={() => navigate('contribute')}
              aria-current={view === 'contribute' ? 'page' : undefined}
              className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
                view === 'contribute'
                  ? 'bg-emerald text-white shadow-sm'
                  : 'border border-emerald/30 text-forest hover:bg-emerald/10 dark:text-emerald-300'
              }`}
            >
              Suggest a Place
            </button>
          </nav>
        </div>
      </header>

      {view === 'contribute' ? <ContributionsPage /> : <DiscoveryPage />}
    </div>
  )
}
