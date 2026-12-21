import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CheckCircle2, ExternalLink, KeyRound, Loader2, X } from 'lucide-react'
import { getApiKeyStatus, testApiKey, updateApiKeys } from '../features/apiKeySettings'
import { ProviderIcon } from './Brand'

const FIELDS = [
    { key: "groq", label: "Groq", required: true, help: "Needed for chat, PDF, PPT and most answers", url: "https://console.groq.com/keys" },
    { key: "google", label: "Google Gemini", required: false, help: "Needed for image generation & image analysis", url: "https://aistudio.google.com/apikey" },
    { key: "openrouter", label: "OpenRouter", required: false, help: "Needed for the coding agent", url: "https://openrouter.ai/keys" },
    { key: "tavily", label: "Tavily", required: false, help: "Needed for live web search", url: "https://app.tavily.com/home" },
]

const EMPTY = { groq: "", google: "", openrouter: "", tavily: "" }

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
        let cancelled = false
        getApiKeyStatus().then((data) => { if (!cancelled && data) setStatus(data) })
        return () => { cancelled = true }
    }, [open])

    const close = () => {
        setError(""); setMessage(""); setTestResults({})
        onClose()
    }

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
            if (status.groq?.set && closeAfter) return close()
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
        if (closeAfter) close()
    }

    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    onClick={() => !saving && close()}
                    className='fixed inset-0 z-[80] bg-[var(--overlay-strong)] backdrop-blur-sm flex items-center justify-center px-4 py-6 overflow-y-auto'
                >
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 8 }}
                        transition={{ duration: 0.2 }}
                        onClick={(e) => e.stopPropagation()}
                        className='w-full max-w-[480px] rounded-3xl border border-line bg-surface p-5 sm:p-6 shadow-[var(--shadow-pop)] my-auto'
                    >
                        <div className='flex items-start gap-3'>
                            <div className='flex items-center justify-center w-10 h-10 rounded-xl bg-brand-soft text-brand-ink shrink-0'>
                                <KeyRound size={18} />
                            </div>
                            <div className='flex-1 min-w-0'>
                                <h3 className='text-[17px] font-bold tracking-tight text-ink'>One quick setup step</h3>
                                <p className='text-[12px] leading-relaxed text-ink-soft mt-1'>
                                    CortexAI runs on <span className='text-ink font-medium'>your own free API keys</span>, encrypted at rest. Add your Groq key to start chatting; the rest unlock their features.
                                </p>
                            </div>
                            <button type='button' aria-label='Skip setup for now' onClick={() => !saving && close()} className='shrink-0 flex items-center justify-center w-7 h-7 rounded-lg text-ink-muted hover:text-ink hover:bg-hover border-none bg-transparent cursor-pointer transition-all'>
                                <X size={16} />
                            </button>
                        </div>

                        <div className='flex flex-col gap-4 mt-5'>
                            {FIELDS.map((f) => {
                                const saved = Boolean(status[f.key]?.set)
                                const result = testResults[f.key]
                                return (
                                    <div key={f.key}>
                                        <div className='flex items-center justify-between gap-2'>
                                            <div className='flex items-center gap-2 min-w-0'>
                                                <ProviderIcon provider={f.key} size={22} />
                                                <label htmlFor={`onboard-${f.key}`} className='text-[12.5px] font-semibold text-ink truncate'>
                                                    {f.label}
                                                    {f.required && <span className='text-brand-ink font-medium'> · required</span>}
                                                    {!f.required && <span className='text-ink-muted font-normal'> · optional</span>}
                                                </label>
                                            </div>
                                            <span className='flex items-center gap-2 shrink-0'>
                                                {saved && <span className='flex items-center gap-1 text-[10px] text-ok'><CheckCircle2 size={11} /> saved ••••{status[f.key].last4}</span>}
                                                <a href={f.url} target='_blank' rel='noreferrer' className='text-[11px] text-brand-ink hover:underline inline-flex items-center gap-1'>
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
                                                className='flex-1 min-w-0 h-10 rounded-xl bg-input border border-line px-3 text-[13px] text-ink placeholder:text-ink-soft outline-none focus:border-brand/45 transition-colors duration-150'
                                            />
                                            <button
                                                type='button'
                                                disabled={testing === f.key || (!values[f.key].trim() && !saved)}
                                                onClick={() => runTest(f.key)}
                                                className='shrink-0 h-10 px-3.5 rounded-xl text-[12px] font-semibold text-brand-ink bg-brand-soft border border-brand/15 hover:bg-hover disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-150 inline-flex items-center gap-1.5 cursor-pointer'
                                            >
                                                {testing === f.key && <Loader2 size={13} className="animate-spin" />}
                                                Test
                                            </button>
                                        </div>
                                        <p className='text-[11px] text-ink-soft mt-1'>{f.help}</p>
                                        {result && (
                                            <p className={`text-[11px] mt-1 ${result.ok ? "text-ok" : "text-bad"}`}>{result.message}</p>
                                        )}
                                    </div>
                                )
                            })}
                        </div>

                        {message && <p className='mt-4 text-[12px] text-ok bg-ok/10 border border-ok/20 rounded-xl px-3 py-2'>{message}</p>}
                        {error && <p className='mt-4 text-[12px] text-bad bg-bad/10 border border-bad/20 rounded-xl px-3 py-2'>{error}</p>}

                        <div className='flex gap-2 mt-5'>
                            <button type='button' disabled={saving} onClick={() => !saving && close()} className='flex-1 h-11 rounded-xl text-[13px] font-semibold text-ink bg-surface border border-line hover:bg-hover disabled:opacity-50 transition-all duration-150 cursor-pointer'>Skip for now</button>
                            <button type='button' disabled={saving} onClick={() => save(true)} className='flex-1 h-11 rounded-xl text-[13px] font-semibold text-white bg-brand-solid hover:bg-brand-solid/90 shadow-[var(--shadow-brand)] disabled:opacity-60 active:scale-[0.98] border-none transition-all duration-150 cursor-pointer inline-flex items-center justify-center gap-2'>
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
