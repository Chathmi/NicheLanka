import { useContext, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AuthContext } from '../context/authContext'
import TextSizeControl from '../components/layout/TextSizeControl'
import ThemeToggle from '../components/layout/ThemeToggle'

const field =
  'mt-1 w-full rounded-xl border border-charcoal/20 bg-white px-4 py-3 text-charcoal dark:border-white/15 dark:bg-slate-800 dark:text-white'

export default function LoginPage() {
  const { user, login, register } = useContext(AuthContext)
  const navigate = useNavigate()
  const from = useLocation().state?.from?.pathname || '/'
  const [isNew, setIsNew] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      if (isNew) await register(form)
      else await login(form.email, form.password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  const input = (key, label, props) => (
    <label className="block text-sm font-bold">
      {label}
      <input className={field} required value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} {...props} />
    </label>
  )

  if (user) {
    return <Navigate to="/account" replace />
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-16 text-charcoal dark:bg-slate-950 dark:text-white">
      <div className="fixed right-4 top-4 flex items-center gap-2">
        <TextSizeControl />
        <ThemeToggle />
      </div>
      <main className="mx-auto max-w-md">
        <h1 className="font-display text-3xl font-bold">{isNew ? 'Create your account' : 'Log in'}</h1>
        <form onSubmit={submit} className="mt-6 space-y-4">
          {isNew && input('name', 'Name', { autoComplete: 'name' })}
          {input('email', 'Email', { type: 'email', autoComplete: 'email' })}
          {input('password', 'Password', { type: 'password', minLength: isNew ? 8 : undefined, autoComplete: isNew ? 'new-password' : 'current-password' })}
          {error && <p role="alert" className="font-semibold text-rose-600 dark:text-rose-300">{error}</p>}
          <button type="submit" disabled={busy} className="w-full rounded-xl bg-emerald px-6 py-3 font-bold text-white disabled:opacity-60">
            {busy ? 'Please wait…' : isNew ? 'Register' : 'Log in'}
          </button>
        </form>
        <button type="button" onClick={() => { setIsNew(!isNew); setError('') }} className="mt-4 text-sm font-bold underline">
          {isNew ? 'I already have an account' : 'Create an account'}
        </button>
      </main>
    </div>
  )
}
