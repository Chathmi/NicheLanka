import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { sendInquiry } from '../services/authApi'

const EMPTY = { name: '', email: '', phone: '', subject: '', message: '' }
const FIELDS = [
  ['name', 'Name', 'text', 100, true],
  ['email', 'Email', 'email', 150, true],
  ['phone', 'Phone (optional)', 'tel', 30, false],
  ['subject', 'Subject', 'text', 150, true],
]
const INPUT = 'mt-1 w-full rounded-xl border border-charcoal/15 bg-white px-4 py-2.5 text-sm dark:border-white/15 dark:bg-slate-900'

export default function ContactPage() {
  const [params] = useSearchParams()
  const [form, setForm] = useState(EMPTY)
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setStatus('sending')
    setError('')
    try {
      await sendInquiry({ ...form, attraction: params.get('attraction') || undefined })
      setForm(EMPTY)
      setStatus('sent')
    } catch (err) {
      setError(err.message)
      setStatus('idle')
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-charcoal dark:bg-slate-950 dark:text-white">
      <main className="mx-auto max-w-xl space-y-6 px-5 py-10">
        <Link to="/attractions" className="text-sm font-bold underline">Back to destinations</Link>
        <h1 className="font-display text-3xl font-bold">Send an inquiry</h1>
        {status === 'sent' && <p role="status">Thank you. Your inquiry has been sent.</p>}
        {error && <p role="alert">{error}</p>}
        <form onSubmit={submit} className="space-y-4">
          {FIELDS.map(([name, label, type, max, required]) => (
            <label key={name} className="block text-sm font-bold">
              {label}
              <input name={name} type={type} maxLength={max} required={required} value={form[name]} onChange={set} className={INPUT} />
            </label>
          ))}
          <label className="block text-sm font-bold">
            Message
            <textarea name="message" rows={5} maxLength={2000} required value={form.message} onChange={set} className={INPUT} />
          </label>
          <button disabled={status === 'sending'} className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white dark:bg-white dark:text-slate-900">
            {status === 'sending' ? 'Sending…' : 'Send inquiry'}
          </button>
        </form>
      </main>
    </div>
  )
}
