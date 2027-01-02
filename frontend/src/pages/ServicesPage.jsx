import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { resolveAssetUrl } from '../lib/assetUrl'
import { fetchApprovedServices } from '../services/contributionApi'

export default function ServicesPage() {
  const [services, setServices] = useState(null)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    fetchApprovedServices(controller.signal)
      .then((data) => setServices(data.services))
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message)
      })
    return () => controller.abort()
  }, [])

  const term = search.trim().toLowerCase()
  const shown = (services || []).filter((s) => `${s.name} ${s.town} ${s.category}`.toLowerCase().includes(term))

  return (
    <div className="min-h-screen bg-slate-50 text-charcoal dark:bg-slate-950 dark:text-white">
      <main className="mx-auto max-w-5xl space-y-6 px-5 py-10">
        <Link to="/attractions" className="text-sm font-bold underline">Back to destinations</Link>
        <h1 className="font-display text-3xl font-bold">Local services</h1>
        <Link to="/contact" className="inline-block text-sm font-bold underline">Send an inquiry</Link>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, town or category"
          aria-label="Search local services"
          className="w-full rounded-xl border border-charcoal/15 bg-white px-4 py-2.5 text-sm dark:border-white/15 dark:bg-slate-900"
        />
        {error && <p role="alert">{error}</p>}
        {!error && services === null && <p>Loading…</p>}
        {services !== null && shown.length === 0 && <p>No local services found.</p>}
        <ul className="grid gap-4 sm:grid-cols-2">
          {shown.map((s) => (
            <li key={s.id} className="space-y-2 rounded-2xl border border-charcoal/10 bg-white p-5 dark:border-white/10 dark:bg-slate-900">
              {s.images[0] && <img src={resolveAssetUrl(s.images[0].url)} alt={s.images[0].caption || s.name} className="h-40 w-full rounded-xl object-cover" />}
              <h2 className="text-lg font-bold">{s.name}</h2>
              <p className="text-xs font-bold uppercase">{s.town} · {s.category}</p>
              <p className="text-sm">{s.description}</p>
              {s.openingHours && <p className="text-sm">Hours: {s.openingHours}</p>}
              {s.price && <p className="text-sm">Price: {s.price}</p>}
              {s.directions && <p className="text-sm">Directions: {s.directions}</p>}
              <p className="text-sm font-semibold">{[s.contact.name, s.contact.phone, s.contact.email].filter(Boolean).join(' · ')}</p>
            </li>
          ))}
        </ul>
      </main>
    </div>
  )
}
