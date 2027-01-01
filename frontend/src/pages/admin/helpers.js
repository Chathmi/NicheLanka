export const USER_ROLES = ['tourist', 'contributor', 'admin']
export const CONTRIBUTION_STATUSES = ['draft', 'submitted', 'under_review', 'approved', 'rejected']
export const INQUIRY_STATUSES = ['new', 'read', 'replied', 'closed']

export function getPayloadValue(payload, keys) {
  let i

  for (i = 0; i < keys.length; i++) {
    const key = keys[i]
    if (payload) {
      const value = payload[key]
      if (value !== undefined && value !== null) {
        return String(value)
      }
    }
  }
  return '—'
}

export function formatTimestamp(value) {
  if (!value) {
    return '—'
  }
  const date = new Date(value)
  return date.toLocaleString()
}

export function buildStatusClass(status) {
  return 'status-text status-' + status
}
