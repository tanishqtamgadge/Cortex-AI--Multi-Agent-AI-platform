import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react'
import { ArrowUpRight, Check, CornerDownLeft, LoaderCircle } from 'lucide-react'
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { agentById, agents, DESK_EVENT, routePrompt, type AgentId, type AgentProfile } from '../data/agents'

type DeskPhase = 'routing' | 'done'

const ROUTE_MS = 900

function SearchPreview() {
  return (
    <div className="viz viz--search" aria-hidden="true">
      <div className="viz-search__head">
        <span className="viz-search__signal">
          <span />
          <span />
          <span />
        </span>
        <span>Live web</span>
        <span className="viz-search__pass">3 passes</span>
      </div>
      <div className="viz-search__tracks">
        <span />
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>
    </div>
  )
}

function DocPreview() {
  return (
    <div className="viz viz--doc" aria-hidden="true">
      <div className="viz-doc__sheet">
        <span className="viz-doc__fold" />
        <span className="viz-doc__line viz-doc__line--one" />
        <span className="viz-doc__line viz-doc__line--two" />
        <span className="viz-doc__line viz-doc__line--three" />
        <span className="viz-doc__pin">p. 4</span>
      </div>
      <div className="viz-doc__meta">
        <span>Terms found</span>
        <span>Page cited</span>
      </div>
    </div>
  )
}

function SlidesPreview() {
  return (
    <div className="viz viz--slides" aria-hidden="true">
      <div className="viz-slide viz-slide--back" />
      <div className="viz-slide viz-slide--mid" />
      <div className="viz-slide viz-slide--front">
        <span className="viz-slide__num">01</span>
        <span className="viz-slide__title" />
        <span className="viz-slide__bar" />
        <span className="viz-slide__bar viz-slide__bar--short" />
      </div>
      <div className="viz-slides__rail">
        <span className="is-active" />
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>
    </div>
  )
}

function VisionPreview() {
  return (
    <div className="viz viz--vision" aria-hidden="true">
      <div className="viz-vision__frame">
        <span className="viz-vision__corner viz-vision__corner--tl" />
        <span className="viz-vision__corner viz-vision__corner--tr" />
        <span className="viz-vision__corner viz-vision__corner--bl" />
        <span className="viz-vision__corner viz-vision__corner--br" />
        <span className="viz-vision__sun" />
        <span className="viz-vision__ridge viz-vision__ridge--back" />
        <span className="viz-vision__ridge viz-vision__ridge--front" />
        <span className="viz-vision__reticle" />
      </div>
      <span className="viz-vision__meta">Subject isolated</span>
    </div>
  )
}

function AgentVisual({ agent }: { agent: AgentProfile }) {
  if (agent.id === 'search') return <SearchPreview />
  if (agent.id === 'docs') return <DocPreview />
  if (agent.id === 'slides') return <SlidesPreview />
  if (agent.id === 'vision') return <VisionPreview />
  return null
}

function ResultCard({ agent, runId }: { agent: AgentProfile; runId: number }) {
  const AgentIcon = agent.icon

  return (
    <motion.article
      key={`${agent.id}-${runId}`}
      className="desk-result"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
    >
      <header className="desk-result__head">
        <span className="desk-result__file">
          <AgentIcon size={17} strokeWidth={1.8} aria-hidden="true" />
        </span>
        <div className="desk-result__heading">
          <p className="desk-result__meta">{agent.result.fileLabel}</p>
          <p className="desk-result__title">{agent.result.title}</p>
        </div>
        <span className="desk-result__agent">{agent.name}</span>
      </header>

      {agent.result.code ? (
        <pre className="desk-result__code" aria-label="Sample code output">
          <code>
            {agent.result.code.map((line, index) => (
              <span className="desk-result__code-line" key={line + index}>
                <span className="desk-result__line-num" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span>{line}</span>
              </span>
            ))}
          </code>
        </pre>
      ) : (
        <AgentVisual agent={agent} />
      )}

      <p className="desk-result__body">{agent.result.body}</p>

      <ul className="desk-result__chips" aria-label="Output details">
        {agent.result.chips.map((chip) => (
          <li key={chip}>
            <Check size={12} strokeWidth={2.4} aria-hidden="true" />
            {chip}
          </li>
        ))}
      </ul>
    </motion.article>
  )
}

function RoutingCard({ agent, runId }: { agent: AgentProfile; runId: number }) {
  const AgentIcon = agent.icon
  const steps = ['Reading the request', `Matching ${agent.name}`, `Preparing ${agent.result.fileLabel.toLowerCase()}`]

  return (
    <motion.div
      key={`routing-${runId}`}
      className="desk-routing"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
    >
      <div className="desk-routing__signal" aria-hidden="true">
        <span className="desk-routing__source" />
        <span className="desk-routing__line" />
        <span className="desk-routing__spark" />
        <span className="desk-routing__target">
          <AgentIcon size={15} strokeWidth={2} />
        </span>
      </div>
      <p className="desk-routing__label">
        <LoaderCircle size={14} className="desk-routing__spinner" aria-hidden="true" />
        Routing to {agent.name}
      </p>
      <ol className="desk-routing__steps">
        {steps.map((step, index) => (
          <motion.li
            key={step}
            initial={{ opacity: 0.28, x: -5 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.06 + index * 0.2, duration: 0.22 }}
          >
            <span className="desk-routing__step-num">0{index + 1}</span>
            {step}
          </motion.li>
        ))}
      </ol>
    </motion.div>
  )
}

export function AgentDesk() {
  const reduceMotion = useReducedMotion()
  const [activeId, setActiveId] = useState<AgentId>('chat')
  const [prompt, setPrompt] = useState(agentById.chat.prompt)
  const [phase, setPhase] = useState<DeskPhase>('done')
  const [runId, setRunId] = useState(0)
  const [inputHint, setInputHint] = useState(false)

  const activeAgent = agentById[activeId]
  const timerRef = useRef<number | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)

  const rotateX = useMotionValue(0)
  const rotateY = useMotionValue(0)
  const springX = useSpring(rotateX, { stiffness: 170, damping: 22, mass: 0.7 })
  const springY = useSpring(rotateY, { stiffness: 170, damping: 22, mass: 0.7 })

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  const routeTo = (nextAgentId: AgentId, nextPrompt: string) => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    setInputHint(false)
    setActiveId(nextAgentId)
    setPrompt(nextPrompt)
    setRunId((current) => current + 1)
    setPhase('routing')
    timerRef.current = window.setTimeout(() => {
      setPhase('done')
      timerRef.current = null
    }, reduceMotion ? 180 : ROUTE_MS)
  }

  useEffect(() => {
    const handleDeskRequest = (event: Event) => {
      const id = (event as CustomEvent<{ id?: string }>).detail?.id
      if (!id || !(id in agentById)) return
      const agent = agentById[id as AgentId]
      routeTo(agent.id, agent.prompt)
    }
    window.addEventListener(DESK_EVENT, handleDeskRequest)
    return () => window.removeEventListener(DESK_EVENT, handleDeskRequest)
    // routeTo is intentionally read from the current render when the event fires.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduceMotion])

  const handleChip = (agent: AgentProfile) => {
    routeTo(agent.id, agent.prompt)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const text = prompt.trim()
    if (!text) {
      setInputHint(true)
      textareaRef.current?.focus()
      return
    }
    if (phase === 'routing') return
    routeTo(routePrompt(text), text)
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (reduceMotion || event.pointerType !== 'mouse') return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width - 0.5
    const y = (event.clientY - rect.top) / rect.height - 0.5
    rotateY.set(x * 5)
    rotateX.set(y * -4)
  }

  const resetTilt = () => {
    rotateX.set(0)
    rotateY.set(0)
  }

  const statusLabel = phase === 'routing' ? 'Routing intent' : 'Preview ready'

  return (
    <div
      className="desk-frame"
      id="agent-desk"
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
    >
      <div className="desk-frame__back" aria-hidden="true" />
      <motion.div
        className="desk"
        style={{
          rotateX: reduceMotion ? 0 : springX,
          rotateY: reduceMotion ? 0 : springY,
          transformPerspective: 1200,
        }}
      >
        <div className="desk__bar">
          <span className="desk__name">
            <span className="desk__pixel" aria-hidden="true" />
            CortexAI <span className="desk__slash">/</span> Agent desk
          </span>
          <span className="desk__status" data-routing={phase === 'routing'}>
            <span className="desk__status-dot" aria-hidden="true" />
            {statusLabel}
          </span>
        </div>

        <div className="desk__agents" role="group" aria-label="Choose an agent">
          {agents.map((agent) => {
            const AgentIcon = agent.icon
            const isActive = agent.id === activeId
            return (
              <button
                key={agent.id}
                type="button"
                className="desk-chip"
                data-active={isActive}
                aria-pressed={isActive}
                onClick={() => handleChip(agent)}
              >
                {isActive && (
                  <motion.span
                    layoutId="desk-chip-active"
                    className="desk-chip__bg"
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 480, damping: 38, mass: 0.7 }
                    }
                  />
                )}
                <AgentIcon size={15} strokeWidth={2} aria-hidden="true" />
                <span>{agent.shortName}</span>
              </button>
            )
          })}
        </div>

        <form className="desk__composer" onSubmit={handleSubmit} noValidate>
          <label className="desk__label" htmlFor="desk-prompt">
            Your request
            <span>Try one, or edit it</span>
          </label>
          <div className="desk__field">
            <textarea
              ref={textareaRef}
              id="desk-prompt"
              className="desk__input"
              value={prompt}
              onChange={(event) => {
                setPrompt(event.target.value)
                if (inputHint) setInputHint(false)
              }}
              rows={2}
              maxLength={180}
              spellCheck="false"
              aria-describedby={inputHint ? 'desk-prompt-hint' : undefined}
            />
            <motion.button
              type="submit"
              className="desk__send"
              aria-label="Route this request"
              disabled={phase === 'routing'}
              whileTap={reduceMotion ? undefined : { scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 520, damping: 28 }}
            >
              <ArrowUpRight size={19} strokeWidth={2.2} aria-hidden="true" />
            </motion.button>
          </div>
          <div className="desk__foot">
            <span id="desk-prompt-hint" data-error={inputHint}>
              {inputHint ? 'Write a request first.' : 'Interactive preview \u00b7 Enter to route'}
            </span>
            <span className="desk__enter" aria-hidden="true">
              <CornerDownLeft size={12} strokeWidth={2} />
            </span>
          </div>
        </form>

        <div className="desk__result" aria-live="polite" aria-atomic="true">
          <AnimatePresence mode="wait" initial={false}>
            {phase === 'routing' ? (
              <RoutingCard agent={activeAgent} runId={runId} />
            ) : (
              <ResultCard agent={activeAgent} runId={runId} />
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  )
}
