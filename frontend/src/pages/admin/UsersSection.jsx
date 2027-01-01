import { useCallback, useEffect, useRef, useState } from 'react'
import { listUsers, updateUserRole } from '../../services/adminApi'
import { USER_ROLES, buildStatusClass } from './helpers'

const EMPTY_FILTERS = { q: '', role: '', status: '' }

export default function UsersSection({ active, refreshKey, showStatus }) {
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [users, setUsers] = useState(null)
  const [roleDrafts, setRoleDrafts] = useState({})
  const filtersRef = useRef(EMPTY_FILTERS)

  const load = useCallback(async function () {
    try {
      const data = await listUsers(filtersRef.current)
      const nextDrafts = {}
      let i

      for (i = 0; i < data.users.length; i++) {
        nextDrafts[data.users[i].id] = data.users[i].role
      }
      setUsers(data.users)
      setRoleDrafts(nextDrafts)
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
    setUsers(null)
    load()
  }

  function handleRoleChange(event) {
    const next = Object.assign({}, roleDrafts)
    next[event.target.dataset.userId] = event.target.value
    setRoleDrafts(next)
  }

  async function saveRole(userId) {
    let role = roleDrafts[userId]
    if (!role) {
      role = 'tourist'
    }
    try {
      const data = await updateUserRole(userId, role)
      showStatus('Role updated to ' + data.user.role + ' for ' + data.user.name + '.', 'success')
      await load()
    } catch (error) {
      showStatus(error.message, 'error')
    }
  }

  return (
    <section id="section-users" className={'admin-section' + (active ? '' : ' hidden')}>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Users</h2>
          <span id="users-count" className="badge">{(users ? users.length : 0)} users</span>
        </div>

        <form id="users-filter-form" className="filter-bar" onSubmit={handleFilterSubmit}>
          <input
            id="users-q"
            className="field-input compact-input"
            type="search"
            name="q"
            placeholder="Search name or email"
            value={filters.q}
            onChange={handleFilterChange}
          />
          <select
            id="users-role"
            className="field-input compact-input"
            name="role"
            aria-label="Filter by role"
            value={filters.role}
            onChange={handleFilterChange}
          >
            <option value="">All roles</option>
            <option value="tourist">tourist</option>
            <option value="contributor">contributor</option>
            <option value="admin">admin</option>
          </select>
          <select
            id="users-status"
            className="field-input compact-input"
            name="status"
            aria-label="Filter by status"
            value={filters.status}
            onChange={handleFilterChange}
          >
            <option value="">All statuses</option>
            <option value="active">active</option>
            <option value="suspended">suspended</option>
          </select>
          <button type="submit" className="small-button">Apply filters</button>
        </form>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="users-table-body">
              {users === null && (
                <tr><td colSpan={5} className="empty-state">Loading users…</td></tr>
              )}
              {users !== null && users.length === 0 && (
                <tr><td colSpan={5} className="empty-state">No users match the filters.</td></tr>
              )}
              {users !== null && users.map(function (user) {
                return (
                  <tr key={user.id}>
                    <td>{user.name}</td>
                    <td>{user.email}</td>
                    <td className="role-select-cell">
                      <select
                        id={'role-select-' + user.id}
                        className="field-input compact-input"
                        aria-label={'Role for user ' + user.id}
                        data-user-id={user.id}
                        value={roleDrafts[user.id] || user.role}
                        onChange={handleRoleChange}
                      >
                        {USER_ROLES.map(function (role) {
                          return <option key={role} value={role}>{role}</option>
                        })}
                      </select>
                    </td>
                    <td className={buildStatusClass(user.status)}>{user.status}</td>
                    <td>
                      <button
                        type="button"
                        className="small-button save-role-button"
                        data-user-id={user.id}
                        onClick={function () { saveRole(user.id) }}
                      >
                        Save role
                      </button>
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
