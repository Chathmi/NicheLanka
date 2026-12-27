export default function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null

  const pages = []
  for (let p = 1; p <= totalPages; p++) {
    if (p === 1 || p === totalPages || Math.abs(p - page) <= 1) pages.push(p)
    else if (pages[pages.length - 1] !== '…') pages.push('…')
  }
  const btn =
    'min-w-10 rounded-xl border px-3.5 py-2 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-40'
  const idle =
    'border-charcoal/15 bg-white text-charcoal hover:border-emerald hover:text-emerald dark:border-white/15 dark:bg-slate-900 dark:text-white'

  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-2">
      <button className={`${btn} ${idle}`} disabled={page === 1} onClick={() => onChange(page - 1)}>
        Previous
      </button>
      {pages.map((p, i) =>
        p === '…' ? (
          <span key={`gap${i}`} className="px-1 text-charcoal/40 dark:text-white/40">…</span>
        ) : (
          <button
            key={p}
            aria-current={p === page ? 'page' : undefined}
            onClick={() => onChange(p)}
            className={`${btn} ${p === page ? 'border-emerald bg-emerald text-white shadow-lg shadow-emerald/20' : idle}`}
          >
            {p}
          </button>
        ),
      )}
      <button className={`${btn} ${idle}`} disabled={page === totalPages} onClick={() => onChange(page + 1)}>
        Next
      </button>
    </nav>
  )
}
