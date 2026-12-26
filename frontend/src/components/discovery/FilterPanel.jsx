import Icon from './Icon'

const label = 'block text-xs font-bold uppercase tracking-wider text-white/60'
const select =
  'mt-2 w-full rounded-xl border border-white/15 bg-charcoal/75 px-3 py-3 text-sm font-medium normal-case tracking-normal text-white outline-none'

// Glass filter card shown in the hero (matches the Figma "Find your kind of place" panel)
export default function FilterPanel({ filters, options, update, reset }) {
  const townNames = [
    ...new Set(options.towns.filter((t) => !filters.district || t.district === filters.district).map((t) => t.town)),
  ]

  const toggleActivity = (a) => {
    const has = filters.activities.includes(a)
    update({ activities: has ? filters.activities.filter((x) => x !== a) : [...filters.activities, a] })
  }

  return (
    <div className="rounded-3xl border border-white/15 bg-white/10 p-6 shadow-2xl backdrop-blur-xl sm:p-7">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold">
          <Icon name="filter" className="size-5 text-emerald-300" />
          Find your kind of place
        </h2>
        <button type="button" onClick={reset} className="text-xs font-bold text-sand underline-offset-4 hover:underline">
          Reset all
        </button>
      </div>

      <label className={label}>
        Search keywords
        <span className="relative mt-2 block">
          <Icon name="search" className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-white/45" />
          <input
            type="search"
            className="w-full rounded-xl border border-white/15 bg-charcoal/55 py-3 pl-10 pr-4 text-sm normal-case tracking-normal text-white outline-none placeholder:text-white/35 focus:border-emerald-300 focus:ring-4 focus:ring-emerald/20"
            value={filters.q}
            onChange={(e) => update({ q: e.target.value })}
            placeholder="Fort, waterfall, secret beach..."
          />
        </span>
      </label>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <label className={label}>
          District
          <select className={select} value={filters.district} onChange={(e) => update({ district: e.target.value })}>
            <option value="">All districts</option>
            {options.districts.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </label>
        <label className={label}>
          Town
          <select className={select} value={filters.town} onChange={(e) => update({ town: e.target.value })}>
            <option value="">All towns</option>
            {townNames.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
      </div>

      <label className={`${label} mt-4`}>
        Category
        <select className={select} value={filters.category} onChange={(e) => update({ category: e.target.value })}>
          <option value="">All categories</option>
          {options.categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>

      <fieldset className="mt-4">
        <legend className={label}>Activities</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {options.activities.map((a) => {
            const on = filters.activities.includes(a)
            return (
              <button
                key={a}
                type="button"
                aria-pressed={on}
                onClick={() => toggleActivity(a)}
                className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${on ? 'border-emerald-300 bg-emerald text-white' : 'border-white/20 bg-white/10 text-white/75 hover:border-emerald-300'}`}
              >
                {a}
              </button>
            )
          })}
          {options.activities.length === 0 && <p className="text-xs text-white/40">Activities will appear here</p>}
        </div>
      </fieldset>
    </div>
  )
}
