import { useEffect, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import AttractionForm from '../components/attractions/AttractionForm.jsx'
import { createAttraction, getAttractionForEdit, updateAttraction, deleteAttraction } from '../lib/api.js'

// Handles both /attractions/new and /attractions/:id/edit
export default function AttractionFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const [initial, setInitial] = useState(null)
  const [loading, setLoading] = useState(isEdit)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isEdit) return
    getAttractionForEdit(id)
      .then((d) => setInitial(d.attraction))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [id, isEdit])

  async function handleSubmit(data) {
    if (isEdit) {
      await updateAttraction(id, data)
      navigate(`/attractions/${id}`)
    } else {
      const { attraction } = await createAttraction(data)
      // Contributor entries are "pending" and not public yet, so go to the edit view instead
      navigate(attraction.status === 'approved' ? `/attractions/${attraction._id}` : `/attractions/${attraction._id}/edit`)
    }
  }

  async function handleDelete() {
    if (!window.confirm('Delete this attraction? This cannot be undone.')) return
    try {
      await deleteAttraction(id)
      navigate('/attractions')
    } catch (e) {
      setError(e.message)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 p-8 text-charcoal dark:bg-slate-950 dark:text-white">
        Loading…
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 text-charcoal dark:bg-slate-950 dark:text-white">
      <main className="mx-auto max-w-3xl px-4 py-8">
        <Link to="/attractions" className="text-sm font-medium text-lagoon underline dark:text-emerald-300">
          All attractions
        </Link>
        <h1 className="mb-6 mt-2 font-display text-3xl font-extrabold">{isEdit ? 'Edit attraction' : 'Add an attraction'}</h1>
        {error && (
          <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-red-800 ring-1 ring-red-200 dark:bg-rose-950/50 dark:text-rose-200 dark:ring-rose-400/30">
            {error}
          </p>
        )}
        {(!isEdit || initial) && (
          <AttractionForm initial={initial || undefined} onSubmit={handleSubmit} submitLabel={isEdit ? 'Save changes' : 'Add attraction'} />
        )}
        {isEdit && initial && (
          <button type="button" onClick={handleDelete} className="mt-8 text-sm text-red-700 underline dark:text-rose-300">
            Delete this attraction
          </button>
        )}
      </main>
    </div>
  )
}
