import { useContext } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthContext } from '../../context/authContext'
import ContributionIcon from '../contributions/ContributionIcons'

const NAV_ITEMS = [
  { to: '/', label: 'Discover', icon: 'map' },
  { to: '/favorites', label: 'Saved', icon: 'heart' },
  { to: '/contributions', label: 'Suggest a place', icon: 'plus' },
  { to: '/services', label: 'Local services', icon: 'compass' },
  { to: '/contact', label: 'Inquiries', icon: 'send' },
  { to: '/admin', label: 'Admin', icon: 'shield', adminOnly: true },
]

const authButtonClass =
  'inline-flex items-center gap-1.5 rounded-xl border border-charcoal/15 px-3.5 py-2 text-xs font-bold text-charcoal transition'

function getSignOutClass() {
  return authButtonClass + ' hover:border-rose-400 hover:text-rose-600 dark:border-white/15 dark:text-white dark:hover:border-rose-400 dark:hover:text-rose-300'
}

function getSignInClass() {
  return authButtonClass + ' hover:border-emerald hover:text-emerald dark:border-white/15 dark:text-white dark:hover:border-emerald-300 dark:hover:text-emerald-300'
}

function getNavLinkClass(active) {
  let base = 'inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-bold transition'
  if (active) {
    return base + ' bg-emerald/10 text-emerald-dark dark:bg-emerald/20 dark:text-emerald-300'
  }
  return base + ' text-charcoal/65 hover:bg-charcoal/5 hover:text-charcoal dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-white'
}

function isActivePath(pathname, to) {
  if (to === '/') {
    if (pathname === '/') {
      return true
    }
    if (pathname === '/attractions') {
      return true
    }
    if (pathname.startsWith('/attractions/')) {
      return true
    }
    return false
  }
  if (pathname === to) {
    return true
  }
  return pathname.startsWith(to + '/')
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

export default function Navbar() {
  const { user, logout } = useContext(AuthContext)
  const location = useLocation()
  const navigate = useNavigate()

  function handleSignOut() {
    let confirmed = window.confirm('Log out of your account?')
    if (!confirmed) {
      return
    }
    logout()
    navigate('/')
  }

  let visibleItems = []
  for (let i = 0; i < NAV_ITEMS.length; i++) {
    let item = NAV_ITEMS[i]
    if (item.adminOnly && (!user || user.role !== 'admin')) {
      continue
    }
    visibleItems.push(item)
  }

  let accountLabel = 'Sign in'
  if (user) {
    accountLabel = 'Account'
  }

  return (
    <header className="sticky top-0 z-40 border-b border-charcoal/10 bg-white/95 text-charcoal backdrop-blur dark:border-white/10 dark:bg-slate-950/95 dark:text-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-5 gap-y-3 px-5 py-3 lg:px-8">
        <div className="flex items-center gap-3">
          {user ? (
            <button type="button" onClick={handleSignOut} className={getSignOutClass()}>
              <ContributionIcon name="logout" className="size-4" />
              Sign out
            </button>
          ) : (
            <Link to="/login" className={getSignInClass()}>
              <ContributionIcon name="logout" className="size-4 rotate-180" />
              Sign in
            </Link>
          )}
          <Link to="/" className="flex items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-2xl bg-emerald text-white shadow-sm sm:size-10">
              <ContributionIcon name="compass" className="size-5 sm:size-6" />
            </span>
            <span className="leading-tight">
              <span className="block font-display text-base font-bold sm:text-lg">NicheLanka</span>
              <span className="hidden text-[10px] font-bold uppercase tracking-[0.16em] text-charcoal/45 dark:text-white/45 sm:block">
                Off the beaten path
              </span>
            </span>
          </Link>
        </div>

        <nav
          aria-label="Main navigation"
          className="order-3 -mx-1 flex w-full items-center gap-1 overflow-x-auto px-1 pb-1 lg:order-none lg:mx-0 lg:ml-auto lg:w-auto lg:overflow-visible lg:px-0 lg:pb-0"
        >
          {visibleItems.map((item) => {
            let active = isActivePath(location.pathname, item.to)
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={getNavLinkClass(active)}
              >
                <ContributionIcon name={item.icon} className="size-4" />
                {item.label}
              </Link>
            )
          })}
        </nav>

        <Link
          to={user ? '/account' : '/login'}
          aria-label={accountLabel}
          title={accountLabel}
          className="ml-auto grid size-10 shrink-0 place-items-center rounded-full bg-charcoal text-sm font-bold text-white transition hover:bg-emerald-dark dark:bg-emerald-dark dark:hover:bg-emerald lg:ml-0"
        >
          {user ? getInitials(user.name) : <ContributionIcon name="user" className="size-5" />}
        </Link>
      </div>
    </header>
  )
}
