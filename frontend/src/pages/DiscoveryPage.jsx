import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useUserRole } from '../hooks/useUserRole'
import AttractionCard from '../components/discovery/AttractionCard'
import FilterPanel from '../components/discovery/FilterPanel'
import Icon from '../components/discovery/Icon'
import Pagination from '../components/discovery/Pagination'
import Toast from '../components/engagement/Toast'
import { useFavorites } from '../hooks/useFavorites'
import { useAttractionSearch } from '../hooks/useAttractionSearch'

// Hero image taken from the Figma prototype
const HERO_IMAGE =
  'https://images.unsplash.com/photo-1588598198321-9735fd52455b?auto=format&fit=crop&w=2000&q=90'

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured first' },
  { value: 'rating', label: 'Highest rated' },
  { value: 'name_asc', label: 'Name A–Z' },
  { value: 'newest', label: 'Newest' },
]

export default function DiscoveryPage() {
  const { filters, update, reset, retry, options, result, loading, error } = useAttractionSearch(9)
  const resultsRef = useRef(null)
  const navigate = useNavigate()
  const role = useUserRole()
  const { isSaved, toggle } = useFavorites()
  const [toast, setToast] = useState('')
  const { items, pagination } = result

  const changePage = (p) => {
    update({ page: p })
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="min-h-screen bg-slate-50 text-charcoal transition-colors dark:bg-slate-950 dark:text-white">
      {/* Hero + filters */}
      <section className="relative flex min-h-[38rem] items-center overflow-hidden bg-charcoal text-white">
        <img className="absolute inset-0 h-full w-full object-cover" src={HERO_IMAGE} alt="Galle Fort ramparts overlooking the Indian Ocean" />
        <div className="absolute inset-0 bg-gradient-to-r from-charcoal via-charcoal/75 to-charcoal/20" />
        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-10 px-5 py-16 lg:grid-cols-[1.15fr_0.85fr] lg:px-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-sand/30 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-sand backdrop-blur-md">
              <Icon name="map" className="size-4" />
              Galle Fort & coastal marvels
            </span>
            <h1 className="mt-6 font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              Discover Sri Lanka’s
              <span className="block text-emerald-300">secret treasures.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-white/70">
              Beyond the crowded trails lie ancient ramparts, secluded coves, and mystical sanctuaries curated by
              passionate local explorers.
            </p>
            <div className="mt-7 flex flex-wrap gap-3 text-xs font-semibold text-white/75">
              <span className="rounded-lg border border-white/10 bg-charcoal/35 px-3 py-2 backdrop-blur-md">Verified local curation</span>
              <span className="rounded-lg border border-white/10 bg-charcoal/35 px-3 py-2 backdrop-blur-md">Coastal & inland gems</span>
            </div>
          </div>
          <FilterPanel filters={filters} options={options} update={update} reset={reset} />
        </div>
      </section>

      {/* Results */}
      <section ref={resultsRef} className="mx-auto max-w-7xl scroll-mt-6 px-5 py-16 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-charcoal/10 pb-6 sm:flex-row sm:items-end dark:border-white/10">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="font-display text-3xl font-bold">Curated hidden locations</h2>
              <span
                className="rounded-full bg-emerald/10 px-3 py-1 text-xs font-bold text-emerald dark:bg-emerald/20 dark:text-emerald-300"
                aria-live="polite"
              >
                {loading ? '…' : `${pagination.total} ${pagination.total === 1 ? 'gem' : 'gems'}`}
              </span>
            </div>
            <p className="mt-2 text-sm text-charcoal/55 dark:text-white/50">
              Authentic places vetted for safety, beauty, and local culture.
            </p>
          </div>
          <Link to="/account" className="text-sm font-bold underline">
            Account
          </Link>
          <Link to="/favorites" className="text-sm font-bold underline">
            Saved places
          </Link>
          <Link to="/services" className="text-sm font-bold underline">
            Local services
          </Link>
          <Link to="/contributions" className="rounded-xl border border-current px-5 py-3 text-sm font-bold">
              Suggest a place
            </Link>
          {(role === 'admin' || role === 'contributor') && (
            <Link to="/attractions/new" className="rounded-xl bg-emerald px-5 py-3 text-sm font-bold text-white">
              Add attraction
            </Link>
          )}
          {role === 'admin' && (
            <Link to="/admin" className="rounded-xl border border-current px-5 py-3 text-sm font-bold">
              Admin panel
            </Link>
          )}
          <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-charcoal/45 dark:text-white/45">
            Sort by
            <select
              className="rounded-lg border border-charcoal/15 bg-white px-3 py-2 text-sm font-semibold normal-case tracking-normal text-charcoal outline-none dark:border-white/15 dark:bg-slate-900 dark:text-white"
              value={filters.sort}
              onChange={(e) => update({ sort: e.target.value })}
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </label>
        </div>

        {error ? (
          <div role="alert" className="mt-8 rounded-3xl border border-rose-200 bg-rose-50 p-8 text-center dark:border-rose-500/30 dark:bg-rose-500/10">
            <p className="font-bold text-rose-700 dark:text-rose-300">{error}</p>
            <button type="button" onClick={retry} className="mt-4 rounded-xl bg-rose-500 px-5 py-3 text-sm font-bold text-white">
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className="mt-8 grid gap-7 md:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-96 animate-pulse rounded-3xl bg-charcoal/10 dark:bg-white/10" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="py-20 text-center">
            <span className="mx-auto grid size-16 place-items-center rounded-full bg-charcoal/5 text-charcoal/35 dark:bg-white/10 dark:text-white/40">
              <Icon name="compass" className="size-7" />
            </span>
            <h3 className="mt-5 font-display text-xl font-bold">No hidden gems found</h3>
            <p className="mt-2 text-sm text-charcoal/55 dark:text-white/50">Adjust your criteria to reveal more destinations.</p>
            <button type="button" onClick={reset} className="mt-5 rounded-xl bg-emerald px-5 py-3 text-sm font-bold text-white">
              Clear filters
            </button>
          </div>
        ) : (
          <>
            <div className="mt-8 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
              {items.map((a) => (
                <AttractionCard
                  key={a._id}
                  attraction={a}
                  onOpen={() => navigate(`/attractions/${a._id}`)}
                  saved={isSaved(a._id)}
                  onSave={async () => setToast(await toggle(a._id))}
                />
              ))}
            </div>
            <div className="mt-12">
              <Pagination page={pagination.page} totalPages={pagination.totalPages} onChange={changePage} />
            </div>
          </>
        )}
      </section>
      <Toast message={toast} onDone={() => setToast('')} />
    </div>
  )
}
