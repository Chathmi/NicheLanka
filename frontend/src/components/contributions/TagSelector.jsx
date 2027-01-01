import { useState } from 'react'
import ContributionIcon from './ContributionIcons'

export default function TagSelector({
  id,
  label,
  helperText,
  suggestions = [],
  selected = [],
  onChange,
  placeholder = 'Add a custom tag...',
  maxItems = 15,
}) {
  const [customValue, setCustomValue] = useState('')

  const toggleTag = (tag) => {
    const exists = selected.some((item) => item.toLowerCase() === tag.toLowerCase())
    if (exists) {
      onChange(selected.filter((item) => item.toLowerCase() !== tag.toLowerCase()))
      return
    }
    if (selected.length >= maxItems) return
    onChange([...selected, tag])
  }

  const addCustomTag = () => {
    const cleaned = customValue.trim()
    if (!cleaned || selected.length >= maxItems) return
    const exists = selected.some((item) => item.toLowerCase() === cleaned.toLowerCase())
    if (!exists) {
      onChange([...selected, cleaned])
    }
    setCustomValue('')
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      addCustomTag()
    }
  }

  const allTags = [...new Set([...suggestions, ...selected])]

  return (
    <fieldset className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <legend className="text-sm font-semibold text-charcoal dark:text-white">{label}</legend>
        <span className="text-xs font-medium text-charcoal/50 dark:text-white/50">
          {selected.length}/{maxItems} selected
        </span>
      </div>
      {helperText && <p className="text-xs text-charcoal/55 dark:text-white/50">{helperText}</p>}

      <div className="flex flex-wrap gap-2">
        {allTags.map((tag) => {
          const active = selected.some((item) => item.toLowerCase() === tag.toLowerCase())
          return (
            <button
              key={tag}
              type="button"
              aria-pressed={active}
              onClick={() => toggleTag(tag)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'border-emerald bg-emerald text-white shadow-sm'
                  : 'border-charcoal/15 bg-white text-charcoal/75 hover:border-emerald hover:text-emerald dark:border-white/15 dark:bg-slate-900 dark:text-white/75'
              }`}
            >
              {active && <ContributionIcon name="check" className="size-3.5" />}
              {tag}
            </button>
          )
        })}
      </div>

      <div className="flex gap-2">
        <input
          id={id}
          type="text"
          value={customValue}
          onChange={(e) => setCustomValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          maxLength={60}
          className="flex-1 rounded-xl border border-charcoal/15 bg-white px-3.5 py-2.5 text-sm text-charcoal outline-none placeholder:text-charcoal/35 focus:border-emerald focus:ring-4 focus:ring-emerald/15 dark:border-white/15 dark:bg-slate-900 dark:text-white dark:placeholder:text-white/35"
        />
        <button
          type="button"
          onClick={addCustomTag}
          disabled={!customValue.trim() || selected.length >= maxItems}
          className="inline-flex items-center gap-1.5 rounded-xl border border-charcoal/15 bg-white px-4 py-2.5 text-sm font-semibold text-charcoal transition hover:border-emerald hover:text-emerald disabled:cursor-not-allowed disabled:opacity-45 dark:border-white/15 dark:bg-slate-900 dark:text-white"
        >
          <ContributionIcon name="plus" className="size-4" />
          Add
        </button>
      </div>
    </fieldset>
  )
}
