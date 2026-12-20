import React, { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Coins, KeyRound, X } from 'lucide-react'
import { useSelector } from 'react-redux'
import { getApiKeyStatus } from '../features/apiKeySettings'

const PROVIDERS = [
    { key: "groq", label: "Groq", help: "Chat, PDF, PPT, PDF Q&A prompts" },
    { key: "google", label: "Google Gemini", help: "Image generation & image analysis" },
    { key: "openrouter", label: "OpenRouter", help: "Code generation (DeepSeek)" },
    { key: "tavily", label: "Tavily", help: "Live web search" },
]

const fmtPercent = (n) => {
    const v = Number(n) || 0
    return `${v >= 10 ? v.toFixed(1) : v.toFixed(2)}%`
}

// Clicking the credit section in the sidebar profile opens this popup:
// overall % of the total allowance used, plus — per API key — how many
// credits that key has consumed and its share (%) of the total allowance.
// The per-key percentages sum to the overall used %.
function CreditsPopup({ open, onClose }) {
    const { userData } = useSelector(state => state.user)
    const [keyStatus, setKeyStatus] = useState({})

    useEffect(() => {
        if (!open) return
        getApiKeyStatus().then((data) => { if (data) setKeyStatus(data) })
    }, [open])

    if (!userData) return null

    const total = Math.max(1, userData.totalCredits ?? 1)
    const credits = userData.credits ?? 0
    const used = userData.usedCredits ?? Math.max(0, total - credits)
    const usedPercent = userData.usedPercent ?? (used / total) * 100
    const usage = userData.providerUsage || {}

    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    onClick={onClose}
                    className='fixed inset-0 z-[70] bg-black/65 backdrop-blur-sm flex items-center justify-center px-4 py-6 overflow-y-auto'
                >
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 8 }}
                        transition={{ duration: 0.2 }}
                        onClick={(e) => e.stopPropagation()}
                        className='w-full max-w-[440px] rounded-2xl border border-white/[0.09] bg-[#15171f] p-5 shadow-2xl my-auto'
                    >
                        <div className='flex items-start gap-3'>
                            <div className='flex items-center justify-center w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/25 shrink-0'>
                                <Coins size={17} className="text-indigo-400" />
                            </div>
                            <div className='flex-1 min-w-0'>
                                <h3 className='text-[15px] font-semibold text-slate-100'>Credits used</h3>
                                <p className='text-[12px] leading-relaxed text-slate-400 mt-1'>
                                    Based on your own API keys. Costs: chat 1 · search 5 · coding/PDF/PPT/image 10 credits.
                                </p>
                            </div>
                            <button type='button' aria-label='Close credits' onClick={onClose} className='shrink-0 flex items-center justify-center w-7 h-7 rounded-lg text-slate-500 hover:text-slate-200 hover:bg-white/[0.06] border-none bg-transparent cursor-pointer transition-all'>
                                <X size={16} />
                            </button>
                        </div>

                        <div className='mt-5 rounded-xl bg-white/[0.03] border border-white/[0.06] p-4'>
                            <div className='flex items-baseline justify-between gap-2'>
                                <span className='text-[12px] font-medium text-slate-300'>Total used</span>
                                <span className='text-[15px] font-semibold text-slate-100'>{fmtPercent(usedPercent)} <span className='text-[11px] font-normal text-slate-500'>of 100%</span></span>
                            </div>
                            <div className='h-2.5 rounded-full bg-white/[0.07] mt-2.5 overflow-hidden'>
                                <div
                                    className='h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500'
                                    style={{ width: `${Math.min(100, Math.max(0, usedPercent))}%` }}
                                />
                            </div>
                            <p className='text-[11px] text-slate-500 mt-2'>
                                {used.toLocaleString()} used · {credits.toLocaleString()} left of {total.toLocaleString()} credits
                            </p>
                        </div>

                        <div className='flex flex-col gap-4 mt-5'>
                            {PROVIDERS.map((p) => {
                                const entry = usage[p.key] || {}
                                const perUsed = entry.used ?? 0
                                const perPercent = entry.percent ?? (perUsed / total) * 100
                                const keySet = keyStatus[p.key]?.set
                                return (
                                    <div key={p.key}>
                                        <div className='flex items-center justify-between gap-2'>
                                            <span className='flex items-center gap-1.5 text-[12px] font-medium text-slate-300'>
                                                <KeyRound size={12} className={keySet ? "text-emerald-400" : "text-slate-600"} />
                                                {p.label}
                                                <span className={`text-[10px] font-normal ${keySet ? "text-emerald-400" : "text-slate-500"}`}>{keySet ? "key added" : "no key"}</span>
                                            </span>
                                            <span className='text-[12px] text-slate-200 shrink-0'>
                                                {perUsed.toLocaleString()} used · <span className='text-slate-400'>{fmtPercent(perPercent)} of total</span>
                                            </span>
                                        </div>
                                        <div className='h-2 rounded-full bg-white/[0.07] mt-1.5 overflow-hidden'>
                                            <div
                                                className='h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500'
                                                style={{ width: `${Math.min(100, Math.max(0, perPercent))}%` }}
                                            />
                                        </div>
                                        <p className='text-[10px] text-slate-600 mt-1'>{p.help}</p>
                                    </div>
                                )
                            })}
                        </div>

                        {Array.isArray(userData.recentTransactions) && userData.recentTransactions.length > 0 && (
                            <div className='mt-5'>
                                <p className='text-[12px] font-medium text-slate-300 mb-2'>Recent usage</p>
                                <div className='flex flex-col gap-1.5'>
                                    {userData.recentTransactions.map((t, i) => (
                                        <div key={i} className='flex items-center justify-between gap-2 text-[11px] rounded-lg bg-white/[0.03] border border-white/[0.05] px-3 py-1.5'>
                                            <span className='text-slate-300 capitalize'>{t.agent} <span className='text-slate-500 normal-case'>· {t.provider}</span></span>
                                            <span className={t.type === "refund" ? "text-emerald-400" : "text-red-300"}>
                                                {t.type === "refund" ? `+${t.credits} refunded` : `-${t.credits}`}
                                                <span className='text-slate-600 ml-2'>{new Date(t.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        <p className='mt-4 text-[10px] leading-relaxed text-slate-600'>
                            Per-key usage is tracked per generation from now on; the total used includes activity from before per-key tracking. Credits are charged only once a file is delivered.
                        </p>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    )
}

export default CreditsPopup
