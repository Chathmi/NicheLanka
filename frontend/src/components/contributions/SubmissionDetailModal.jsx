import { useEffect } from 'react'
import { resolveAssetUrl } from '../../lib/assetUrl'
import ContributionIcon from './ContributionIcons'
import SubmissionTimeline from './SubmissionTimeline'
import { STATUS_META } from './contributionConstants'
import { formatFullDate } from './submissionTracking'

function DetailRow({ label, value }) {
  if (!value) return null
  return (
    <div>
      <dt className="text-[11px] font-bold uppercase tracking-wider text-charcoal/45 dark:text-white/45">
        {label}
      </dt>
      <dd className="mt-0.5 text-sm text-charcoal dark:text-white/90">{value}</dd>
    </div>
  )
}

export default function SubmissionDetailModal({
  item,
  onClose,
  onEdit,
  onSubmitDraft,
  onReviseRejected,
  submittingDraftId = null,
}) {
  useEffect(() => {
    if (!item) return undefined
    const handleKey = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [item, onClose])

  if (!item) return null

  const payload = item.payload || {}
  const status = STATUS_META[item.status] || STATUS_META.submitted
  const cover = Array.isArray(payload.images) ? payload.images[0]?.url : ''
  const contact = payload.contactInfo || {}
  const location = payload.location || null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="submission-detail-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-charcoal/10 bg-white shadow-2xl dark:border-white/10 dark:bg-slate-900">
        {/* Header media */}
        <div className="relative h-44 bg-gradient-to-br from-forest to-charcoal">
          {cover ? (
            <img src={resolveAssetUrl(cover)} alt={payload.name || 'Submission cover'} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-white/45">
              <ContributionIcon name="compass" className="size-10" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-charcoal/70 via-charcoal/20 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close submission details"
            className="absolute right-4 top-4 rounded-full bg-charcoal/70 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-sm hover:bg-charcoal"
          >
            Close
          </button>
          <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-end justify-between gap-2 text-white">
            <div>
              <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${status.badgeClass}`}>
                {status.label}
              </span>
              <h2 id="submission-detail-title" className="mt-2 font-display text-2xl font-bold">
                {payload.name || 'Untitled draft'}
              </h2>
            </div>
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
              {item.type === 'service' ? 'Local service' : 'Hidden destination'}
            </span>
          </div>
        </div>

        <div className="space-y-6 p-6">
          {/* Timeline */}
          <div className="rounded-2xl border border-charcoal/10 bg-slate-50 p-4 dark:border-white/10 dark:bg-slate-800/50">
            <p className="mb-3 text-xs font-bold uppercase tracking-wider text-charcoal/50 dark:text-white/50">
              Review progress
            </p>
            <SubmissionTimeline status={item.status} />
            <p className="mt-3 text-xs text-charcoal/60 dark:text-white/55">{status.description}</p>
          </div>

          {/* Moderator Note */}
          {item.moderatorNote && (
            <div
              className={`rounded-2xl border px-4 py-3 text-sm ${
                item.status === 'rejected'
                  ? 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200'
                  : item.status === 'approved'
                    ? 'border-emerald/30 bg-emerald/10 text-forest dark:text-emerald-200'
                    : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-200'
              }`}
            >
              <p className="text-xs font-bold uppercase tracking-wider opacity-80">Moderator feedback</p>
              <p className="mt-1">{item.moderatorNote}</p>
            </div>
          )}

          {/* Description */}
          {payload.description && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-charcoal/45 dark:text-white/45">
                Description
              </h3>
              <p className="mt-1.5 text-sm leading-6 text-charcoal/85 dark:text-white/80">
                {payload.description}
              </p>
            </div>
          )}

          {/* Structured metadata */}
          <dl className="grid gap-4 sm:grid-cols-2">
            <DetailRow label="Location" value={[payload.town, payload.district].filter(Boolean).join(', ')} />
            <DetailRow label="Category" value={payload.category} />
            <DetailRow label="Best time to visit" value={payload.bestTimeToVisit} />
            <DetailRow label="Entry fee" value={payload.entryFee} />
            <DetailRow label="Opening hours" value={payload.openingHours} />
            <DetailRow
              label="Coordinates"
              value={location ? `${location.latitude}, ${location.longitude}` : ''}
            />
            <DetailRow label="Directions" value={payload.directions} />
            <DetailRow
              label="Contact info"
              value={[contact.name, contact.phone, contact.email].filter(Boolean).join(' · ')}
            />
            <DetailRow label="Created" value={formatFullDate(item.createdAt)} />
            <DetailRow label="Last updated" value={formatFullDate(item.updatedAt)} />
          </dl>

          {/* Tags */}
          {(payload.activities?.length > 0 || payload.facilities?.length > 0) && (
            <div className="space-y-3">
              {payload.activities?.length > 0 && (
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-charcoal/45 dark:text-white/45">
                    Activities
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {payload.activities.map((a) => (
                      <span
                        key={a}
                        className="rounded-full bg-emerald/10 px-2.5 py-1 text-xs font-semibold text-forest dark:bg-emerald/20 dark:text-emerald-200"
                      >
                        {a}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {payload.facilities?.length > 0 && (
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-charcoal/45 dark:text-white/45">
                    Facilities
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {payload.facilities.map((f) => (
                      <span
                        key={f}
                        className="rounded-full bg-charcoal/5 px-2.5 py-1 text-xs font-semibold text-charcoal/75 dark:bg-white/10 dark:text-white/75"
                      >
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Extra photos */}
          {Array.isArray(payload.images) && payload.images.length > 1 && (
            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-charcoal/45 dark:text-white/45">
                Attached photos ({payload.images.length})
              </p>
              <div className="grid grid-cols-3 gap-2">
                {payload.images.map((img, idx) => (
                  <div key={`${img.url}-${idx}`} className="overflow-hidden rounded-xl bg-charcoal/10">
                    <img
                      src={resolveAssetUrl(img.url)}
                      alt={img.caption || `Photo ${idx + 1}`}
                      className="h-20 w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-charcoal/10 pt-4 dark:border-white/10">
            {item.status === 'draft' && onSubmitDraft && (
              <button
                type="button"
                disabled={submittingDraftId === item.id}
                onClick={async () => {
                  await onSubmitDraft(item)
                  onClose()
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald px-4 py-2 text-xs font-bold text-white hover:bg-emerald-dark disabled:opacity-50"
              >
                <ContributionIcon name="send" className="size-3.5" />
                {submittingDraftId === item.id ? 'Submitting...' : 'Submit for review'}
              </button>
            )}

            {item.status === 'rejected' && onReviseRejected && (
              <button
                type="button"
                onClick={() => {
                  onReviseRejected(item)
                  onClose()
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald px-4 py-2 text-xs font-bold text-white hover:bg-emerald-dark"
              >
                <ContributionIcon name="edit" className="size-3.5" />
                Revise & resubmit
              </button>
            )}

            {status.canEdit && onEdit && (
              <button
                type="button"
                onClick={() => {
                  onEdit(item)
                  onClose()
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-charcoal/15 px-4 py-2 text-xs font-bold text-charcoal hover:border-emerald hover:text-emerald dark:border-white/15 dark:text-white"
              >
                <ContributionIcon name="edit" className="size-3.5" />
                Edit suggestion
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-xs font-bold text-charcoal/65 hover:bg-charcoal/5 dark:text-white/65 dark:hover:bg-white/10 dark:hover:text-white"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
