import { useCallback, useEffect, useRef, useState } from 'react'
import { listInquiries, updateInquiry } from '../../services/adminApi'
import { INQUIRY_STATUSES, buildStatusClass } from './helpers'

const EMPTY_FILTERS = { status: '' }

export default function InquiriesSection({ active, refreshKey, showStatus }) {
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [inquiries, setInquiries] = useState(null)
  const [drafts, setDrafts] = useState({})
  const filtersRef = useRef(EMPTY_FILTERS)

  const load = useCallback(async function () {
    try {
      const data = await listInquiries(filtersRef.current)
      const nextDrafts = {}
      let i

      for (i = 0; i < data.inquiries.length; i++) {
        const item = data.inquiries[i]
        let reply = ''
        if (item.adminReply) {
          reply = item.adminReply
        }
        nextDrafts[item.id] = { status: item.status, reply: reply }
      }
      setInquiries(data.inquiries)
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
    setInquiries(null)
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

  async function saveInquiry(id, originalStatus) {
    const draft = drafts[id]
    const body = {}
    let hasChanges = false

    if (draft.status !== originalStatus) {
      body.status = draft.status
      hasChanges = true
    }
    if (draft.reply.length > 0) {
      body.adminReply = draft.reply
      hasChanges = true
    }
    if (!hasChanges) {
      showStatus('No changes to save.', 'error')
      return
    }

    try {
      const data = await updateInquiry(id, body)
      showStatus('Inquiry updated to ' + data.inquiry.status + '.', 'success')
      await load()
    } catch (error) {
      showStatus(error.message, 'error')
    }
  }

  return (
    <section id="section-inquiries" className={'admin-section' + (active ? '' : ' hidden')}>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Inquiries</h2>
          <span id="inquiries-count" className="badge">
            {(inquiries ? inquiries.length : 0)} inquiries
          </span>
        </div>

        <form id="inquiries-filter-form" className="filter-bar" onSubmit={handleFilterSubmit}>
          <select
            id="inquiries-status"
            className="field-input compact-input"
            name="status"
            aria-label="Filter by status"
            value={filters.status}
            onChange={handleFilterChange}
          >
            <option value="">All statuses</option>
            <option value="new">new</option>
            <option value="read">read</option>
            <option value="replied">replied</option>
            <option value="closed">closed</option>
          </select>
          <button type="submit" className="small-button">Apply filters</button>
        </form>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Subject</th>
                <th>Message</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="inquiries-table-body">
              {inquiries === null && (
                <tr><td colSpan={6} className="empty-state">Loading inquiries…</td></tr>
              )}
              {inquiries !== null && inquiries.length === 0 && (
                <tr><td colSpan={6} className="empty-state">No inquiries match the filters.</td></tr>
              )}
              {inquiries !== null && inquiries.map(function (item) {
                const draft = drafts[item.id]
                return (
                  <tr key={item.id}>
                    <td>{item.name}</td>
                    <td>{item.email}</td>
                    <td>{item.subject}</td>
                    <td className="message-cell">{item.message}</td>
                    <td className={buildStatusClass(item.status)}>{item.status}</td>
                    <td>
                      <div className="action-inline">
                        <select
                          id={'inquiry-status-' + item.id}
                          className="field-input compact-input"
                          data-item-id={item.id}
                          data-field="status"
                          value={draft.status}
                          onChange={handleDraftChange}
                        >
                          {INQUIRY_STATUSES.map(function (status) {
                            return <option key={status} value={status}>{status}</option>
                          })}
                        </select>
                        <input
                          id={'inquiry-reply-' + item.id}
                          className="field-input compact-input"
                          type="text"
                          placeholder="Admin reply (optional)"
                          data-item-id={item.id}
                          data-field="reply"
                          value={draft.reply}
                          onChange={handleDraftChange}
                        />
                        <button
                          type="button"
                          className="small-button"
                          data-id={item.id}
                          data-original-status={item.status}
                          onClick={function () { saveInquiry(item.id, item.status) }}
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
