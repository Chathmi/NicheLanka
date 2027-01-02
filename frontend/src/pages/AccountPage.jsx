import { useContext, useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { AuthContext } from '../context/authContext'
import { changePassword, fetchProfile, updateProfile } from '../services/authApi'

const inputClass =
  'mt-1.5 w-full rounded-xl border border-charcoal/15 bg-white px-4 py-2.5 text-sm text-charcoal outline-none focus:border-emerald focus:ring-4 focus:ring-emerald/15 dark:border-white/15 dark:bg-slate-800 dark:text-white'
const labelClass = 'block text-xs font-bold uppercase tracking-wider text-charcoal/60 dark:text-white/60'
const cardClass =
  'rounded-3xl border border-charcoal/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900'
const primaryButtonClass =
  'rounded-xl bg-emerald px-5 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-dark disabled:opacity-50'
const secondaryLinkClass =
  'rounded-xl border border-charcoal/15 px-4 py-2 text-sm font-bold text-charcoal transition hover:border-emerald hover:text-emerald dark:border-white/15 dark:text-white dark:hover:border-emerald-300 dark:hover:text-emerald-300'
const badgeClass =
  'rounded-full bg-charcoal/5 px-3 py-1 text-xs font-bold text-charcoal/70 dark:bg-white/10 dark:text-white/70'

const ROLE_LABELS = {
  tourist: 'Tourist',
  contributor: 'Contributor',
  admin: 'Admin',
}

function formatRole(role) {
  let label = ROLE_LABELS[role]
  if (!label) {
    label = role
  }
  return label
}

function getInitials(name) {
  if (!name) {
    return '?'
  }
  let parts = name.trim().split(/\s+/)
  let first = parts[0] ? parts[0][0] : ''
  let last = parts.length > 1 ? parts[parts.length - 1][0] : ''
  let initials = (first + last).toUpperCase()
  if (!initials) {
    return '?'
  }
  return initials
}

function formatMemberSince(createdAt) {
  if (!createdAt) {
    return ''
  }
  let date = new Date(createdAt)
  if (Number.isNaN(date.getTime())) {
    return ''
  }
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function getMessageClass(type) {
  if (type === 'error') {
    return 'text-sm font-semibold text-rose-600 dark:text-rose-300'
  }
  return 'text-sm font-semibold text-emerald-dark dark:text-emerald-300'
}

export default function AccountPage() {
  const { user, ready, logout, updateUser } = useContext(AuthContext)
  const navigate = useNavigate()

  const [profile, setProfile] = useState(null)
  const [loadingProfile, setLoadingProfile] = useState(true)
  const [profileError, setProfileError] = useState('')

  const [name, setName] = useState(user?.name || '')
  const [nameBusy, setNameBusy] = useState(false)
  const [nameMessage, setNameMessage] = useState(null)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordBusy, setPasswordBusy] = useState(false)
  const [passwordMessage, setPasswordMessage] = useState(null)

  const userId = user?.id

  useEffect(() => {
    if (!userId) {
      return undefined
    }
    let cancelled = false
    fetchProfile()
      .then((data) => {
        if (cancelled) {
          return
        }
        setProfile(data)
        setName(data.name)
        setProfileError('')
      })
      .catch((error) => {
        if (cancelled) {
          return
        }
        if (error.status === 401 || error.status === 403) {
          logout()
          return
        }
        setProfileError(error.message)
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingProfile(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [userId, logout])

  async function handleSaveName(event) {
    event.preventDefault()
    setNameMessage(null)
    let trimmed = name.trim()
    if (trimmed.length < 2 || trimmed.length > 80) {
      setNameMessage({ type: 'error', message: 'Name must be 2-80 characters.' })
      return
    }
    setNameBusy(true)
    try {
      let updated = await updateProfile(trimmed)
      setProfile((previous) => {
        return { ...previous, ...updated }
      })
      updateUser({ ...user, ...updated })
      setName(updated.name)
      setNameMessage({ type: 'success', message: 'Name updated.' })
    } catch (error) {
      setNameMessage({ type: 'error', message: error.message })
    } finally {
      setNameBusy(false)
    }
  }

  async function handleChangePassword(event) {
    event.preventDefault()
    setPasswordMessage(null)
    if (newPassword.length < 8) {
      setPasswordMessage({ type: 'error', message: 'New password must be at least 8 characters.' })
      return
    }
    if (newPassword === currentPassword) {
      setPasswordMessage({ type: 'error', message: 'New password must be different from the current password.' })
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordMessage({ type: 'error', message: 'New password and confirmation do not match.' })
      return
    }
    setPasswordBusy(true)
    try {
      await changePassword(currentPassword, newPassword)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordMessage({ type: 'success', message: 'Password updated. Use it next time you log in.' })
    } catch (error) {
      setPasswordMessage({ type: 'error', message: error.message })
    } finally {
      setPasswordBusy(false)
    }
  }

  function handleLogout() {
    let confirmed = window.confirm('Log out of your account?')
    if (!confirmed) {
      return
    }
    logout()
    navigate('/')
  }

  if (!ready) {
    return (
      <main className="min-h-screen bg-slate-50 px-5 py-12 text-charcoal dark:bg-slate-950 dark:text-white">
        <p className="mx-auto max-w-3xl text-sm text-charcoal/60 dark:text-white/60">Checking session...</p>
      </main>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  let displayUser = user
  if (profile) {
    displayUser = profile
  }
  let memberSince = formatMemberSince(displayUser.createdAt)
  let status = displayUser.status || 'active'

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-12 text-charcoal dark:bg-slate-950 dark:text-white">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-dark dark:text-emerald-300">
            Your account
          </p>
          <h1 className="font-display text-3xl font-bold">Account settings</h1>
          <p className="text-sm text-charcoal/60 dark:text-white/60">
            Manage your profile and password.
          </p>
        </header>

        {/* Profile summary */}
        <section className={cardClass}>
          <div className="flex flex-wrap items-center gap-4">
            <div className="grid size-16 shrink-0 place-items-center rounded-full bg-charcoal text-xl font-bold text-white dark:bg-emerald-dark">
              {getInitials(displayUser.name)}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="truncate font-display text-xl font-bold">{displayUser.name}</h2>
              <p className="truncate text-sm text-charcoal/60 dark:text-white/60">{displayUser.email}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <span className="rounded-full bg-emerald/10 px-3 py-1 text-xs font-bold text-emerald-dark dark:bg-emerald/20 dark:text-emerald-300">
                  {formatRole(displayUser.role)}
                </span>
                <span className={badgeClass}>{status === 'suspended' ? 'Suspended' : 'Active'}</span>
                {memberSince && <span className={badgeClass}>Member since {memberSince}</span>}
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl border border-charcoal/15 px-4 py-2 text-sm font-bold text-charcoal transition hover:border-rose-400 hover:text-rose-600 dark:border-white/15 dark:text-white dark:hover:border-rose-400 dark:hover:text-rose-300"
            >
              Log out
            </button>
          </div>
          {loadingProfile && (
            <p className="mt-4 text-xs text-charcoal/50 dark:text-white/50">Loading profile...</p>
          )}
          {profileError && (
            <p role="alert" className="mt-4 text-sm font-semibold text-rose-600 dark:text-rose-300">
              {profileError}
            </p>
          )}
        </section>

        {/* Edit profile */}
        <section className={cardClass}>
          <h2 className="font-display text-lg font-bold">Profile</h2>
          <p className="mt-1 text-xs text-charcoal/55 dark:text-white/50">
            Your email is used to log in and cannot be changed here.
          </p>
          <form onSubmit={handleSaveName} className="mt-4 space-y-4">
            <label className={labelClass} htmlFor="account-name">
              Display name
              <input
                id="account-name"
                type="text"
                required
                autoComplete="name"
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(event) => setName(event.target.value)}
                className={inputClass}
              />
            </label>
            <label className={labelClass} htmlFor="account-email">
              Email
              <input
                id="account-email"
                type="email"
                disabled
                value={displayUser.email || ''}
                className={`${inputClass} opacity-60`}
              />
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" disabled={nameBusy} className={primaryButtonClass}>
                {nameBusy ? 'Saving...' : 'Save name'}
              </button>
              {nameMessage && (
                <p role={nameMessage.type === 'error' ? 'alert' : 'status'} className={getMessageClass(nameMessage.type)}>
                  {nameMessage.message}
                </p>
              )}
            </div>
          </form>
        </section>

        {/* Change password */}
        <section className={cardClass}>
          <h2 className="font-display text-lg font-bold">Change password</h2>
          <p className="mt-1 text-xs text-charcoal/55 dark:text-white/50">
            Use at least 8 characters. You will stay logged in after changing it.
          </p>
          <form onSubmit={handleChangePassword} className="mt-4 space-y-4">
            <label className={labelClass} htmlFor="account-current-password">
              Current password
              <input
                id="account-current-password"
                type="password"
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                className={inputClass}
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className={labelClass} htmlFor="account-new-password">
                New password
                <input
                  id="account-new-password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  className={inputClass}
                />
              </label>
              <label className={labelClass} htmlFor="account-confirm-password">
                Confirm new password
                <input
                  id="account-confirm-password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  className={inputClass}
                />
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" disabled={passwordBusy} className={primaryButtonClass}>
                {passwordBusy ? 'Updating...' : 'Change password'}
              </button>
              {passwordMessage && (
                <p
                  role={passwordMessage.type === 'error' ? 'alert' : 'status'}
                  className={getMessageClass(passwordMessage.type)}
                >
                  {passwordMessage.message}
                </p>
              )}
            </div>
          </form>
        </section>

        {/* Quick links */}
        <section className={cardClass}>
          <h2 className="font-display text-lg font-bold">Shortcuts</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link to="/" className={secondaryLinkClass}>
              Explore destinations
            </Link>
            <Link to="/favorites" className={secondaryLinkClass}>
              Saved places
            </Link>
            <Link to="/contributions" className={secondaryLinkClass}>
              Suggest a place
            </Link>
            {displayUser.role === 'admin' && (
              <Link to="/admin" className={secondaryLinkClass}>
                Admin panel
              </Link>
            )}
          </div>
        </section>
      </div>
    </main>
  )
}
