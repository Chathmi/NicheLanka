import { useMemo, useState } from 'react'
import { resolveAssetUrl } from '../../lib/assetUrl'
import ContributionIcon from './ContributionIcons'
import SubmissionDetailModal from './SubmissionDetailModal'
import SubmissionSummaryCards from './SubmissionSummaryCards'
import SubmissionTimeline from './SubmissionTimeline'
import { STATUS_META } from './contributionConstants'
import {
  TRACKING_SORT_OPTIONS,
  TRACKING_TYPE_OPTIONS,
  computeTrackingSummary,
  filterAndSortSubmissions,
  formatRelativeDate,
} from './submissionTracking'

const FILTER_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'draft', label: 'Drafts' },
]

export default function MySubmissionsList({
  items = [],
  summary = null,
  loading = false,
  error = '',
  deletingId = null,
  submittingDraftId = null,
  onRetry,
  onEdit,
  onProposeChange,
  onSubmitDraft,
  onReviseRejected,
  onDelete,
  onStartNew,
}) {
  const [statusFilter, setStatusFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState('updated')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [selectedItem, setSelectedItem] = useState(null)

  const computedSummary = useMemo(
    () => summary || computeTrackingSummary(items),
    [summary, items]
  )

  const filtered = useMemo(
    () =>
      filterAndSortSubmissions(items, {
        status: statusFilter,
        type: typeFilter,
        q: searchQuery,
        sort: sortBy,
      }),
    [items, statusFilter, typeFilter, searchQuery, sortBy]
  )

  const countFor = (value) => {
    if (value === 'all') return computedSummary.total
    return computedSummary[value] || 0
  }

  const resetFilters = () => {
    setStatusFilter('all')
    setTypeFilter('all')
    setSearchQuery('')
    setSortBy('updated')
  }

  const hasActiveFilters = statusFilter !== 'all' || typeFilter !== 'all' || Boolean(searchQuery.trim())

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="h-24 animate-pulse rounded-2xl bg-charcoal/10 dark:bg-white/10" />
          ))}
        </div>
        {[0, 1, 2].map((idx) => (
          <div key={idx} className="h-36 animate-pulse rounded-3xl bg-charcoal/10 dark:bg-white/10" />
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-3xl border border-rose-200 bg-rose-50 p-8 text-center dark:border-rose-500/30 dark:bg-rose-500/10"
      >
        <p className="font-bold text-rose-700 dark:text-rose-300">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-rose-700"
        >
          Try again
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Status overview cards */}
      <SubmissionSummaryCards
        summary={computedSummary}
        activeStatus={statusFilter}
        onSelectStatus={setStatusFilter}
      />

      {/* Search, type & sort toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-sm sm:flex-row sm:items-center dark:border-white/10 dark:bg-slate-900">
        <div className="relative flex-1">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by place name, town, category, or moderator note..."
            aria-label="Search submissions"
            className="w-full rounded-xl border border-charcoal/15 bg-slate-50 px-3.5 py-2 text-sm text-charcoal outline-none placeholder:text-charcoal/40 focus:border-emerald focus:bg-white focus:ring-4 focus:ring-emerald/15 dark:border-white/15 dark:bg-slate-800 dark:text-white dark:placeholder:text-white/40"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter by submission type"
            className="rounded-xl border border-charcoal/15 bg-white px-3 py-2 text-xs font-bold text-charcoal outline-none focus:border-emerald dark:border-white/15 dark:bg-slate-800 dark:text-white"
          >
            {TRACKING_TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort submissions"
            className="rounded-xl border border-charcoal/15 bg-white px-3 py-2 text-xs font-bold text-charcoal outline-none focus:border-emerald dark:border-white/15 dark:bg-slate-800 dark:text-white"
          >
            {TRACKING_SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-xl px-3 py-2 text-xs font-bold text-emerald hover:bg-emerald/10"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Status filter pills */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter submissions by status">
        {FILTER_OPTIONS.map((option) => {
          const active = statusFilter === option.value
          return (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setStatusFilter(option.value)}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition ${
                active
                  ? 'border-emerald bg-emerald text-white'
                  : 'border-charcoal/15 bg-white text-charcoal/70 hover:border-emerald hover:text-emerald dark:border-white/15 dark:bg-slate-900 dark:text-white/70'
              }`}
            >
              {option.label}
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  active ? 'bg-white/20 text-white' : 'bg-charcoal/5 text-charcoal/60 dark:bg-white/10 dark:text-white/60'
                }`}
              >
                {countFor(option.value)}
              </span>
            </button>
          )
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-charcoal/15 bg-white py-16 text-center dark:border-white/15 dark:bg-slate-900">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-emerald/10 text-emerald">
            <ContributionIcon name="compass" className="size-7" />
          </span>
          <h3 className="mt-4 font-display text-lg font-bold text-charcoal dark:text-white">
            {items.length === 0 ? 'No suggestions yet' : 'No matching submissions'}
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-charcoal/55 dark:text-white/50">
            {items.length === 0
              ? 'Know a quiet trail, coastal viewpoint, or local workshop in Galle? Share it with the community.'
              : 'Try clearing your search or switching status filters to view other submissions.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-xl border border-charcoal/15 px-5 py-2.5 text-sm font-bold text-charcoal hover:border-emerald hover:text-emerald dark:border-white/15 dark:text-white"
              >
                Clear filters
              </button>
            )}
            <button
              type="button"
              onClick={onStartNew}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-dark"
            >
              <ContributionIcon name="plus" className="size-4" />
              Suggest a destination
            </button>
          </div>
        </div>
      ) : (
        <ul className="space-y-4">
          {filtered.map((item) => {
            const payload = item.payload || {}
            const status = STATUS_META[item.status] || STATUS_META.submitted
            const cover = Array.isArray(payload.images) ? payload.images[0]?.url : ''
            const confirming = confirmDeleteId === item.id
            const isDeleting = deletingId === item.id

            return (
              <li
                key={item.id}
                className="rounded-3xl border border-charcoal/10 bg-white p-5 shadow-sm transition hover:border-emerald/30 dark:border-white/10 dark:bg-slate-900"
              >
                <div className="flex flex-col gap-5 sm:flex-row">
                  <div className="h-32 w-full shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br from-forest to-charcoal sm:h-32 sm:w-44">
                    {cover ? (
                      <img src={resolveAssetUrl(cover)} alt={payload.name || 'Suggested place'} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-white/50">
                        <ContributionIcon name="image" className="size-7" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-3 py-1 text-xs font-bold ${status.badgeClass}`}>
                          {status.label}
                        </span>
                        <span className="rounded-full bg-charcoal/5 px-2.5 py-1 text-[11px] font-semibold text-charcoal/65 dark:bg-white/10 dark:text-white/65">
                          {item.type === 'service' ? 'Local service' : 'Destination'}
                        </span>
                        {payload.category && (
                          <span className="text-xs font-medium text-charcoal/50 dark:text-white/50">
                            {payload.category}
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-charcoal/45 dark:text-white/45">
                        Updated {formatRelativeDate(item.updatedAt || item.createdAt)}
                      </span>
                    </div>

                    <h3 className="font-display text-lg font-bold text-charcoal dark:text-white">
                      {payload.name || 'Untitled draft'}
                    </h3>

                    <p className="flex items-center gap-1 text-xs font-semibold text-emerald">
                      <ContributionIcon name="map" className="size-3.5" />
                      {[payload.town, payload.district].filter(Boolean).join(', ') || 'Location not set'}
                    </p>

                    {payload.description && (
                      <p className="line-clamp-2 text-sm text-charcoal/65 dark:text-white/60">
                        {payload.description}
                      </p>
                    )}

                    {/* Compact tracking timeline */}
                    <div className="max-w-md pt-1">
                      <SubmissionTimeline status={item.status} compact />
                    </div>

                    {item.moderatorNote && (
                      <div
                        className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                          item.status === 'rejected'
                            ? 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200'
                            : item.status === 'approved'
                              ? 'border-emerald/25 bg-emerald/10 text-forest dark:text-emerald-200'
                              : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200'
                        }`}
                      >
                        <span className="font-bold">Moderator note:</span> {item.moderatorNote}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => setSelectedItem(item)}
                        className="text-xs font-bold text-forest underline-offset-4 hover:underline dark:text-emerald-300"
                      >
                        View full details
                      </button>

                      <div className="flex flex-wrap items-center gap-2">
                        {item.status === 'draft' && onSubmitDraft && (
                          <button
                            type="button"
                            disabled={submittingDraftId === item.id || isDeleting}
                            onClick={() => onSubmitDraft(item)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-dark disabled:opacity-50"
                          >
                            <ContributionIcon name="send" className="size-3.5" />
                            {submittingDraftId === item.id ? 'Submitting...' : 'Submit for review'}
                          </button>
                        )}

                        {item.status === 'rejected' && onReviseRejected && (
                          <button
                            type="button"
                            onClick={() => onReviseRejected(item)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-dark"
                          >
                            <ContributionIcon name="edit" className="size-3.5" />
                            Revise & resubmit
                          </button>
                        )}

                        {item.status === 'approved' && (
                          <>
                            {item.revision && (
                              <span className="text-xs font-bold">
                                {item.revision.status === 'pending'
                                  ? 'Change waiting for review'
                                  : `Change not accepted${item.revision.note ? `: ${item.revision.note}` : ''}`}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => onProposeChange(item)}
                              className="rounded-xl border border-charcoal/15 px-3.5 py-2 text-xs font-bold dark:border-white/15"
                            >
                              Propose changes
                            </button>
                          </>
                        )}

                        {status.canEdit && (
                          <button
                            type="button"
                            onClick={() => onEdit(item)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-charcoal/15 px-3.5 py-2 text-xs font-bold text-charcoal transition hover:border-emerald hover:text-emerald dark:border-white/15 dark:text-white"
                          >
                            <ContributionIcon name="edit" className="size-3.5" />
                            Edit
                          </button>
                        )}

                        {status.canDelete && !confirming && (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-50 dark:border-rose-500/30 dark:text-rose-400 dark:hover:bg-rose-500/15"
                          >
                            <ContributionIcon name="trash" className="size-3.5" />
                            Delete
                          </button>
                        )}

                        {status.canDelete && confirming && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={async () => {
                                await onDelete(item.id)
                                setConfirmDeleteId(null)
                              }}
                              className="rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                            >
                              {isDeleting ? 'Deleting...' : 'Confirm delete'}
                            </button>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-xl px-2.5 py-2 text-xs font-semibold text-charcoal/60 hover:text-charcoal dark:text-white/60 dark:hover:text-white"
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <SubmissionDetailModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onEdit={onEdit}
        onSubmitDraft={onSubmitDraft}
        onReviseRejected={onReviseRejected}
        submittingDraftId={submittingDraftId}
      />
    </div>
  )
}
