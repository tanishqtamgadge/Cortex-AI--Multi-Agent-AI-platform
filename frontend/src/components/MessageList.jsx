import { useEffect, useRef } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { useSelector } from 'react-redux'
import MessageBubble from './MessageBubble'
import LoadingAnimation from './LoadingAnimation'
import { ArrowUpRight, Code2, FileText, Globe, ImageIcon, MessageSquare, Presentation, Sparkles } from 'lucide-react'
import { agentToneClass } from '../utils/agents'

const SUGGESTIONS = [
    { label: "Build a Netflix clone", desc: "Landing page with a hero section and movie grid", prompt: "Build a Netflix clone landing page with a hero section and movie grid", agent: "Coding", icon: Code2 },
    { label: "Summarize this PDF", desc: "Key points from your document, in minutes", prompt: "Summarize this PDF document for me", agent: "PDF", icon: FileText },
    { label: "Explain Redis", desc: "Simple terms with a real-world example", prompt: "Explain Redis in simple terms with a real-world example", agent: "Chat", icon: MessageSquare },
]

const CAPABILITIES = [
    { icon: MessageSquare, label: "Chat", desc: "Answers, ideas & explanations", agent: "Chat", prompt: "Help me with " },
    { icon: Globe, label: "Search", desc: "Live answers from the web", agent: "Search", prompt: "Search the web for the latest news about " },
    { icon: Code2, label: "Coding", desc: "Build & explain projects", agent: "Coding", prompt: "Build a " },
    { icon: FileText, label: "PDF", desc: "Create PDFs, or ask about one you attach", agent: "PDF", prompt: "Create a PDF about " },
    { icon: Presentation, label: "PPT", desc: "Presentations in seconds", agent: "PPT", prompt: "Create a presentation about " },
    { icon: ImageIcon, label: "Vision", desc: "Generate images from a sentence", agent: "Vision", prompt: "Generate an image of " },
]

const insertPrompt = (prompt, agent) => {
    window.dispatchEvent(new CustomEvent("cortex:prompt", { detail: { prompt, agent } }))
}

const HEADING_WORDS = ["How", "can", "I", "help", "you", "today?"]

function MessageList() {
    const { selectedConversation } = useSelector(state => state.conversation)
    const { messages, isLoading } = useSelector(state => state.message)
    const bottemRef = useRef(null)
    const reduceMotion = useReducedMotion()

    const stagger = reduceMotion
        ? { hidden: {}, show: {} }
        : { hidden: {}, show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } } }
    const rise = reduceMotion
        ? { hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.2 } } }
        : {
            hidden: { opacity: 0, y: 16 },
            show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } },
        }
    const pop = reduceMotion
        ? { hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.2 } } }
        : {
            hidden: { opacity: 0, scale: 0.6, rotate: -8 },
            show: { opacity: 1, scale: 1, rotate: 0, transition: { type: 'spring', stiffness: 260, damping: 18 } },
        }
    const wordStagger = reduceMotion
        ? { hidden: {}, show: {} }
        : { hidden: {}, show: { transition: { staggerChildren: 0.055 } } }
    const word = reduceMotion
        ? { hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.2 } } }
        : {
            hidden: { opacity: 0, y: 12 },
            show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } },
        }
    const idle = reduceMotion ? '' : 'cortex-float'
    const drift = reduceMotion ? '' : 'cortex-drift'
    const driftFast = reduceMotion ? '' : 'cortex-drift-fast'

    useEffect(() => {
        requestAnimationFrame(() => {
            bottemRef?.current?.scrollIntoView({
                behavior: "smooth",
                block: "end"
            })
        })
    }, [messages?.length, isLoading])

    return (
        <div className='relative flex-1 overflow-y-auto px-4 md:px-6 py-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>

            {messages.length == 0 || !selectedConversation ? (
                <div className='relative min-h-full flex flex-col items-center justify-center gap-5 text-center px-2 py-6 overflow-hidden'>
                    <div aria-hidden='true' className='pointer-events-none absolute inset-0 overflow-hidden'>
                        <div className='cortex-grid-bg absolute inset-0 opacity-60' />
                        <div
                            className={`absolute rounded-full bg-[var(--glow)] blur-3xl ${drift}`}
                            style={{ width: 520, height: 520, maxWidth: '120vw', left: 'calc(50% - 260px)', top: 'calc(36% - 260px)' }}
                        />
                        <div
                            className={`absolute rounded-full blur-3xl ${driftFast}`}
                            style={{ width: 280, height: 280, left: 'calc(16% - 140px)', top: 'calc(66% - 140px)', background: 'var(--accent-light)', opacity: 0.55 }}
                        />
                        <div
                            className={`absolute rounded-full blur-3xl ${drift}`}
                            style={{ width: 240, height: 240, left: 'calc(84% - 120px)', top: 'calc(16% - 120px)', background: 'var(--accent-light)', opacity: 0.4 }}
                        />
                    </div>

                    <motion.div
                        variants={stagger}
                        initial='hidden'
                        animate='show'
                        className='relative flex flex-col items-center gap-4 max-w-2xl'
                    >
                        <motion.div variants={pop} className='relative'>
                            <div
                                aria-hidden='true'
                                className='absolute -inset-2 rounded-[26px] border border-dashed border-brand/20'
                            />
                            <div
                                aria-hidden='true'
                                className={`absolute -inset-5 rounded-full border border-line/60 ${reduceMotion ? '' : 'cortex-spin-slow'}`}
                                style={reduceMotion ? undefined : { animationDuration: '18s' }}
                            >
                                <span className='absolute left-1/2 top-0 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-ink shadow-[var(--shadow-brand)]' />
                                <span className='absolute bottom-0 left-1/2 h-1 w-1 -translate-x-1/2 translate-y-1/2 rounded-full bg-ink-muted' />
                            </div>
                            <div
                                aria-hidden='true'
                                className={`absolute -inset-5 rounded-full bg-[var(--glow)] blur-xl ${reduceMotion ? '' : 'cortex-breathe'}`}
                            />
                            <div className={`relative flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-b from-input to-brand-soft border border-brand/20 text-brand-ink shadow-[var(--shadow-pop)] shrink-0 ${idle}`}>
                                <Sparkles size={24} />
                            </div>
                        </motion.div>

                        <motion.div variants={rise}>
                            <motion.h1
                                variants={wordStagger}
                                aria-label='How can I help you today?'
                                className='font-serif text-[30px] md:text-[40px] leading-[1.12] font-medium text-ink tracking-[-0.01em]'
                            >
                                {HEADING_WORDS.map((w) => (
                                    <motion.span
                                        key={w}
                                        variants={word}
                                        aria-hidden='true'
                                        className={`inline-block ${w === 'help' ? 'italic text-brand-ink' : ''}`}
                                    >
                                        {w}
                                        {'\u00A0'}
                                    </motion.span>
                                ))}
                            </motion.h1>
                            <motion.p variants={rise} className='mt-2.5 text-[13.5px] text-ink-soft leading-relaxed'>
                                Chat, search, code, or create documents with AI.
                            </motion.p>
                        </motion.div>

                        <motion.div variants={rise} aria-hidden='true' className='flex items-center gap-2.5 pt-1'>
                            <span className='h-px w-10 bg-line' />
                            <span className='h-1.5 w-1.5 rounded-full bg-brand-ink shadow-[var(--shadow-brand)]' />
                            <span className='h-px w-10 bg-line' />
                        </motion.div>

                        <motion.div variants={stagger} className='mt-1 grid w-full max-w-[680px] grid-cols-1 gap-2.5 sm:grid-cols-3'>
                            {SUGGESTIONS.map((s) => {
                                const Icon = s.icon
                                return (
                                    <motion.div key={s.label} variants={rise}>
                                        <button
                                            type='button'
                                            onClick={() => insertPrompt(s.prompt, s.agent)}
                                            className={`agent-tone ${agentToneClass(s.agent)} group relative flex w-full cursor-pointer flex-col gap-3 rounded-2xl border border-line bg-surface/80 p-4 text-left shadow-[var(--shadow-card)] backdrop-blur transition-[border-color,box-shadow,transform,background-color] duration-200 hover:-translate-y-0.5 hover:border-brand/35 hover:shadow-[var(--shadow-brand)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand active:translate-y-0`}
                                        >
                                            <span className='agent-icon flex h-9 w-9 items-center justify-center rounded-xl'>
                                                <Icon size={16} />
                                            </span>
                                            <ArrowUpRight
                                                size={14}
                                                aria-hidden='true'
                                                className='absolute right-3.5 top-3.5 text-ink-muted opacity-0 transition-opacity duration-150 group-hover:opacity-100'
                                            />
                                            <span>
                                                <span className='block text-[13.5px] font-semibold leading-snug text-ink'>{s.label}</span>
                                                <span className='mt-1 block text-[11.5px] leading-relaxed text-ink-muted'>{s.desc}</span>
                                            </span>
                                        </button>
                                    </motion.div>
                                )
                            })}
                        </motion.div>

                        <motion.div variants={stagger} className='mt-2 flex flex-wrap justify-center gap-1.5 max-w-xl'>
                            {CAPABILITIES.map((c, i) => {
                                const Icon = c.icon
                                return (
                                    <motion.span key={c.label} variants={rise} className='inline-block'>
                                        <button
                                            type='button'
                                            title={c.desc}
                                            onClick={() => insertPrompt(c.prompt, c.agent)}
                                            style={{ animationDelay: `${i * 0.45}s`, animationDuration: '5.5s' }}
                                            className={`agent-tone ${agentToneClass(c.agent)} inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-line bg-surface/70 text-[11.5px] font-medium text-ink-soft shadow-[var(--shadow-card)] backdrop-blur hover:bg-hover hover:border-[color:var(--agent)] hover:text-ink active:scale-[0.98] transition-colors duration-150 cursor-pointer ${idle}`}
                                        >
                                            <Icon size={13} className='text-[color:var(--agent)]' />
                                            {c.label}
                                        </button>
                                    </motion.span>
                                )
                            })}
                        </motion.div>
                    </motion.div>
                </div>
            ) : (
                <div className='space-y-8 w-full max-w-[768px] mx-auto'>

                    {messages?.map((msg, i) => (
                        <div key={msg?._id || i}>
                            <MessageBubble role={msg?.role} content={msg?.content} images={msg.images || []} artifacts={msg.artifacts || []} />
                        </div>
                    ))}

                    {isLoading && <LoadingAnimation />}

                </div>
            )}
            <div ref={bottemRef} />
        </div>
    )
}

export default MessageList
