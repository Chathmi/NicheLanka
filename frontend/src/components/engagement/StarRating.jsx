import Icon from '../discovery/Icon'

// Read-only stars, supports fractional values (e.g. 4.3 fills 86%)
export function StarRating({ value = 0, className = 'size-4' }) {
  const pct = Math.max(0, Math.min(5, value)) * 20
  const row = (cls) => (
    <span className={`flex ${cls}`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Icon key={n} name="star" className={className} filled />
      ))}
    </span>
  )
  return (
    <span className="relative inline-flex" role="img" aria-label={`${value} out of 5 stars`}>
      <span className="text-charcoal/15 dark:text-white/15">{row('')}</span>
      <span className="absolute inset-y-0 left-0 overflow-hidden text-gold" style={{ width: `${pct}%` }}>
        {row('w-max')}
      </span>
    </span>
  )
}

// Clickable 1-5 star input
export function StarInput({ value, onChange }) {
  return (
    <div role="radiogroup" aria-label="Your rating" className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} ${n === 1 ? 'star' : 'stars'}`}
          onClick={() => onChange(n)}
          className={`rounded-lg p-1 transition hover:scale-110 ${n <= value ? 'text-gold' : 'text-charcoal/20 hover:text-gold/60 dark:text-white/20'}`}
        >
          <Icon name="star" className="size-8" filled />
        </button>
      ))}
    </div>
  )
}
