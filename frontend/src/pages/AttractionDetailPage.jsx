import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getAttraction } from '../lib/api.js'
import { useUserRole } from '../hooks/useUserRole.js'
import ImageGallery from '../components/attractions/ImageGallery.jsx'
import LocalServices from '../components/attractions/LocalServices.jsx'
import ReviewSection from '../components/engagement/ReviewSection.jsx'
import Toast from '../components/engagement/Toast.jsx'
import { useFavorites } from '../hooks/useFavorites.js'

export default function AttractionDetailPage() {
  const { id } = useParams()
  const role = useUserRole()
  const { isSaved, toggle } = useFavorites()
  const [toast, setToast] = useState('')
  const [attraction, setAttraction] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    getAttraction(id)
      .then((data) => !cancelled && setAttraction(data.attraction))
      .catch((e) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [id])

  if (loading) return <p className="p-8">Loading attraction…</p>
  if (error)
    return (
      <div className="mx-auto max-w-3xl p-8">
        <p role="alert" className="rounded-lg bg-white p-4 ring-1 ring-line">
          {error}
        </p>
        <Link to="/attractions" className="mt-4 inline-block font-medium text-lagoon underline">
          Back to attractions
        </Link>
      </div>
    )

  const a = attraction
  const saved = isSaved(id)
  // Refresh the header rating after a review is added, edited or deleted
  const refreshRating = () =>
    getAttraction(id)
      .then((data) => setAttraction(data.attraction))
      .catch(() => {})
  return (
    <main className="mx-auto max-w-5xl space-y-10 px-4 py-8">
      <Link to="/attractions" className="text-sm font-medium text-lagoon underline">
        All attractions
      </Link>

      <header className="space-y-2">
        {role === 'admin' && (
          <Link to={`/attractions/${id}/edit`} className="float-right rounded-lg bg-lagoon px-4 py-2 font-medium text-white">
            Edit
          </Link>
        )}
        <p className="font-medium text-lagoon-dark">
          {a.category} · {a.town}, {a.district}
        </p>
        <h1 className="font-display text-4xl font-extrabold md:text-5xl">{a.name}</h1>
        {a.ratingCount > 0 && (
          <p>
            ★ {a.averageRating.toFixed(1)} from {a.ratingCount} {a.ratingCount === 1 ? 'review' : 'reviews'}
          </p>
        )}
        {a.status === 'approved' && (
          <button
            type="button"
            aria-pressed={saved}
            onClick={async () => setToast(await toggle(id))}
            className="rounded-lg border border-lagoon px-4 py-2 font-medium text-lagoon"
          >
            {saved ? '♥ Saved' : '♡ Save to wishlist'}
          </button>
        )}
      </header>

      <ImageGallery images={a.images} name={a.name} />

      <div className="grid gap-10 md:grid-cols-3">
        <section className="space-y-4 md:col-span-2">
          <h2 className="font-display text-2xl font-bold">About this place</h2>
          <p className="max-w-prose whitespace-pre-line leading-relaxed">{a.description}</p>
          {a.directions && (
            <>
              <h2 className="pt-4 font-display text-2xl font-bold">How to get there</h2>
              <p className="max-w-prose whitespace-pre-line leading-relaxed">{a.directions}</p>
            </>
          )}
        </section>

        <aside className="space-y-6 rounded-xl bg-white p-5 ring-1 ring-line">
          {[
            ['Best time to visit', a.bestTimeToVisit],
            ['Entry fee', a.entryFee],
            ['Opening hours', a.openingHours],
          ].map(
            ([label, value]) =>
              value && (
                <div key={label}>
                  <h2 className="font-display text-lg font-bold">{label}</h2>
                  <p className="mt-1 text-sm">{value}</p>
                </div>
              ),
          )}
          {a.activities?.length > 0 && (
            <div>
              <h2 className="font-display text-lg font-bold">Things to do</h2>
              <ul className="mt-2 flex flex-wrap gap-2">
                {a.activities.map((x) => (
                  <li key={x} className="rounded-full bg-mist px-3 py-1 text-sm">
                    {x}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {a.facilities?.length > 0 && (
            <div>
              <h2 className="font-display text-lg font-bold">Facilities</h2>
              <ul className="mt-2 list-disc pl-5 text-sm">
                {a.facilities.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>

      <LocalServices services={a.localServices} />
      <Link to={`/contact?attraction=${id}`} className="inline-block font-medium text-lagoon underline">Send an inquiry about this place</Link>

      {a.status === 'approved' && (
        <div className="dark:rounded-3xl dark:bg-slate-900 dark:p-6 dark:text-white">
          <ReviewSection key={id} attractionId={id} onChanged={refreshRating} />
        </div>
      )}
      <Toast message={toast} onDone={() => setToast('')} />
    </main>
  )
}
