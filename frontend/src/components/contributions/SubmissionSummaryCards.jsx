import ContributionIcon from './ContributionIcons'

const CARDS = [
  {
    key: 'all',
    label: 'All submissions',
    icon: 'list',
    subtitle: (s) => (s.draft > 0 ? `${s.draft} saved ${s.draft === 1 ? 'draft' : 'drafts'}` : 'Total tracked'),
    activeRing: 'border-charcoal bg-charcoal/5 ring-2 ring-charcoal/20 dark:border-white dark:bg-white/10',
    iconClass: 'bg-charcoal/10 text-charcoal dark:bg-white/10 dark:text-white',
    countClass: 'text-charcoal dark:text-white',
  },
  {
    key: 'pending',
    label: 'Pending',
    icon: 'clock',
    subtitle: (s) =>
      s.under_review > 0 ? `${s.submitted} waiting · ${s.under_review} in review` : 'Awaiting moderation',
    activeRing: 'border-amber-400 bg-amber-50/80 ring-2 ring-amber-400/25 dark:border-amber-400 dark:bg-amber-500/15',
    iconClass: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
    countClass: 'text-amber-700 dark:text-amber-300',
  },
  {
    key: 'approved',
    label: 'Approved',
    icon: 'check',
    subtitle: (s) => (s.approvalRate !== null ? `${s.approvalRate}% approval rate` : 'Published spots'),
    activeRing: 'border-emerald bg-emerald/10 ring-2 ring-emerald/25 dark:bg-emerald/15',
    iconClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald/20 dark:text-emerald-300',
    countClass: 'text-emerald dark:text-emerald-300',
  },
  {
    key: 'rejected',
    label: 'Rejected',
    icon: 'alert',
    subtitle: () => 'Review feedback & resubmit',
    activeRing: 'border-rose-400 bg-rose-50/80 ring-2 ring-rose-400/25 dark:border-rose-400 dark:bg-rose-500/15',
    iconClass: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
    countClass: 'text-rose-700 dark:text-rose-300',
  },
]

export default function SubmissionSummaryCards({ summary, activeStatus = 'all', onSelectStatus }) {
  const safe = {
    total: summary?.total || 0,
    draft: summary?.draft || 0,
    submitted: summary?.submitted || 0,
    under_review: summary?.under_review || 0,
    pending: summary?.pending ?? ((summary?.submitted || 0) + (summary?.under_review || 0)),
    approved: summary?.approved || 0,
    rejected: summary?.rejected || 0,
    approvalRate: summary?.approvalRate ?? null,
  }

  const valueFor = (key) => {
    if (key === 'all') return safe.total
    return safe[key] || 0
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" role="group" aria-label="Submission status summary">
      {CARDS.map((card) => {
        const active = activeStatus === card.key
        return (
          <button
            key={card.key}
            type="button"
            aria-pressed={active}
            onClick={() => onSelectStatus?.(card.key)}
            className={`flex items-start justify-between rounded-2xl border p-4 text-left transition ${
              active
                ? card.activeRing
                : 'border-charcoal/10 bg-white hover:border-emerald/40 dark:border-white/10 dark:bg-slate-900'
            }`}
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-charcoal/55 dark:text-white/55">
                {card.label}
              </p>
              <p className={`mt-1.5 font-display text-3xl font-extrabold leading-none ${card.countClass}`}>
                {valueFor(card.key)}
              </p>
              <p className="mt-2 text-xs text-charcoal/55 dark:text-white/50">{card.subtitle(safe)}</p>
            </div>
            <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${card.iconClass}`}>
              <ContributionIcon name={card.icon} className="size-4" />
            </span>
          </button>
        )
      })}
    </div>
  )
}
