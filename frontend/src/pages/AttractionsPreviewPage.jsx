import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listAttractions } from '../lib/api.js'
import AttractionCard from '../components/attractions/AttractionCard.jsx'

// TEMPORARY page so you can see your card and reach detail pages.
// The discovery teammate builds the real list page; delete this when theirs is merged.
export default function AttractionsPreviewPage() {
  const [items, setItems] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    listAttractions('?limit=50')
      .then((d) => setItems(d.items))
      .catch((e) => setError(e.message))
  }, [])

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-extrabold">Attractions (preview)</h1>
        <Link to="/attractions/new" className="rounded-lg bg-lagoon px-4 py-2 font-medium text-white hover:bg-lagoon-dark">
          Add attraction
        </Link>
      </div>
      {error && <p role="alert" className="mt-4">{error}</p>}
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((a) => (
          <AttractionCard key={a._id} attraction={a} />
        ))}
      </div>
    </main>
  )
}
