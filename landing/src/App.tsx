import { Theme } from '@astryxdesign/core/theme'
import { neutralTheme } from '@astryxdesign/theme-neutral/built'
import { useCallback, useEffect, useState } from 'react'
import { AgentIndex } from './components/AgentIndex'
import { CtaBand } from './components/CtaBand'
import { Hero } from './components/Hero'
import { ScrollStory } from './components/ScrollStory'
import { SiteFooter } from './components/SiteFooter'
import { SiteHeader } from './components/SiteHeader'
import { TrustSection } from './components/TrustSection'
import type { CtaStatus } from './components/GoogleCta'
import {
  getAuthErrorCode,
  hasWorkspaceSession,
  openWorkspaceSession,
  preloadFirebaseAuth,
  requestGoogleIdToken,
} from './lib/auth'

type SessionState = 'checking' | 'none' | 'active'

function readableAuthError(error: unknown, code: string): string {
  switch (code) {
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google popup. Allow popups for this page, then try again.'
    case 'auth/network-request-failed':
      return 'Google sign-in could not reach the network. Check your connection and try again.'
    case 'auth/operation-not-allowed':
      return 'Google sign-in is not enabled for this Firebase project yet.'
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized for Google sign-in yet.'
    case 'auth/account-exists-with-different-credential':
      return 'That email already uses a different sign-in method. Try the one you signed up with.'
    default:
      break
  }

  if (error instanceof Error && error.message && !error.message.startsWith('Firebase:')) {
    return error.message
  }

  return 'Sign-in did not finish. Please try again in a moment.'
}

const silentCancelCodes = new Set([
  'auth/popup-closed-by-user',
  'auth/cancelled-popup-request',
  'auth/user-cancelled',
])

export default function App() {
  const [status, setStatus] = useState<CtaStatus>('idle')
  const [sessionState, setSessionState] = useState<SessionState>('checking')
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    const fallback = window.setTimeout(() => {
      if (alive) setSessionState((current) => (current === 'checking' ? 'none' : current))
    }, 3500)

    hasWorkspaceSession().then((active) => {
      if (!alive) return
      window.clearTimeout(fallback)
      setSessionState(active ? 'active' : 'none')
    })

    return () => {
      alive = false
      window.clearTimeout(fallback)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => preloadFirebaseAuth(), 900)
    return () => window.clearTimeout(timer)
  }, [])

  const existingSession = sessionState === 'active'

  const handleSignIn = useCallback(async () => {
    if (status === 'signing-in') return
    setError('')

    if (existingSession) {
      window.location.assign('/')
      return
    }

    setStatus('signing-in')
    try {
      const idToken = await requestGoogleIdToken()
      await openWorkspaceSession(idToken)
      window.location.assign('/')
    } catch (caught) {
      const code = getAuthErrorCode(caught)
      setStatus('idle')
      if (!silentCancelCodes.has(code)) setError(readableAuthError(caught, code))
    }
  }, [existingSession, status])

  return (
    <Theme theme={neutralTheme} mode="light">
      <div className="site">
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <SiteHeader onSignIn={handleSignIn} status={status} existingSession={existingSession} />
        <main id="main">
          <Hero
            onSignIn={handleSignIn}
            status={status}
            existingSession={existingSession}
            error={error}
          />
          <AgentIndex />
          <ScrollStory />
          <TrustSection />
          <CtaBand onSignIn={handleSignIn} status={status} existingSession={existingSession} />
        </main>
        <SiteFooter />
      </div>
    </Theme>
  )
}
