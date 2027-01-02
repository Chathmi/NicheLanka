import { useEffect } from 'react'
import Icon from '../discovery/Icon'

export default function Toast({ message, onDone }) {
  useEffect(() => {
    if (!message) return
    const t = setTimeout(onDone, 2800)
    return () => clearTimeout(t)
  }, [message, onDone])

  if (!message) return null
  return (
    <div
      role="status"
      className="fixed bottom-5 right-5 z-[60] flex max-w-sm items-center gap-3 rounded-2xl border border-emerald-700 bg-emerald-950 px-5 py-4 text-sm font-bold text-white shadow-2xl"
    >
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-emerald">
        <Icon name="check" className="size-4" />
      </span>
      {message}
    </div>
  )
}
