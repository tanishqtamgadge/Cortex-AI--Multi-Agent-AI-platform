import { BrandMark } from './BrandMark'

const footerLinks = [
  { label: 'Agents', href: '#agents' },
  { label: 'How it works', href: '#how' },
  { label: 'Privacy', href: '#privacy' },
  { label: 'GitHub', href: 'https://github.com/tanishqtamgadge/Cortex-AI--Multi-Agent-AI-platform' },
]

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="shell site-footer__inner">
        <div className="site-footer__brand">
          <a className="brand" href="#top" aria-label="CortexAI home">
            <BrandMark size={28} />
            <span className="brand__word">CortexAI</span>
          </a>
          <p>One desk for every kind of thinking.</p>
        </div>

        <nav className="site-footer__nav" aria-label="Footer">
          {footerLinks.map((link) => (
            <a
              key={link.label}
              className="site-footer__link"
              href={link.href}
              {...(link.href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>
      <div className="shell site-footer__base">
        <span>&copy; 2026 CortexAI</span>
        <span>Made for focused work.</span>
      </div>
    </footer>
  )
}
