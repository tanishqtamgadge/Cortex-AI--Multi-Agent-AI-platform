import { useEffect, useRef } from 'react'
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

function MessageList() {
    const { selectedConversation } = useSelector(state => state.conversation)
    const { messages, isLoading } = useSelector(state => state.message)
    const bottemRef = useRef(null)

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
                    <div className='pointer-events-none absolute inset-0 flex items-center justify-center'>
                        <div className='w-[520px] h-[520px] max-w-[120vw] rounded-full bg-[var(--glow)] blur-3xl' />
                    </div>

                    <div className='relative flex flex-col items-center gap-4 max-w-2xl'>
                        <div className='flex items-center justify-center w-14 h-14 rounded-2xl bg-brand-soft border border-brand/15 text-brand-ink shadow-[var(--shadow-card)] shrink-0'>
                            <Sparkles size={24} />
                        </div>

                        <div>
                            <h1 className='text-[24px] md:text-[27px] font-bold text-ink tracking-tight'>
                                How can I help you today?
                            </h1>
                            <p className='mt-2 text-[13.5px] text-ink-soft leading-relaxed'>
                                Chat, search, code, or create documents with AI.
                            </p>
                        </div>

                        <div className='mt-1 flex flex-wrap justify-center gap-2.5'>
                            {SUGGESTIONS.map((s) => {
                                const Icon = s.icon
                                return (
                                    <button
                                        key={s.label}
                                        type='button'
                                        onClick={() => insertPrompt(s.prompt, s.agent)}
                                        className='inline-flex items-center gap-2.5 rounded-2xl border border-line bg-surface pl-1.5 pr-4 py-1.5 text-[12.5px] font-medium text-ink shadow-[var(--shadow-card)] hover:border-brand/30 hover:bg-hover active:scale-[0.98] transition-all duration-150 cursor-pointer'
                                    >
                                        <span className='flex items-center justify-center w-7 h-7 rounded-xl bg-brand-soft text-brand-ink shrink-0'>
                                            <Icon size={14} />
                                        </span>
                                        {s.label}
                                    </button>
                                )
                            })}
                        </div>

                        <div className='mt-2 flex flex-wrap justify-center gap-1.5 max-w-xl'>
                            {CAPABILITIES.map((c) => {
                                const Icon = c.icon
                                return (
                                    <button
                                        key={c.label}
                                        type='button'
                                        title={c.desc}
                                        onClick={() => insertPrompt(c.prompt, c.agent)}
                                        className={`agent-tone ${agentToneClass(c.agent)} inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-line bg-surface text-[11.5px] font-medium text-ink-soft hover:bg-hover hover:border-[color:var(--agent)] active:scale-[0.98] transition-all duration-150 cursor-pointer`}
                                    >
                                        <Icon size={13} className='text-[color:var(--agent)]' />
                                        {c.label}
                                    </button>
                                )
                            })}
                        </div>
                    </div>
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
