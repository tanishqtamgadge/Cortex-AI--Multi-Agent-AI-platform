import { Monitor, Moon, Sun } from 'lucide-react'
import { useTheme } from '../utils/useTheme'

const OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
]

function ThemeToggle({ compact = false, className = "" }) {
  const { mode, setMode } = useTheme()

  return (
    <div
      role='group'
      aria-label='Appearance'
      className={`inline-flex items-center gap-0.5 p-1 rounded-xl bg-input border border-line ${className}`}
    >
      {OPTIONS.map((option) => {
        const Icon = option.icon
        const active = mode === option.value
        return (
          <button
            key={option.value}
            type='button'
            onClick={() => setMode(option.value)}
            aria-pressed={active}
            aria-label={`${option.label} theme`}
            title={`${option.label} theme`}
            className={`flex items-center justify-center gap-1.5 rounded-lg text-[11.5px] font-medium border-none transition-all duration-150 cursor-pointer ${
              compact ? "w-7 h-7 px-0" : "px-2.5 py-1.5"
            } ${
              active
                ? "bg-surface text-brand-ink shadow-[var(--shadow-card)]"
                : "bg-transparent text-ink-muted hover:text-ink"
            }`}
          >
            <Icon size={compact ? 13 : 14} />
            {!compact && <span>{option.label}</span>}
          </button>
        )
      })}
    </div>
  )
}

export default ThemeToggle
