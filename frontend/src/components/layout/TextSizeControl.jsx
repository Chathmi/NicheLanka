import { useTextScale } from '../../hooks/useTextScale'

const buttonClass =
  'grid size-10 shrink-0 place-items-center rounded-full border border-charcoal/15 text-xs font-bold text-charcoal transition hover:border-emerald hover:text-emerald disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/15 dark:text-white dark:hover:border-emerald-300 dark:hover:text-emerald-300'

export default function TextSizeControl() {
  const textScale = useTextScale()

  return (
    <div className="flex items-center gap-1" role="group" aria-label="Text size">
      <button
        type="button"
        aria-label={'Decrease text size. Current size ' + textScale.label + '.'}
        title="Decrease text size"
        disabled={textScale.decreaseDisabled}
        onClick={textScale.decrease}
        className={buttonClass}
      >
        A−
      </button>
      <button
        type="button"
        aria-label={'Increase text size. Current size ' + textScale.label + '.'}
        title="Increase text size"
        disabled={textScale.increaseDisabled}
        onClick={textScale.increase}
        className={buttonClass}
      >
        A+
      </button>
    </div>
  )
}
