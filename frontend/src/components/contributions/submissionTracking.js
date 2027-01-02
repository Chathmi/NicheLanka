export const TRACKING_SORT_OPTIONS = [
  { value: 'updated', label: 'Recently updated' },
  { value: 'newest', label: 'Newest submitted' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'name_asc', label: 'Name A–Z' },
]

export const TRACKING_TYPE_OPTIONS = [
  { value: 'all', label: 'All types' },
  { value: 'attraction', label: 'Hidden destinations' },
  { value: 'service', label: 'Local services' },
]

export function isPendingStatus(status) {
  return status === 'submitted' || status === 'under_review'
}

export function computeTrackingSummary(items = []) {
  const summary = {
    total: items.length,
    draft: 0,
    submitted: 0,
    under_review: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    approvalRate: null,
  }

  for (const item of items) {
    if (item.status === 'draft') summary.draft += 1
    else if (item.status === 'submitted') {
      summary.submitted += 1
      summary.pending += 1
    } else if (item.status === 'under_review') {
      summary.under_review += 1
      summary.pending += 1
    } else if (item.status === 'approved') summary.approved += 1
    else if (item.status === 'rejected') summary.rejected += 1
  }

  const reviewed = summary.approved + summary.rejected
  summary.approvalRate = reviewed > 0 ? Math.round((summary.approved / reviewed) * 100) : null
  return summary
}

export function getSubmissionTimeline(status) {
  if (status === 'draft') {
    return [
      { key: 'draft', label: 'Draft', state: 'current' },
      { key: 'submitted', label: 'Submitted', state: 'upcoming' },
      { key: 'under_review', label: 'In review', state: 'upcoming' },
      { key: 'decision', label: 'Decision', state: 'upcoming' },
    ]
  }
  if (status === 'submitted') {
    return [
      { key: 'draft', label: 'Draft', state: 'completed' },
      { key: 'submitted', label: 'Submitted', state: 'current' },
      { key: 'under_review', label: 'In review', state: 'upcoming' },
      { key: 'decision', label: 'Decision', state: 'upcoming' },
    ]
  }
  if (status === 'under_review') {
    return [
      { key: 'draft', label: 'Draft', state: 'completed' },
      { key: 'submitted', label: 'Submitted', state: 'completed' },
      { key: 'under_review', label: 'In review', state: 'current' },
      { key: 'decision', label: 'Decision', state: 'upcoming' },
    ]
  }
  if (status === 'approved') {
    return [
      { key: 'draft', label: 'Draft', state: 'completed' },
      { key: 'submitted', label: 'Submitted', state: 'completed' },
      { key: 'under_review', label: 'In review', state: 'completed' },
      { key: 'decision', label: 'Approved', state: 'completed' },
    ]
  }
  if (status === 'rejected') {
    return [
      { key: 'draft', label: 'Draft', state: 'completed' },
      { key: 'submitted', label: 'Submitted', state: 'completed' },
      { key: 'under_review', label: 'In review', state: 'completed' },
      { key: 'decision', label: 'Rejected', state: 'rejected' },
    ]
  }
  return [
    { key: 'draft', label: 'Draft', state: 'current' },
    { key: 'submitted', label: 'Submitted', state: 'upcoming' },
    { key: 'under_review', label: 'In review', state: 'upcoming' },
    { key: 'decision', label: 'Decision', state: 'upcoming' },
  ]
}

export function filterAndSortSubmissions(items = [], { status = 'all', type = 'all', q = '', sort = 'updated' } = {}) {
  const needle = q.trim().toLowerCase()

  const filtered = items.filter((item) => {
    if (status === 'pending' && !isPendingStatus(item.status)) return false
    if (status !== 'all' && status !== 'pending' && item.status !== status) return false
    if (type !== 'all' && item.type !== type) return false

    if (needle) {
      const payload = item.payload || {}
      const haystack = [payload.name, payload.town, payload.district, payload.category, item.moderatorNote]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      if (!haystack.includes(needle)) return false
    }
    return true
  })

  const sorted = [...filtered]
  sorted.sort((a, b) => {
    if (sort === 'name_asc') {
      return (a.payload?.name || '').localeCompare(b.payload?.name || '')
    }
    if (sort === 'oldest') {
      return new Date(a.createdAt || 0) - new Date(b.createdAt || 0)
    }
    if (sort === 'newest') {
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
    }
    return new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0)
  })

  return sorted
}

export function formatRelativeDate(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000)
  if (diffSec < 60 && diffSec >= 0) return 'Just now'
  if (diffSec < 3600 && diffSec >= 0) return `${Math.floor(diffSec / 60)}m ago`
  if (diffSec < 86400 && diffSec >= 0) return `${Math.floor(diffSec / 3600)}h ago`
  if (diffSec < 604800 && diffSec >= 0) return `${Math.floor(diffSec / 86400)}d ago`
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

export function formatFullDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
