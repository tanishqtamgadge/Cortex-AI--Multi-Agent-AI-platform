import { GoogleCta, type CtaStatus } from './GoogleCta'

interface CtaBandProps {
  onSignIn: () => void
  status: CtaStatus
  existingSession: boolean
}

export function CtaBand({ onSignIn, status, existingSession }: CtaBandProps) {
  return (
    <section className="cta-wrap" aria-labelledby="cta-title">
      <div className="shell">
        <div className="cta-band">
          <svg className="cta-band__figure" viewBox="0 0 420 340" fill="none" aria-hidden="true">
            <path d="M210 34 402 126 210 218 18 126 210 34Z" />
            <path d="M210 82 306 128 210 174 114 128 210 82Z" />
            <path d="M210 34v48M402 126v48M210 218v48M18 126v48" />
            <path d="M210 128 286 90M210 128 134 90M210 128v58" />
            <path d="M210 128 358 198M210 128 62 198" />
            <circle cx="358" cy="198" r="5" />
            <circle cx="62" cy="198" r="5" />
            <circle cx="210" cy="128" r="7" />
          </svg>

          <div className="cta-band__copy">
            <h2 className="cta-band__title" id="cta-title">
              Your next task deserves the right mind.
            </h2>
            <p className="cta-band__lede">
              Sign in with Google and your workspace opens next.
            </p>
          </div>

          <div className="cta-band__action">
            <GoogleCta
              onAction={onSignIn}
              status={status}
              existingSession={existingSession}
              variant="band"
            />
            <span className="cta-band__note">One click. No password to remember.</span>
          </div>
        </div>
      </div>
    </section>
  )
}
