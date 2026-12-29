import ContributionIcon from './ContributionIcons'
import { getSubmissionTimeline } from './submissionTracking'

const NODE_STYLES = {
  completed: 'border-emerald bg-emerald text-white',
  current: 'border-amber-500 bg-amber-50 text-amber-700 ring-4 ring-amber-500/15 dark:bg-amber-500/20 dark:text-amber-300',
  rejected: 'border-rose-500 bg-rose-500 text-white',
  upcoming: 'border-charcoal/20 bg-white text-charcoal/35 dark:border-white/20 dark:bg-slate-900 dark:text-white/30',
}

const LINE_STYLES = {
  completed: 'bg-emerald',
  rejected: 'bg-rose-400',
  upcoming: 'bg-charcoal/15 dark:bg-white/15',
}

const LABEL_STYLES = {
  completed: 'text-forest dark:text-emerald-300',
  current: 'text-amber-800 dark:text-amber-300',
  rejected: 'text-rose-700 dark:text-rose-300',
  upcoming: 'text-charcoal/45 dark:text-white/40',
}

export default function SubmissionTimeline({ status, compact = false }) {
  const steps = getSubmissionTimeline(status)

  return (
    <ol
      aria-label="Submission review progress"
      className={`flex items-center ${compact ? 'gap-1' : 'gap-2'} w-full`}
    >
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1
        const nextState = !isLast ? steps[index + 1].state : 'upcoming'
        const lineKey =
          nextState === 'rejected'
            ? 'rejected'
            : step.state === 'completed' && nextState !== 'upcoming'
              ? 'completed'
              : 'upcoming'

        return (
          <li key={step.key} className={`flex items-center ${isLast ? 'shrink-0' : 'min-w-0 flex-1'}`}>
            <div className="flex flex-col items-center">
              <span
                className={`grid place-items-center rounded-full border-2 font-bold ${
                  compact ? 'size-5 text-[10px]' : 'size-7 text-xs'
                } ${NODE_STYLES[step.state] || NODE_STYLES.upcoming}`}
              >
                {step.state === 'completed' ? (
                  <ContributionIcon name="check" className={compact ? 'size-3' : 'size-3.5'} />
                ) : step.state === 'rejected' ? (
                  <ContributionIcon name="alert" className={compact ? 'size-3' : 'size-3.5'} />
                ) : (
                  index + 1
                )}
              </span>
              <span
                className={`mt-1 whitespace-nowrap font-bold ${
                  compact ? 'text-[10px]' : 'text-[11px]'
                } ${LABEL_STYLES[step.state] || LABEL_STYLES.upcoming}`}
              >
                {step.label}
              </span>
            </div>

            {!isLast && (
              <span
                aria-hidden="true"
                className={`mx-1.5 -mt-4 h-0.5 flex-1 rounded-full ${LINE_STYLES[lineKey]}`}
              />
            )}
          </li>
        )
      })}
    </ol>
  )
}
