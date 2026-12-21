import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown, Clock, Coins, X } from 'lucide-react'
import { useSelector } from 'react-redux'
import { getApiKeyStatus } from '../features/apiKeySettings'
import { ProviderIcon } from './Brand'

const PROVIDERS = [
    { key: "groq", label: "Groq" },
    { key: "google", label: "Google Gemini" },
    { key: "openrouter", label: "OpenRouter" },
    { key: "tavily", label: "Tavily" },
]

const fmtPercent = (n) => {
    const v = Number(n) || 0
    return `${v >= 10 ? v.toFixed(1) : v.toFixed(2)}%`
}

// Clicking the credit section in the sidebar profile opens this popup:
// total used / remaining credits, per-provider usage and recent activity.
function CreditsPopup({ open, onClose }) {
    const { userData } = useSelector(state => state.user)
    const [keyStatus, setKeyStatus] = useState({})
    const [historyOpen, setHistoryOpen] = useState(false)

    useEffect(() => {
        if (!open) return
        let cancelled = false
        getApiKeyStatus().then((data) => { if (!cancelled && data) setKeyStatus(data) })
        return () => { cancelled = true }
    }, [open])

    const close = () => {
        setHistoryOpen(false)
        onClose()
    }

    if (!userData) return null

    const total = Math.max(1, userData.totalCredits ?? 1)
    const credits = userData.credits ?? 0
    const used = userData.usedCredits ?? Math.max(0, total - credits)
    const usedPercent = userData.usedPercent ?? (used / total) * 100
    const usage = userData.providerUsage || {}
    const history = Array.isArray(userData.recentTransactions) ? userData.recentTransactions : []

    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    onClick={close}
                    className='fixed inset-0 z-[70] bg-[var(--overlay-strong)] backdrop-blur-sm flex items-center justify-center px-4 py-6 overflow-y-auto'
                >
                    <motion.div
                        initial={{ opacity: 0, scale: 0.96, y: 8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: 8 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        onClick={(e) => e.stopPropagation()}
                        className='w-full max-w-[480px] rounded-3xl border border-line bg-surface p-5 sm:p-6 shadow-[var(--shadow-pop)] my-auto'
                    >
                        <div className='flex items-start gap-3'>
                            <div className='flex items-center justify-center w-10 h-10 rounded-xl bg-brand-soft text-brand-ink shrink-0'>
                                <Coins size={18} />
                            </div>
                            <div className='flex-1 min-w-0'>
                                <h3 className='text-[17px] font-bold text-ink tracking-tight'>Credits</h3>
                                <p className='text-[12px] leading-relaxed text-ink-soft mt-0.5'>
                                    Your API usage and remaining credits.
                                </p>
                            </div>
                            <button
                                type='button'
                                aria-label='Close credits'
                                onClick={close}
                                className='shrink-0 flex items-center justify-center w-7 h-7 rounded-lg text-ink-muted hover:text-ink hover:bg-hover border-none bg-transparent cursor-pointer transition-all'
                            >
                                <X size={16} />
                            </button>
                        </div>

                        {/* Total used / remaining summary */}
                        <div className='mt-5 rounded-2xl border border-line bg-surface overflow-hidden'>
                            <div className='flex items-stretch'>
                                <div className='flex-1 min-w-0 p-4'>
                                    <p className='text-[11px] font-semibold text-ink-soft'>Total Used</p>
                                    <p className='mt-1.5 text-[24px] leading-none font-bold tracking-tight text-ink'>
                                        {used.toLocaleString()}
                                    </p>
                                </div>
                                <div className='w-px bg-line my-4 shrink-0' />
                                <div className='flex-1 min-w-0 p-4'>
                                    <p className='text-[11px] font-semibold text-ink-soft'>Remaining</p>
                                    <p className='mt-1.5 flex items-baseline gap-1.5 text-[24px] leading-none font-bold tracking-tight text-brand-ink'>
                                        {credits.toLocaleString()}
                                        <span className='text-[11px] font-normal text-ink-soft whitespace-nowrap'>
                                            of {total.toLocaleString()}
                                        </span>
                                    </p>
                                </div>
                            </div>
                            <div className='px-4 pb-4 flex items-center gap-3'>
                                <div className='h-2 flex-1 rounded-full bg-accent-light overflow-hidden'>
                                    <div
                                        className='h-full rounded-full bg-brand transition-all duration-500'
                                        style={{ width: `${Math.min(100, Math.max(0, usedPercent))}%` }}
                                    />
                                </div>
                                <span className='text-[10.5px] font-medium text-ink-soft shrink-0'>
                                    {fmtPercent(usedPercent)} used
                                </span>
                            </div>
                        </div>

                        {/* Provider-wise usage */}
                        <div className='mt-3.5 rounded-2xl border border-line bg-surface overflow-hidden divide-y divide-line'>
                            {PROVIDERS.map((p) => {
                                const entry = usage[p.key] || {}
                                const perUsed = entry.used ?? 0
                                const keySet = Boolean(keyStatus[p.key]?.set)
                                return (
                                    <div
                                        key={p.key}
                                        title={keySet ? `${p.label} key connected` : `${p.label} key not added yet`}
                                        className='flex items-center justify-between gap-3 px-4 py-2.5'
                                    >
                                        <span className='flex items-center gap-2.5 min-w-0'>
                                            <ProviderIcon provider={p.key} size={24} />
                                            <span className='text-[12.5px] font-medium text-ink truncate'>{p.label}</span>
                                        </span>
                                        <span className='text-[12px] text-ink-soft shrink-0'>
                                            <span className='font-semibold text-ink'>{perUsed.toLocaleString()}</span> credits
                                        </span>
                                    </div>
                                )
                            })}
                        </div>

                        {/* Collapsible recent activity */}
                        {history.length > 0 && (
                            <div className='mt-3.5 rounded-2xl border border-line bg-surface overflow-hidden'>
                                <button
                                    type='button'
                                    onClick={() => setHistoryOpen((v) => !v)}
                                    aria-expanded={historyOpen}
                                    aria-controls='credits-history'
                                    className='w-full flex items-center justify-between gap-2 px-4 py-3 bg-transparent border-none cursor-pointer text-left'
                                >
                                    <span className='flex items-center gap-2 text-[12.5px] font-semibold text-ink'>
                                        <Clock size={14} className='text-ink-soft' />
                                        Recent Activity
                                        <span className='text-[11px] font-normal text-ink-muted'>({history.length})</span>
                                    </span>
                                    <ChevronDown
                                        size={15}
                                        className={`text-ink-muted transition-transform duration-200 ${historyOpen ? "rotate-180" : ""}`}
                                    />
                                </button>
                                <AnimatePresence initial={false}>
                                    {historyOpen && (
                                        <motion.div
                                            id='credits-history'
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: "auto", opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            transition={{ duration: 0.2, ease: "easeOut" }}
                                            className='overflow-hidden'
                                        >
                                            <div className='border-t border-line max-h-[190px] overflow-y-auto divide-y divide-line'>
                                                {history.map((t, i) => (
                                                    <div key={i} className='flex items-center justify-between gap-3 px-4 py-2.5'>
                                                        <div className='min-w-0'>
                                                            <p className='text-[12px] font-medium text-ink truncate capitalize'>
                                                                {t.agent}
                                                            </p>
                                                            <p className='text-[10.5px] text-ink-muted truncate'>
                                                                {t.provider} · {new Date(t.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                                                            </p>
                                                        </div>
                                                        <span className={`shrink-0 text-[12px] font-semibold ${t.type === "refund" ? "text-ok" : "text-bad"}`}>
                                                            {t.type === "refund" ? `+${t.credits}` : `-${t.credits}`}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        )}
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    )
}

export default CreditsPopup
