import { useEffect, useState } from 'react'
import { BrandMark } from './BrandMark'
import { GoogleCta, type CtaStatus } from './GoogleCta'

interface SiteHeaderProps {
  onSignIn: () => void
  status: CtaStatus
  existingSession: boolean
}

const navItems = [
  { label: 'Agents', href: '#agents' },
  { label: 'How it works', href: '#how' },
  { label: 'Privacy', href: '#privacy' },
]

export function SiteHeader({ onSignIn, status, existingSession }: SiteHeaderProps) {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => setScrolled(window.scrollY > 12))
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', update)
    }
  }, [])

  return (
    <header className={`site-header${scrolled ? ' is-scrolled' : ''}`}>
      <div className="shell site-header__inner">
        <a className="brand" href="#top" aria-label="CortexAI home">
          <BrandMark />
          <span className="brand__word">CortexAI</span>
        </a>

        <nav className="site-nav" aria-label="Primary">
          {navItems.map((item) => (
            <a key={item.href} className="site-nav__link" href={item.href}>
              {item.label}
            </a>
          ))}
        </nav>

        <div className="site-header__action">
          <GoogleCta
            onAction={onSignIn}
            status={status}
            existingSession={existingSession}
            variant="compact"
          />
        </div>
      </div>
    </header>
  )
}
