import React, { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CheckCircle2, ExternalLink, KeyRound, Loader2, X } from 'lucide-react'
import { getApiKeyStatus, testApiKey, updateApiKeys } from '../features/apiKeySettings'

const FIELDS = [
    { key: "groq", label: "Groq", required: true, help: "Needed for chat, PDF, PPT and most answers", url: "https://console.groq.com/keys" },
    { key: "google", label: "Google Gemini", required: false, help: "Needed for image generation & image analysis", url: "https://aistudio.google.com/apikey" },
    { key: "openrouter", label: "OpenRouter", required: false, help: "Needed for the coding agent", url: "https://openrouter.ai/keys" },
    { key: "tavily", label: "Tavily", required: false, help: "Needed for live web search", url: "https://app.tavily.com/home" },
]

const EMPTY = { groq: "", google: "", openrouter: "", tavily: "" }

export const onboardingDismissedKey = (userId) => `cortex_onboarding_dismissed_${userId || "anon"}`

// First-run setup: CortexAI runs on the user's own free provider keys, so
// show this until at least the Groq key is saved (or the user skips).
function ApiKeyOnboarding({ open, onClose }) {
    const [status, setStatus] = useState({})
    const [values, setValues] = useState(EMPTY)
    const [testResults, setTestResults] = useState({})
    const [testing, setTesting] = useState("")
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState("")
    const [message, setMessage] = useState("")

    useEffect(() => {
        if (!open) return
        setError(""); setMessage(""); setTestResults({})
        getApiKeyStatus().then((data) => { if (data) setStatus(data) })
    }, [open])

    const hasGroq = Boolean(status.groq?.set || values.groq.trim())

    const runTest = async (field) => {
        setTesting(field)
        const entered = values[field].trim()
        const result = await testApiKey(field, entered)
        setTestResults((prev) => ({ ...prev, [field]: result }))
        setTesting("")
    }

    const save = async (closeAfter = true) => {
        const payload = {}
        for (const f of FIELDS) {
            const v = values[f.key].trim()
            if (v) payload[f.key] = v
        }
        if (Object.keys(payload).length === 0) {
            if (status.groq?.set && closeAfter) return onClose()
            setError("Paste at least your Groq key to get started — or tap Skip for now.")
            return
        }
        setSaving(true); setError(""); setMessage("")
        const data = await updateApiKeys(payload)
        setSaving(false)
        if (!data) {
            setError("Could not save keys. Please try again.")
            return
        }
        setStatus(data.keys || {})
        setValues(EMPTY)
        setMessage("Keys saved securely ✓")
        if (closeAfter) onClose()
    }

    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    onClick={() => !saving && onClose()}
                    className='fixed inset-0 z-[80] bg-black/70 backdrop-blur-sm flex items-center justify-center px-4 py-6 overflow-y-auto'
                >
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 8 }}
                        transition={{ duration: 0.2 }}
                        onClick={(e) => e.stopPropagation()}
                        className='w-full max-w-[460px] rounded-2xl border border-white/[0.09] bg-[#15171f] p-5 shadow-2xl my-auto'
                    >
                        <div className='flex items-start gap-3'>
                            <div className='flex items-center justify-center w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/25 shrink-0'>
                                <KeyRound size={17} className="text-indigo-400" />
                            </div>
                            <div className='flex-1 min-w-0'>
                                <h3 className='text-[15px] font-semibold text-slate-100'>One quick setup step</h3>
                                <p className='text-[12px] leading-relaxed text-slate-400 mt-1'>
                                    CortexAI uses <span className='text-slate-200 font-medium'>your own free API keys</span> — you only ever pay the providers directly on their free tiers, and keys are encrypted. Add your Groq key to start chatting; the rest unlock their features.
                                </p>
                            </div>
                            <button type='button' aria-label='Skip setup for now' onClick={() => !saving && onClose()} className='shrink-0 flex items-center justify-center w-7 h-7 rounded-lg text-slate-500 hover:text-slate-200 hover:bg-white/[0.06] border-none bg-transparent cursor-pointer transition-all'>
                                <X size={16} />
                            </button>
                        </div>

                        <div className='flex flex-col gap-4 mt-5'>
                            {FIELDS.map((f) => {
                                const saved = Boolean(status[f.key]?.set)
                                const result = testResults[f.key]
                                return (
                                    <div key={f.key}>
                                        <div className='flex items-center justify-between'>
                                            <label htmlFor={`onboard-${f.key}`} className='text-[12px] font-medium text-slate-300'>
                                                {f.label}
                                                {f.required && <span className='text-indigo-300'> · required to start</span>}
                                                {!f.required && <span className='text-slate-500'> · optional</span>}
                                            </label>
                                            <span className='flex items-center gap-2'>
                                                {saved && <span className='flex items-center gap-1 text-[10px] text-emerald-400'><CheckCircle2 size={11} /> saved ••••{status[f.key].last4}</span>}
                                                <a href={f.url} target='_blank' rel='noreferrer' className='text-[11px] text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1'>
                                                    Get free key <ExternalLink size={10} />
                                                </a>
                                            </span>
                                        </div>
                                        <div className='flex gap-2 mt-1.5'>
                                            <input
                                                id={`onboard-${f.key}`}
                                                type='password'
                                                autoComplete='off'
                                                spellCheck='false'
                                                placeholder={saved ? "Paste to replace saved key" : `Paste your ${f.label} API key`}
                                                value={values[f.key]}
                                                onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                                                className='flex-1 min-w-0 rounded-xl bg-white/[0.04] border border-white/[0.09] px-3 py-2.5 text-[13px] text-slate-200 placeholder:text-slate-600 outline-none focus:border-indigo-400/50 focus:ring-2 focus:ring-indigo-500/20 transition-all'
                                            />
                                            <button
                                                type='button'
                                                disabled={testing === f.key || (!values[f.key].trim() && !saved)}
                                                onClick={() => runTest(f.key)}
                                                className='shrink-0 px-3 py-2 rounded-xl text-[12px] font-medium text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 hover:bg-indigo-500/20 disabled:opacity-40 transition-all inline-flex items-center gap-1.5'
                                            >
                                                {testing === f.key && <Loader2 size={13} className="animate-spin" />}
                                                Test
                                            </button>
                                        </div>
                                        <p className='text-[10px] text-slate-600 mt-1'>{f.help}</p>
                                        {result && (
                                            <p className={`text-[11px] mt-1 ${result.ok ? "text-emerald-400" : "text-red-400"}`}>{result.message}</p>
                                        )}
                                    </div>
                                )
                            })}
                        </div>

                        {message && <p className='mt-4 text-[12px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2'>{message}</p>}
                        {error && <p className='mt-4 text-[12px] text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2'>{error}</p>}

                        <div className='flex gap-2 mt-5'>
                            <button type='button' disabled={saving} onClick={() => !saving && onClose()} className='flex-1 py-2 rounded-xl text-[13px] font-medium text-slate-300 bg-white/[0.05] border border-white/[0.08] hover:bg-white/[0.09] disabled:opacity-50 transition-all cursor-pointer'>Skip for now</button>
                            <button type='button' disabled={saving} onClick={() => save(true)} className='flex-1 py-2 rounded-xl text-[13px] font-medium text-white bg-gradient-to-r from-indigo-500 to-violet-600 hover:opacity-90 disabled:opacity-60 active:scale-[0.98] border-none transition-all cursor-pointer inline-flex items-center justify-center gap-2'>
                                {saving && <Loader2 size={14} className="animate-spin" />}
                                {saving ? "Saving..." : hasGroq ? "Start creating" : "Save & start"}
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    )
}

export default ApiKeyOnboarding
