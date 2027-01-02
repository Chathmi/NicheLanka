import { useEffect, useRef } from 'react'
import { resolveAssetUrl } from '../../lib/assetUrl'
import Icon from '../discovery/Icon'
import ReviewSection from './ReviewSection'
import { StarRating } from './StarRating'

// "View guide" dialog from the Figma prototype, with reviews and the save button.
// If the details page owner builds a full page, they can reuse <ReviewSection /> there.
export default function AttractionDetailsModal({ attraction, saved, onSave, onClose, onReviewsChanged }) {
  const closeRef = useRef(null)
  const { name, description, category, district, town, activities = [], facilities = [], images = [], averageRating, ratingCount } = attraction

  useEffect(() => {
    closeRef.current?.focus()
    document.body.style.overflow = 'hidden'
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-charcoal/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="details-title"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="my-6 w-full max-w-3xl overflow-hidden rounded-3xl bg-white text-charcoal shadow-2xl dark:bg-slate-900 dark:text-white">
        <div className="relative aspect-[16/8] min-h-64 overflow-hidden bg-gradient-to-br from-forest to-emerald">
          {images[0]?.url && <img className="h-full w-full object-cover" src={resolveAssetUrl(images[0].url)} alt="" />}
          <div className="absolute inset-0 bg-gradient-to-t from-charcoal via-charcoal/20 to-transparent" />
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close destination details" className="absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-charcoal/65 text-white hover:bg-rose-500">
            <Icon name="x" />
          </button>
          <div className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-8">
            <div className="flex gap-2">
              <span className="rounded-full bg-emerald px-3 py-1 text-xs font-bold">{category}</span>
              <span className="rounded-full bg-sand px-3 py-1 text-xs font-bold text-charcoal">{district}</span>
            </div>
            <h2 id="details-title" className="mt-3 font-display text-3xl font-bold">{name}</h2>
            <p className="mt-2 flex items-center gap-2 text-sm text-white/75">
              <Icon name="map" className="size-4 text-rose-300" /> {town}, {district}
            </p>
          </div>
        </div>

        <div className="space-y-8 p-6 sm:p-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald">About this destination</p>
            <p className="mt-3 leading-7 text-charcoal/70 dark:text-white/65">{description}</p>
          </div>

          <div className="grid gap-4 rounded-2xl bg-slate-100 p-5 sm:grid-cols-3 dark:bg-slate-950">
            <Info label="Activities" value={activities.join(', ') || '—'} />
            <Info label="Facilities" value={facilities.join(', ') || '—'} />
            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-charcoal/40 dark:text-white/40">Community rating</span>
              <span className="mt-1 flex items-center gap-2 text-sm font-bold">
                {ratingCount > 0 ? (<><StarRating value={averageRating} /> {averageRating.toFixed(1)} ({ratingCount})</>) : 'No ratings yet'}
              </span>
            </div>
          </div>

          <div className="flex justify-end border-t border-charcoal/10 pt-6 dark:border-white/10">
            <button type="button" onClick={onSave} aria-pressed={saved} className="flex items-center gap-2 rounded-xl border border-rose-400 px-5 py-3 text-sm font-bold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10">
              <Icon name="heart" className="size-4" filled={saved} />
              {saved ? 'Saved in wishlist' : 'Save to wishlist'}
            </button>
          </div>

          <ReviewSection attractionId={attraction._id} onChanged={onReviewsChanged} />
        </div>
      </div>
    </div>
  )
}

function Info({ label, value }) {
  return (
    <div>
      <span className="block text-xs font-bold uppercase tracking-wider text-charcoal/40 dark:text-white/40">{label}</span>
      <span className="mt-1 block text-sm font-bold">{value}</span>
    </div>
  )
}
