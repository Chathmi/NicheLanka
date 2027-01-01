import { useCallback, useEffect, useRef, useState } from 'react'
import { listAuditLogs } from '../../services/adminApi'
import { formatTimestamp } from './helpers'

const EMPTY_FILTERS = { action: '', entityType: '' }

export default function AuditLogsSection({ active, refreshKey, showStatus }) {
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [logs, setLogs] = useState(null)
  const filtersRef = useRef(EMPTY_FILTERS)

  const load = useCallback(async function () {
    try {
      const data = await listAuditLogs(filtersRef.current)
      setLogs(data.logs)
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
    setLogs(null)
    load()
  }

  return (
    <section id="section-audit-logs" className={'admin-section' + (active ? '' : ' hidden')}>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Audit logs</h2>
          <span id="audit-logs-count" className="badge badge-readonly">
            {(logs ? logs.length : 0)} logs · read-only
          </span>
        </div>

        <form id="audit-logs-filter-form" className="filter-bar" onSubmit={handleFilterSubmit}>
          <input
            id="audit-logs-action"
            className="field-input compact-input"
            type="search"
            name="action"
            placeholder="Exact action, e.g. user.role_changed"
            value={filters.action}
            onChange={handleFilterChange}
          />
          <select
            id="audit-logs-entity-type"
            className="field-input compact-input"
            name="entityType"
            aria-label="Filter by entity type"
            value={filters.entityType}
            onChange={handleFilterChange}
          >
            <option value="">All entity types</option>
            <option value="Attraction">Attraction</option>
            <option value="Contribution">Contribution</option>
            <option value="Inquiry">Inquiry</option>
            <option value="Review">Review</option>
            <option value="User">User</option>
          </select>
          <button type="submit" className="small-button">Apply filters</button>
        </form>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>When</th>
                <th>Actor</th>
                <th>Action</th>
                <th>Entity</th>
                <th>Entity ID</th>
                <th>Metadata</th>
              </tr>
            </thead>
            <tbody id="audit-logs-table-body">
              {logs === null && (
                <tr><td colSpan={6} className="empty-state">Loading audit logs…</td></tr>
              )}
              {logs !== null && logs.length === 0 && (
                <tr><td colSpan={6} className="empty-state">No audit logs match the filters.</td></tr>
              )}
              {logs !== null && logs.map(function (log) {
                let metadataText = '{}'
                if (log.metadata) {
                  metadataText = JSON.stringify(log.metadata)
                }
                return (
                  <tr key={log._id || log.createdAt + log.action}>
                    <td>{formatTimestamp(log.createdAt)}</td>
                    <td>{log.actorName}</td>
                    <td className="action-cell">{log.action}</td>
                    <td>{log.entityType}</td>
                    <td className="mono-cell">{log.entityId}</td>
                    <td className="message-cell">{metadataText}</td>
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
