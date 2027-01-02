import { useTheme } from '../../hooks/useTheme'
import ContributionIcon from '../contributions/ContributionIcons'

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()

  let label = 'Switch to dark mode'
  let icon = 'moon'
  if (theme === 'dark') {
    label = 'Switch to light mode'
    icon = 'sun'
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className="grid size-10 shrink-0 place-items-center rounded-full border border-charcoal/15 text-charcoal transition hover:border-emerald hover:text-emerald dark:border-white/15 dark:text-white dark:hover:border-emerald-300 dark:hover:text-emerald-300"
    >
      <ContributionIcon name={icon} className="size-5" />
    </button>
  )
}
