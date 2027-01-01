import { useCallback, useEffect, useState } from 'react'
import '../../styles/admin.css'
import {
  clearAdminToken,
  fetchCurrentAdmin,
  getAdminToken,
  loginAdmin,
  saveAdminToken
} from '../../services/adminApi'
import { useTextScale } from '../../hooks/useTextScale'
import UsersSection from './UsersSection'
import ContributionsSection from './ContributionsSection'
import AttractionsSection from './AttractionsSection'
import InquiriesSection from './InquiriesSection'
import AuditLogsSection from './AuditLogsSection'

const SECTIONS = [
  { id: 'contributions', label: 'Contributions' },
  { id: 'attractions', label: 'Attractions' },
  { id: 'users', label: 'Users' },
  { id: 'inquiries', label: 'Inquiries' },
  { id: 'audit-logs', label: 'Audit logs' }
]

export default function AdminPage() {
  const [user, setUser] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [activeSection, setActiveSection] = useState('contributions')
  const [status, setStatus] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const textScale = useTextScale()

  const showStatus = useCallback(function (message, type) {
    setStatus({ message: message, type: type })
  }, [])

  function hideStatus() {
    setStatus(null)
  }

  useEffect(function () {
    if (!getAdminToken()) {
      return
    }
    let cancelled = false

    async function restoreSession() {
      try {
        const data = await fetchCurrentAdmin()
        if (cancelled) {
          return
        }
        if (data.user.role !== 'admin') {
          throw new Error('FORBIDDEN: This account does not have admin access.')
        }
        setUser(data.user)
        setRefreshKey(1)
      } catch (error) {
        if (cancelled) {
          return
        }
        clearAdminToken()
        setUser(null)
        showStatus(error.message, 'error')
      }
    }

    restoreSession()
    return function () {
      cancelled = true
    }
  }, [showStatus])

  async function handleLoginSubmit(event) {
    event.preventDefault()
    hideStatus()

    try {
      const data = await loginAdmin(email, password)
      saveAdminToken(data.token)
      const me = await fetchCurrentAdmin()
      if (me.user.role !== 'admin') {
        clearAdminToken()
        throw new Error('FORBIDDEN: This account does not have admin access.')
      }
      setUser(me.user)
      setPassword('')
      setRefreshKey(function (current) {
        return current + 1
      })
      showStatus('Signed in as an admin.', 'success')
    } catch (error) {
      clearAdminToken()
      setUser(null)
      showStatus(error.message, 'error')
    }
  }

  function handleSignOut() {
    clearAdminToken()
    setEmail('')
    setPassword('')
    setUser(null)
    hideStatus()
  }

  return (
    <div id="admin-root">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">N</span>
            <span className="brand-name">NicheLanka</span>
          </div>
          <div className="topbar-right">
            <span id="session-info" className={'topbar-tag' + (user ? '' : ' hidden')}>
              {user ? 'Signed in as ' + user.name : ''}
            </span>
            <div className="text-size-control">
              <button
                id="text-decrease-button"
                type="button"
                className="text-size-button"
                aria-label={'Decrease text size. Current size ' + textScale.label + '.'}
                disabled={textScale.decreaseDisabled}
                onClick={textScale.decrease}
              >
                A−
              </button>
              <button
                id="text-increase-button"
                type="button"
                className="text-size-button"
                aria-label={'Increase text size. Current size ' + textScale.label + '.'}
                disabled={textScale.increaseDisabled}
                onClick={textScale.increase}
              >
                A+
              </button>
            </div>
            <button
              id="sign-out-button"
              type="button"
              className={'sign-out-button' + (user ? '' : ' hidden')}
              onClick={handleSignOut}
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div
        id="status-banner"
        className={'status-banner' + (status ? ' status-' + status.type : ' hidden')}
        role="status"
      >
        {status ? status.message : ''}
      </div>

      <section id="login-panel" className={'login-panel' + (user ? ' hidden' : '')}>
        <div className="login-card">
          <h1 className="login-title">Admin sign in</h1>
          <p className="login-subtitle">Sign in with an admin account to use the moderation console.</p>
          <form id="login-form" onSubmit={handleLoginSubmit}>
            <label className="field-label" htmlFor="login-email">Email</label>
            <input
              id="login-email"
              className="field-input"
              type="email"
              name="email"
              autoComplete="username"
              required
              value={email}
              onChange={function (event) { setEmail(event.target.value) }}
            />

            <label className="field-label" htmlFor="login-password">Password</label>
            <input
              id="login-password"
              className="field-input"
              type="password"
              name="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={function (event) { setPassword(event.target.value) }}
            />

            <button id="login-button" type="submit" className="primary-button">Sign in</button>
          </form>
        </div>
      </section>

      <div id="admin-content" className={user ? '' : 'hidden'}>
        <nav className="section-nav" aria-label="Admin sections">
          {SECTIONS.map(function (section) {
            return (
              <button
                key={section.id}
                type="button"
                className={'nav-button' + (activeSection === section.id ? ' active' : '')}
                data-section={section.id}
                onClick={function () { setActiveSection(section.id) }}
              >
                {section.label}
              </button>
            )
          })}
        </nav>

        <main className="page">
          <div className="admin-banner">
            <div>
              <h1 className="banner-title">Admin &amp; moderation</h1>
              <p className="banner-subtitle">Review community spots and approve verified local knowledge.</p>
            </div>
            <div className="session-box">
              <span className="session-label">Active session</span>
              <span id="session-name" className="session-value">
                {user ? user.name + ' (' + user.role + ')' : 'Demo'}
              </span>
            </div>
          </div>

          <ContributionsSection
            active={activeSection === 'contributions'}
            refreshKey={refreshKey}
            showStatus={showStatus}
          />
          <AttractionsSection
            active={activeSection === 'attractions'}
            refreshKey={refreshKey}
            showStatus={showStatus}
          />
          <UsersSection
            active={activeSection === 'users'}
            refreshKey={refreshKey}
            showStatus={showStatus}
          />
          <InquiriesSection
            active={activeSection === 'inquiries'}
            refreshKey={refreshKey}
            showStatus={showStatus}
          />
          <AuditLogsSection
            active={activeSection === 'audit-logs'}
            refreshKey={refreshKey}
            showStatus={showStatus}
          />
        </main>
      </div>
    </div>
  )
}
