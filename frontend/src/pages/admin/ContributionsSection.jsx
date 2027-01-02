import { useCallback, useEffect, useRef, useState } from 'react'
import { resolveAssetUrl } from '../../lib/assetUrl'
import { listContributions, reviewRevision, updateContribution } from '../../services/adminApi'
import { CONTRIBUTION_STATUSES, buildStatusClass, getPayloadValue } from './helpers'

const EMPTY_FILTERS = { status: '', type: '' }

function SubmissionDetails({ payload }) {
  const contact = payload.contactInfo || {}
  const location = payload.location
  const rows = [
    ['Town', payload.town],
    ['Category', payload.category],
    ['Description', payload.description],
    ['Directions', payload.directions],
    ['Location', location && `${location.latitude}, ${location.longitude}`],
    ['Activities', (payload.activities || []).join(', ')],
    ['Facilities', (payload.facilities || []).join(', ')],
    ['Best time', payload.bestTimeToVisit],
    ['Entry fee', payload.entryFee],
    ['Opening hours', payload.openingHours],
    ['Contact', [contact.name, contact.phone, contact.email].filter(Boolean).join(' · ')],
  ]
  return (
    <details>
      <summary>View details</summary>
      {rows.filter((row) => row[1]).map(([label, value]) => (
        <p key={label}><strong>{label}:</strong> {value}</p>
      ))}
      {(payload.images || []).map((image) => (
        <a key={image.url} href={resolveAssetUrl(image.url)} target="_blank" rel="noreferrer">
          <img src={resolveAssetUrl(image.url)} alt={image.caption || 'Submitted photo'} width="96" />
        </a>
      ))}
    </details>
  )
}

export default function ContributionsSection({ active, refreshKey, showStatus }) {
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [contributions, setContributions] = useState(null)
  const [drafts, setDrafts] = useState({})
  const filtersRef = useRef(EMPTY_FILTERS)

  const load = useCallback(async function () {
    try {
      const data = await listContributions(filtersRef.current)
      const nextDrafts = {}
      let i

      for (i = 0; i < data.contributions.length; i++) {
        const item = data.contributions[i]
        let note = ''
        if (item.moderatorNote) {
          note = item.moderatorNote
        }
        nextDrafts[item.id] = { status: item.status, note: note }
      }
      setContributions(data.contributions)
      setDrafts(nextDrafts)
    } catch (error) {
      showStatus(error.message, 'error')
    }
  }, [showStatus])

  useEffect(function () {
    if (refreshKey > 0) {
      load()
    }
  }, [refreshKey, load])

  function handleFilterChange(event) {
    const next = Object.assign({}, filtersRef.current)
    next[event.target.name] = event.target.value
    filtersRef.current = next
    setFilters(next)
  }

  function handleFilterSubmit(event) {
    event.preventDefault()
    setContributions(null)
    load()
  }

  function handleDraftChange(event) {
    const id = event.target.dataset.itemId
    const field = event.target.dataset.field
    const next = Object.assign({}, drafts)
    next[id] = Object.assign({}, drafts[id])
    next[id][field] = event.target.value
    setDrafts(next)
  }

  async function decideRevision(item, decision) {
    // the note box starts with the old moderator note; don't reuse it as the reason
    const typed = drafts[item.id].note
    const note = typed === (item.moderatorNote || '') ? '' : typed
    try {
      await reviewRevision(item.id, { decision: decision, note: note })
      showStatus(decision === 'approve' ? 'Change published.' : 'Change rejected.', 'success')
      await load()
    } catch (error) {
      showStatus(error.message, 'error')
    }
  }

  async function saveContribution(id) {
    const draft = drafts[id]
    const body = { status: draft.status }
    if (draft.note.length > 0) {
      body.moderatorNote = draft.note
    }
    try {
      const data = await updateContribution(id, body)
      showStatus('Contribution status saved: ' + data.contribution.status + '.', 'success')
      await load()
    } catch (error) {
      showStatus(error.message, 'error')
    }
  }

  return (
    <section id="section-contributions" className={'admin-section' + (active ? '' : ' hidden')}>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Community queue</h2>
          <span id="contributions-count" className="badge">
            {(contributions ? contributions.length : 0)} contributions
          </span>
        </div>

        <form id="contributions-filter-form" className="filter-bar" onSubmit={handleFilterSubmit}>
          <select
            id="contributions-status"
            className="field-input compact-input"
            name="status"
            aria-label="Filter by status"
            value={filters.status}
            onChange={handleFilterChange}
          >
            <option value="">All statuses</option>
            <option value="draft">draft</option>
            <option value="submitted">submitted</option>
            <option value="under_review">under_review</option>
            <option value="approved">approved</option>
            <option value="rejected">rejected</option>
          </select>
          <select
            id="contributions-type"
            className="field-input compact-input"
            name="type"
            aria-label="Filter by type"
            value={filters.type}
            onChange={handleFilterChange}
          >
            <option value="">All types</option>
            <option value="attraction">attraction</option>
            <option value="service">service</option>
          </select>
          <button type="submit" className="small-button">Apply filters</button>
        </form>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Spot title</th>
                <th>Category</th>
                <th>Province / Town</th>
                <th>Submitted by</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="contributions-table-body">
              {contributions === null && (
                <tr><td colSpan={6} className="empty-state">Loading contributions…</td></tr>
              )}
              {contributions !== null && contributions.length === 0 && (
                <tr><td colSpan={6} className="empty-state">No contributions match the filters.</td></tr>
              )}
              {contributions !== null && contributions.map(function (item) {
                const draft = drafts[item.id]
                return (
                  <tr key={item.id}>
                    <td>
                      {getPayloadValue(item.payload, ['title', 'name', 'subject'])}
                      <SubmissionDetails payload={item.payload || {}} />
                      {item.revision && item.revision.status === 'pending' && (
                        <div>
                          <strong>Change waiting: {item.revision.payload.name}</strong>
                          <SubmissionDetails payload={item.revision.payload} />
                          <button type="button" className="small-button" onClick={function () { decideRevision(item, 'approve') }}>
                            Accept change
                          </button>
                          <button type="button" className="small-button" onClick={function () { decideRevision(item, 'reject') }}>
                            Reject change
                          </button>
                        </div>
                      )}
                    </td>
                    <td>{getPayloadValue(item.payload, ['category', 'type'])}</td>
                    <td>{getPayloadValue(item.payload, ['province', 'town', 'location'])}</td>
                    <td>{item.submitter || item.user}</td>
                    <td className={buildStatusClass(item.status)}>{item.status}</td>
                    <td>
                      <div className="action-inline">
                        <select
                          id={'contribution-status-' + item.id}
                          className="field-input compact-input"
                          data-item-id={item.id}
                          data-field="status"
                          value={draft.status}
                          onChange={handleDraftChange}
                        >
                          {CONTRIBUTION_STATUSES.map(function (status) {
                            return <option key={status} value={status}>{status}</option>
                          })}
                        </select>
                        <input
                          id={'contribution-note-' + item.id}
                          className="field-input compact-input"
                          type="text"
                          placeholder="Moderator note (optional)"
                          data-item-id={item.id}
                          data-field="note"
                          value={draft.note}
                          onChange={handleDraftChange}
                        />
                        <button
                          type="button"
                          className="small-button"
                          data-id={item.id}
                          onClick={function () { saveContribution(item.id) }}
                        >
                          Save
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
