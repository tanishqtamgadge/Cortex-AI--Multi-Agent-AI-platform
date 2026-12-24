import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowDown } from 'lucide-react'
import { ArtifactStackFigure } from './ArtifactStackFigure'

gsap.registerPlugin(ScrollTrigger)

const stages = [
  {
    title: 'Say what you need.',
    body: 'Type the outcome you want in plain language. No agent picker, no prompt syntax, no setup.',
  },
  {
    title: 'Let the router choose.',
    body: 'CortexAI reads the intent and sends the request to the specialist that fits the job.',
  },
  {
    title: 'The specialist takes over.',
    body: 'It uses the tools that work needs, from live web results to uploaded files and images.',
  },
  {
    title: 'Walk away with the work.',
    body: 'Read it in the chat, edit the code, download the PDF or deck, or keep refining in the same thread.',
  },
]

const DESKTOP_QUERY = '(min-width: 960px)'

function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() =>
    typeof window === 'undefined' ? false : window.matchMedia(query).matches,
  )

  useEffect(() => {
    const media = window.matchMedia(query)
    const update = () => setMatches(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [query])

  return matches
}

function usePointerVars(ref: RefObject<HTMLDivElement | null>) {
  const handleMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || !ref.current) return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width - 0.5) * 2
    const y = ((event.clientY - rect.top) / rect.height - 0.5) * 2
    ref.current.style.setProperty('--px', Math.max(-1, Math.min(1, x)).toFixed(3))
    ref.current.style.setProperty('--py', Math.max(-1, Math.min(1, y)).toFixed(3))
  }

  const handleLeave = () => {
    ref.current?.style.setProperty('--px', '0')
    ref.current?.style.setProperty('--py', '0')
  }

  return { handleMove, handleLeave }
}

export function ScrollStory() {
  const reduceMotion = Boolean(useReducedMotion())
  const isDesktop = useMediaQuery(DESKTOP_QUERY)
  const isPinned = isDesktop && !reduceMotion

  const [active, setActive] = useState(0)
  const activeRef = useRef(0)
  const outerRef = useRef<HTMLElement>(null)
  const pinRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<ScrollTrigger | null>(null)
  const figureRef = useRef<HTMLDivElement>(null)
  const pointer = usePointerVars(figureRef)

  useLayoutEffect(() => {
    if (!isPinned) return
    const outer = outerRef.current
    const pin = pinRef.current
    if (!outer || !pin) return

    const headerOffset =
      document.querySelector<HTMLElement>('.site-header')?.getBoundingClientRect().height ?? 72

    const context = gsap.context(() => {
      const sync = (progress: number) => {
        const next = Math.min(stages.length - 1, Math.floor(progress * stages.length))
        if (next !== activeRef.current) {
          activeRef.current = next
          setActive(next)
        }
      }
      activeRef.current = -1
      const trigger = ScrollTrigger.create({
        trigger: outer,
        start: `top top+=${Math.round(headerOffset)}`,
        end: () => `+=${Math.max(window.innerHeight * 2.65, 1500)}`,
        pin,
        pinSpacing: true,
        anticipatePin: 1,
        scrub: true,
        invalidateOnRefresh: true,
        onRefresh: (self) => sync(self.progress),
        onUpdate: (self) => sync(self.progress),
      })
      triggerRef.current = trigger
      return () => {
        triggerRef.current = null
        trigger.kill()
      }
    }, outer)

    const refresh = () => ScrollTrigger.refresh()
    window.addEventListener('load', refresh)

    return () => {
      window.removeEventListener('load', refresh)
      context.revert()
    }
  }, [isPinned])

  const jumpToStage = (index: number) => {
    const trigger = triggerRef.current
    const outer = outerRef.current
    if (!trigger || !outer) return
    const top = trigger.start + ((trigger.end - trigger.start) * (index + 0.5)) / stages.length
    window.scrollTo({ top, behavior: 'smooth' })
  }

  if (!isPinned) {
    return (
      <section className="story story--static" id="how" aria-labelledby="how-title">
        <div className="story__gridlines" aria-hidden="true" />
        <div className="shell story__static-inner">
          <div className="story__static-head">
            <h2 className="story__static-title" id="how-title">
              From a sentence to finished work.
            </h2>
            <p className="story__static-lede">
              Four steps happen between pressing enter and getting something you can use.
            </p>
          </div>

          <ol className="story__steps">
            {stages.map((stage, index) => (
              <li className="story-step" key={stage.title}>
                <div className="story-step__copy">
                  <span className="story__counter">
                    <span>{String(index + 1).padStart(2, '0')}</span> / 04
                  </span>
                  <h3 className="story-step__title">{stage.title}</h3>
                  <p className="story-step__body">{stage.body}</p>
                  {index === 0 ? (
                    <span className="story-step__cue" aria-hidden="true">
                      Keep scrolling <ArrowDown size={14} strokeWidth={2} />
                    </span>
                  ) : null}
                </div>
                <div className="story-step__figure">
                  <ArtifactStackFigure activeStep={index} />
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    )
  }

  return (
    <section className="story story--pinned" id="how" aria-label="How CortexAI works" ref={outerRef}>
      <div className="story__pin" ref={pinRef}>
        <div className="story__gridlines" aria-hidden="true" />
        <div className="shell story__layout">
          <div className="story__copy">
            <span className="story__counter story__counter--pinned" aria-live="polite">
              <span>{String(active + 1).padStart(2, '0')}</span> / {String(stages.length).padStart(2, '0')}
            </span>

            <div className="story__stages">
              {stages.map((stage, index) => {
                const isActive = index === active
                return (
                  <motion.div
                    key={stage.title}
                    className="story__stage"
                    aria-hidden={!isActive}
                    initial={false}
                    animate={
                      isActive
                        ? { opacity: 1, y: 0 }
                        : { opacity: 0, y: index < active ? -22 : 22 }
                    }
                    transition={{ duration: reduceMotion ? 0 : 0.5, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <h2 className="story__stage-title">{stage.title}</h2>
                    <p className="story__stage-body">{stage.body}</p>
                  </motion.div>
                )
              })}
            </div>

            <div className="story__ticks" role="group" aria-label="Story steps">
              {stages.map((stage, index) => (
                <button
                  key={stage.title}
                  type="button"
                  className="story__tick"
                  data-active={index === active}
                  aria-label={`Step ${index + 1}: ${stage.title}`}
                  aria-current={index === active ? 'step' : undefined}
                  onClick={() => jumpToStage(index)}
                >
                  <span className="story__tick-line" aria-hidden="true" />
                  <span className="story__tick-label">0{index + 1}</span>
                </button>
              ))}
            </div>
          </div>

          <div
            className="story__figure"
            ref={figureRef}
            onPointerMove={pointer.handleMove}
            onPointerLeave={pointer.handleLeave}
          >
            <ArtifactStackFigure activeStep={active} />
          </div>
        </div>
      </div>
    </section>
  )
}
