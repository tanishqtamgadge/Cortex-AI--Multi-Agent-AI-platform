import { motion, useReducedMotion, type Variants } from 'motion/react'
import { ArrowDown, LockKeyhole } from 'lucide-react'
import { useRef, type PointerEvent as ReactPointerEvent } from 'react'
import { AgentDesk } from './AgentDesk'
import { AgentRouterFigure } from './AgentRouterFigure'
import { GoogleCta, type CtaStatus } from './GoogleCta'

interface HeroProps {
  onSignIn: () => void
  status: CtaStatus
  existingSession: boolean
  error: string
}

const container: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.085, delayChildren: 0.06 },
  },
}

const line: Variants = {
  hidden: { y: '112%', rotate: 1.4 },
  show: {
    y: '0%',
    rotate: 0,
    transition: { duration: 0.86, ease: [0.16, 1, 0.3, 1] },
  },
}

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.62, ease: [0.16, 1, 0.3, 1] },
  },
}

const deskIn: Variants = {
  hidden: { opacity: 0, y: 34, scale: 0.975 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.82, ease: [0.16, 1, 0.3, 1], delay: 0.1 },
  },
}

export function Hero({ onSignIn, status, existingSession, error }: HeroProps) {
  const reduceMotion = useReducedMotion()
  const stageRef = useRef<HTMLDivElement>(null)

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (reduceMotion || event.pointerType !== 'mouse') return
    const stage = stageRef.current
    if (!stage) return
    const rect = stage.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width - 0.5) * 2
    const y = ((event.clientY - rect.top) / rect.height - 0.5) * 2
    stage.style.setProperty('--px', Math.max(-1, Math.min(1, x)).toFixed(3))
    stage.style.setProperty('--py', Math.max(-1, Math.min(1, y)).toFixed(3))
  }

  const resetPointer = () => {
    const stage = stageRef.current
    if (!stage) return
    stage.style.setProperty('--px', '0')
    stage.style.setProperty('--py', '0')
  }

  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <div className="hero__wash" aria-hidden="true" />
      <div className="shell hero__grid">
        <motion.div
          className="hero__copy"
          variants={container}
          initial={reduceMotion ? false : 'hidden'}
          animate="show"
        >
          <h1 className="hero__title" id="hero-title">
            <span className="hero__line-mask">
              <motion.span className="hero__line" variants={line}>
                One desk.
              </motion.span>
            </span>
            <span className="hero__line-mask">
              <motion.span className="hero__line hero__line--accent" variants={line}>
                Every mind
              </motion.span>
            </span>
            <span className="hero__line-mask">
              <motion.span className="hero__line" variants={line}>
                you need.
              </motion.span>
            </span>
          </h1>

          <motion.p className="hero__lede" variants={fadeUp}>
            Chat, search, code, documents, and visuals in one place. CortexAI picks the right
            agent and finishes the job.
          </motion.p>

          <motion.div className="hero__actions" variants={fadeUp}>
            <GoogleCta
              onAction={onSignIn}
              status={status}
              existingSession={existingSession}
              variant="hero"
            />
            <a className="hero__link" href="#agents">
              Meet the agents
              <ArrowDown size={16} strokeWidth={2} aria-hidden="true" />
            </a>
          </motion.div>

          {error ? (
            <motion.p
              className="hero__error"
              role="alert"
              initial={reduceMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
            >
              {error}
            </motion.p>
          ) : null}

          <motion.p className="hero__note" variants={fadeUp}>
            <LockKeyhole size={14} strokeWidth={2} aria-hidden="true" />
            {existingSession
              ? 'You are already signed in on this browser.'
              : 'Google sign-in only. Your workspace opens right after.'}
          </motion.p>
        </motion.div>

        <div
          className="hero__stage"
          ref={stageRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={resetPointer}
        >
          <AgentRouterFigure />
          <motion.div
            className="hero__desk"
            variants={deskIn}
            initial={reduceMotion ? false : 'hidden'}
            animate="show"
          >
            <AgentDesk />
          </motion.div>
        </div>
      </div>

      <div className="shell hero__foot" aria-hidden="true">
        <span className="hero__foot-rule" />
        <span className="hero__foot-text">Scroll to watch the route</span>
        <span className="hero__foot-arrow">
          <ArrowDown size={14} strokeWidth={2} />
        </span>
      </div>
    </section>
  )
}
