import { useEffect, useRef } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { useSelector } from 'react-redux'
import MessageBubble from './MessageBubble'
import LoadingAnimation from './LoadingAnimation'
import { Code2, FileText, Globe, ImageIcon, MessageSquare, Presentation, Sparkles } from 'lucide-react'
import { agentToneClass } from '../utils/agents'

const SUGGESTIONS = [
    { label: "Build a Netflix clone", prompt: "Build a Netflix clone landing page with a hero section and movie grid", agent: "Coding", icon: Code2 },
    { label: "Summarize this PDF", prompt: "Summarize this PDF document for me", agent: "PDF", icon: FileText },
    { label: "Explain Redis", prompt: "Explain Redis in simple terms with a real-world example", agent: "Chat", icon: MessageSquare },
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
                                className={`absolute -inset-2 rounded-[26px] border border-dashed border-brand/25 ${reduceMotion ? '' : 'cortex-spin-slow'}`}
                            />
                            <div
                                aria-hidden='true'
                                className={`absolute -inset-5 rounded-full bg-[var(--glow)] blur-xl ${reduceMotion ? '' : 'cortex-breathe'}`}
                            />
                            <div className={`relative flex items-center justify-center w-14 h-14 rounded-2xl bg-brand-soft border border-brand/15 text-brand-ink shadow-[var(--shadow-card)] shrink-0 ${idle}`}>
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

                        <motion.div variants={stagger} className='mt-1 flex flex-wrap justify-center gap-2.5'>
                            {SUGGESTIONS.map((s, i) => {
                                const Icon = s.icon
                                return (
                                    <motion.span key={s.label} variants={rise} className='inline-block'>
                                        <button
                                            type='button'
                                            onClick={() => insertPrompt(s.prompt, s.agent)}
                                            style={{ animationDelay: `${i * 0.7}s` }}
                                            className={`inline-flex items-center gap-2.5 rounded-2xl border border-line bg-surface pl-1.5 pr-4 py-1.5 text-[12.5px] font-medium text-ink shadow-[var(--shadow-card)] hover:border-brand/35 hover:shadow-[var(--shadow-brand)] hover:bg-hover active:scale-[0.98] transition-colors duration-150 cursor-pointer ${idle}`}
                                        >
                                            <span className='flex items-center justify-center w-7 h-7 rounded-xl bg-brand-soft text-brand-ink shrink-0'>
                                                <Icon size={14} />
                                            </span>
                                            {s.label}
                                        </button>
                                    </motion.span>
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
                                            className={`agent-tone ${agentToneClass(c.agent)} inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-line bg-surface text-[11.5px] font-medium text-ink-soft hover:bg-hover hover:border-[color:var(--agent)] hover:text-ink active:scale-[0.98] transition-colors duration-150 cursor-pointer ${idle}`}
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
