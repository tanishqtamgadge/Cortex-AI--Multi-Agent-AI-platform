import { ArrowUpRight } from 'lucide-react'
import { Button } from '@astryxdesign/core/Button'
import { GoogleGlyph } from './GoogleGlyph'

export type CtaStatus = 'idle' | 'signing-in'

interface GoogleCtaProps {
  onAction: () => void
  status: CtaStatus
  existingSession: boolean
  variant?: 'hero' | 'compact' | 'band'
  className?: string
}

export function GoogleCta({
  onAction,
  status,
  existingSession,
  variant = 'hero',
  className = '',
}: GoogleCtaProps) {
  const label = existingSession ? 'Open workspace' : 'Continue with Google'
  const shortLabel = existingSession ? 'Open' : 'Sign in'

  return (
    <Button
      variant="primary"
      size="lg"
      className={`btn-cta btn-cta--${variant} ${className}`.trim()}
      label={label}
      isLoading={status === 'signing-in'}
      onClick={onAction}
      icon={
        <span className="btn-cta__glyph" aria-hidden="true">
          {existingSession ? <ArrowUpRight size={17} strokeWidth={2.2} /> : <GoogleGlyph />}
        </span>
      }
    >
      <span className="btn-cta__text">
        <span className="btn-cta__long">{label}</span>
        <span className="btn-cta__short">{shortLabel}</span>
      </span>
    </Button>
  )
}
