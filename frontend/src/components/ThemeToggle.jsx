import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../utils/useTheme'

function ThemeToggle({ className = "" }) {
  const { theme, toggle } = useTheme()
  const isDark = theme === "dark"
  const Icon = isDark ? Moon : Sun
  const label = isDark ? "Switch to light theme" : "Switch to dark theme"

  return (
    <button
      type='button'
      onClick={toggle}
      aria-label={label}
      title={label}
      className={`flex items-center justify-center w-9 h-9 rounded-xl border border-line bg-surface text-ink-soft hover:text-ink hover:bg-hover shadow-[var(--shadow-card)] cursor-pointer transition-colors duration-150 ${className}`}
    >
      <Icon size={16} />
    </button>
  )
}

export default ThemeToggle
