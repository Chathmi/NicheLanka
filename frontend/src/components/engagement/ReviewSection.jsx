import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { createReview, deleteReview, fetchMyReviewFor, fetchReviews, updateReview } from '../../services/engagementApi'
import { getCurrentUser } from '../../services/session'
import Icon from '../discovery/Icon'
import { StarInput, StarRating } from './StarRating'

const MAX = 1000
const field =
  'w-full rounded-xl border border-charcoal/15 bg-white px-4 py-3 text-sm text-charcoal outline-none transition focus:border-emerald focus:ring-4 focus:ring-emerald/10 dark:border-white/15 dark:bg-slate-950 dark:text-white'
const fmt = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

/** Drop this into any attraction page/modal:  <ReviewSection attractionId={id} onChanged={...} /> */
export default function ReviewSection({ attractionId, onChanged }) {
  const user = getCurrentUser()
  const location = useLocation()
  const [data, setData] = useState({ items: [], summary: { average: 0, count: 0, distribution: {} }, pagination: { page: 1, totalPages: 1 } })
  const [mine, setMine] = useState(null)
  const [sort, setSort] = useState('newest')
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)
  const [rating, setRating] = useState(0)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')

  const load = useCallback(async () => {
    try {
      const [list, my] = await Promise.all([
        fetchReviews(attractionId, { sort }),
        user ? fetchMyReviewFor(attractionId).catch(() => ({ items: [] })) : Promise.resolve({ items: [] }),
      ])
      setData(list)
      setMine(my.items[0] || null)
      setError('')
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attractionId, sort])

  useEffect(() => {
    setLoading(true)
    load()
  }, [load])

  const loadMore = async () => {
    setLoadingMore(true)
    try {
      const next = await fetchReviews(attractionId, { sort, page: data.pagination.page + 1 })
      setData((d) => ({ ...next, items: [...d.items, ...next.items] }))
    } catch (e) {
      setError(e.message)
    } finally {
      setLoadingMore(false)
    }
  }

  const startEdit = (review) => {
    setEditing(true)
    setRating(review.rating)
    setText(review.text || '')
    setFormError('')
  }
  const cancelEdit = () => {
    setEditing(false)
    setRating(0)
    setText('')
    setFormError('')
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!rating) return setFormError('Please choose a star rating from 1 to 5.')
    setBusy(true)
    setFormError('')
    try {
      if (editing && mine) await updateReview(mine._id, rating, text)
      else await createReview(attractionId, rating, text)
      cancelEdit()
      await load()
      onChanged?.()
    } catch (err) {
      setFormError(err.status === 401 ? 'Your session expired. Please log in again.' : err.message)
      if (err.code === 'DUPLICATE_REVIEW') load() // someone (another tab) already posted - show it
    } finally {
      setBusy(false)
    }
  }

  const remove = async (review) => {
    if (!window.confirm('Delete this review? This cannot be undone.')) return
    try {
      await deleteReview(review._id)
      if (editing) cancelEdit()
      await load()
      onChanged?.()
    } catch (err) {
      setError(err.message)
    }
  }

  const { summary, items, pagination } = data
  const canWrite = user && (!mine || editing)

  return (
    <section aria-labelledby="reviews-title" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h3 id="reviews-title" className="font-display text-2xl font-bold">Traveller reviews</h3>
        {summary.count > 1 && (
          <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-charcoal/45 dark:text-white/45">
            Sort
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-lg border border-charcoal/15 bg-white px-3 py-2 text-sm font-semibold normal-case tracking-normal text-charcoal outline-none dark:border-white/15 dark:bg-slate-900 dark:text-white"
            >
              <option value="newest">Newest</option>
              <option value="highest">Highest rated</option>
              <option value="lowest">Lowest rated</option>
            </select>
          </label>
        )}
      </div>

      {/* Summary */}
      {summary.count > 0 ? (
        <div className="grid gap-5 rounded-2xl bg-slate-100 p-5 sm:grid-cols-[auto_1fr] dark:bg-slate-950">
          <div className="text-center sm:px-6">
            <p className="font-display text-5xl font-bold">{summary.average.toFixed(1)}</p>
            <StarRating value={summary.average} className="size-5" />
            <p className="mt-1 text-xs font-semibold text-charcoal/50 dark:text-white/50">
              {summary.count} {summary.count === 1 ? 'review' : 'reviews'}
            </p>
          </div>
          <ul className="space-y-1.5 self-center">
            {[5, 4, 3, 2, 1].map((n) => {
              const c = summary.distribution[n] || 0
              return (
                <li key={n} className="flex items-center gap-3 text-xs font-semibold text-charcoal/60 dark:text-white/60">
                  <span className="w-8">{n} ★</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-charcoal/10 dark:bg-white/10">
                    <span className="block h-full rounded-full bg-gold" style={{ width: `${(c / summary.count) * 100}%` }} />
                  </span>
                  <span className="w-6 text-right">{c}</span>
                </li>
              )
            })}
          </ul>
        </div>
      ) : (
        !loading && <p className="text-sm text-charcoal/55 dark:text-white/50">No reviews yet. Be the first to share your experience.</p>
      )}

      {/* Write / edit */}
      {canWrite ? (
        <form onSubmit={submit} className="space-y-4 rounded-2xl border border-emerald/20 bg-emerald/5 p-5 dark:bg-emerald/10">
          <p className="text-sm font-bold">{editing ? 'Edit your review' : 'Write a review'}</p>
          <StarInput value={rating} onChange={setRating} />
          <div>
            <label htmlFor="review-text" className="sr-only">Your review</label>
            <textarea
              id="review-text"
              className={`${field} min-h-28 resize-y`}
              value={text}
              maxLength={MAX}
              onChange={(e) => setText(e.target.value)}
              placeholder="What did you love? Any tips for other travellers? (optional)"
            />
            <p className="mt-1 text-right text-xs text-charcoal/40 dark:text-white/40">{text.length}/{MAX}</p>
          </div>
          {formError && <p role="alert" className="text-sm font-semibold text-rose-600 dark:text-rose-300">{formError}</p>}
          <div className="flex justify-end gap-3">
            {editing && (
              <button type="button" onClick={cancelEdit} className="rounded-xl border border-charcoal/15 px-5 py-3 text-sm font-bold dark:border-white/15">
                Cancel
              </button>
            )}
            <button type="submit" disabled={busy} className="rounded-xl bg-emerald px-6 py-3 text-sm font-bold text-white shadow-lg shadow-emerald/20 hover:bg-emerald-dark disabled:opacity-60">
              {busy ? 'Saving…' : editing ? 'Update review' : 'Post review'}
            </button>
          </div>
        </form>
      ) : (
        !user && (
          <p className="rounded-2xl border border-charcoal/10 p-5 text-sm dark:border-white/10">
            <Link to="/contributions" state={{ from: location }} className="font-bold text-emerald hover:underline">Log in</Link> to write a review.
          </p>
        )
      )}

      {error && <p role="alert" className="text-sm font-semibold text-rose-600 dark:text-rose-300">{error}</p>}

      {/* List */}
      {loading ? (
        <div className="space-y-3" aria-busy="true">
          {[0, 1].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-charcoal/10 dark:bg-white/10" />)}
        </div>
      ) : (
        <ul className="space-y-4">
          {items.map((r) => {
            const own = user && r.user === user.id
            const canDelete = own || user?.role === 'admin'
            return (
              <li key={r._id} className={`rounded-2xl border p-5 ${own ? 'border-emerald/30 bg-emerald/5 dark:bg-emerald/10' : 'border-charcoal/10 bg-white dark:border-white/10 dark:bg-slate-900'}`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold">
                      {r.userName} {own && <span className="ml-1 rounded-full bg-emerald px-2 py-0.5 text-[0.65rem] text-white">You</span>}
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      <StarRating value={r.rating} />
                      <time className="text-xs text-charcoal/45 dark:text-white/40" dateTime={r.createdAt}>
                        {fmt(r.createdAt)}{r.edited && ' · edited'}
                      </time>
                    </div>
                  </div>
                  {(own || canDelete) && (
                    <div className="flex gap-1">
                      {own && (
                        <button type="button" onClick={() => startEdit(r)} aria-label="Edit your review" className="grid size-9 place-items-center rounded-lg text-charcoal/50 hover:bg-charcoal/5 hover:text-emerald dark:text-white/50 dark:hover:bg-white/10">
                          <Icon name="pencil" className="size-4" />
                        </button>
                      )}
                      {canDelete && (
                        <button type="button" onClick={() => remove(r)} aria-label={own ? 'Delete your review' : 'Delete review (moderator)'} className="grid size-9 place-items-center rounded-lg text-charcoal/50 hover:bg-rose-50 hover:text-rose-500 dark:text-white/50 dark:hover:bg-rose-500/10">
                          <Icon name="trash" className="size-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
                {r.text && <p className="mt-3 whitespace-pre-line text-sm leading-6 text-charcoal/70 dark:text-white/70">{r.text}</p>}
              </li>
            )
          })}
        </ul>
      )}

      {pagination.page < pagination.totalPages && (
        <div className="text-center">
          <button type="button" onClick={loadMore} disabled={loadingMore} className="rounded-xl border border-charcoal/15 px-5 py-3 text-sm font-bold hover:border-emerald hover:text-emerald disabled:opacity-60 dark:border-white/15">
            {loadingMore ? 'Loading…' : 'Show more reviews'}
          </button>
        </div>
      )}
    </section>
  )
}
