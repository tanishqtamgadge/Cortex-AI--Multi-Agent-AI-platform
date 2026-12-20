import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ExternalLink, KeyRound, Moon, Sun, X } from 'lucide-react'
import { getApiKeyStatus, updateApiKeys } from '../features/apiKeySettings'
import { useTheme } from '../utils/useTheme'

const FIELDS = [
    { key: "groq", label: "Groq", help: "Chat, search answers, coding intent, PDF/PPT/vision prompts", url: "https://console.groq.com/keys" },
    { key: "google", label: "Google Gemini", help: "Image analysis & PDF embeddings", url: "https://aistudio.google.com/apikey" },
    { key: "openrouter", label: "OpenRouter", help: "Code generation model (DeepSeek)", url: "https://openrouter.ai/keys" },
    { key: "tavily", label: "Tavily", help: "Live web search", url: "https://app.tavily.com/home" },
]

const EMPTY = { groq: "", google: "", openrouter: "", tavily: "" }

function ApiKeySettings({ open, onClose }) {
    const [status, setStatus] = useState({})
    const [values, setValues] = useState(EMPTY)
    const [message, setMessage] = useState("")
    const [error, setError] = useState("")
    const [saving, setSaving] = useState(false)
    const { theme, setTheme } = useTheme()

    useEffect(() => {
        if (!open) return
        let cancelled = false
        getApiKeyStatus().then((data) => { if (!cancelled && data) setStatus(data) })
        return () => { cancelled = true }
    }, [open])

    const close = () => {
        setMessage("")
        setError("")
        onClose()
    }

    const save = async () => {
        const payload = {}
        for (const f of FIELDS) {
            const v = values[f.key].trim()
            if (v) payload[f.key] = v
        }
        if (Object.keys(payload).length === 0) {
            setError("Paste at least one API key first.")
            return
        }
        setSaving(true)
        setError("")
        setMessage("")
        const data = await updateApiKeys(payload)
        setSaving(false)
        if (!data) {
            setError("Could not save keys. Please try again.")
            return
        }
        setStatus(data.keys || {})
        setValues(EMPTY)
        setMessage("Keys saved securely.")
    }

    const remove = async (field) => {
        setSaving(true)
        setError("")
        setMessage("")
        const data = await updateApiKeys({ [field]: "" })
        setSaving(false)
        if (!data) {
            setError("Could not remove key. Please try again.")
            return
        }
        setStatus(data.keys || {})
        setMessage("Key removed.")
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
                    className='fixed inset-0 z-[70] bg-[var(--overlay-strong)] backdrop-blur-sm flex items-center justify-center px-4 py-6 overflow-y-auto'
                >
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 8 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        onClick={(e) => e.stopPropagation()}
                        className='w-full max-w-[440px] rounded-2xl border border-line bg-surface p-5 shadow-[var(--shadow-pop)] my-auto'
                    >
                        <div className='flex items-start gap-3'>
                            <div className='flex items-center justify-center w-10 h-10 rounded-xl bg-brand-soft border border-brand/20 shrink-0'>
                                <KeyRound size={17} className="text-brand-ink" />
                            </div>
                            <div className='flex-1 min-w-0'>
                                <h3 className='text-[15px] font-semibold text-ink'>Your API Keys</h3>
                                <p className='text-[12px] leading-relaxed text-ink-soft mt-1'>
                                    Connect your API keys to unlock the full CortexAI experience. Keys are encrypted at rest and used exclusively for your requests.
                                </p>
                            </div>
                            <button type='button' aria-label='Close settings' onClick={() => !saving && close()} className='shrink-0 flex items-center justify-center w-7 h-7 rounded-lg text-ink-muted hover:text-ink hover:bg-hover border-none bg-transparent cursor-pointer transition-all'>
                                <X size={16} />
                            </button>
                        </div>

                        <div className='mt-4 flex items-center justify-between gap-3 rounded-xl border border-line bg-input px-3.5 py-3'>
                            <div className='flex items-center gap-2.5 min-w-0'>
                                <div className='flex items-center justify-center w-8 h-8 rounded-lg bg-surface border border-line text-ink-soft shrink-0'>
                                    {theme === "dark" ? <Moon size={14} /> : <Sun size={14} />}
                                </div>
                                <div className='min-w-0'>
                                    <p className='text-[12px] font-medium text-ink'>Appearance</p>
                                    <p className='text-[10.5px] text-ink-soft truncate'>{theme === "dark" ? "Soft Graphite" : "Premium Lavender"}</p>
                                </div>
                            </div>
                            <div role='group' aria-label='Theme' className='flex items-center gap-1 rounded-lg border border-line bg-surface p-1 shrink-0'>
                                <button
                                    type='button'
                                    onClick={() => setTheme("light")}
                                    aria-pressed={theme === "light"}
                                    className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-all cursor-pointer border-none ${theme === "light" ? "bg-brand-solid text-white" : "bg-transparent text-ink-soft hover:text-ink hover:bg-hover"}`}
                                >
                                    <Sun size={12} /> Light
                                </button>
                                <button
                                    type='button'
                                    onClick={() => setTheme("dark")}
                                    aria-pressed={theme === "dark"}
                                    className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-all cursor-pointer border-none ${theme === "dark" ? "bg-brand-solid text-white" : "bg-transparent text-ink-soft hover:text-ink hover:bg-hover"}`}
                                >
                                    <Moon size={12} /> Dark
                                </button>
                            </div>
                        </div>

                        <div className='flex flex-col gap-4 mt-5'>
                            {FIELDS.map((f) => (
                                <div key={f.key}>
                                    <div className='flex items-center justify-between'>
                                        <label htmlFor={`apikey-${f.key}`} className='text-[12px] font-medium text-ink-soft'>{f.label}</label>
                                        <span className='flex items-center gap-2'>
                                            {status[f.key]?.set && (
                                                <button type='button' disabled={saving} onClick={() => remove(f.key)} className='text-[11px] text-bad hover:text-bad/80 disabled:opacity-50 bg-transparent border-none cursor-pointer transition-colors'>Remove</button>
                                            )}
                                            <a href={f.url} target='_blank' rel='noreferrer' className='text-[11px] text-brand-ink hover:underline inline-flex items-center gap-1'>
                                                Get key <ExternalLink size={10} />
                                            </a>
                                        </span>
                                    </div>
                                    <input
                                        id={`apikey-${f.key}`}
                                        type='password'
                                        autoComplete='off'
                                        spellCheck='false'
                                        placeholder={status[f.key]?.set ? `Saved ••••${status[f.key].last4} — paste to replace` : `Paste your ${f.label} API key`}
                                        value={values[f.key]}
                                        onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                                        className='mt-1.5 w-full rounded-xl bg-input border border-line px-3 py-2.5 text-[13px] text-ink placeholder:text-ink-soft outline-none focus:border-brand/50 focus:ring-2 focus:ring-brand/20 transition-all'
                                    />
                                    <p className='text-[11px] text-ink-soft mt-1'>{f.help}</p>
                                </div>
                            ))}
                        </div>

                        {message && <p className='mt-4 text-[12px] text-ok bg-ok/10 border border-ok/20 rounded-lg px-3 py-2'>{message}</p>}
                        {error && <p className='mt-4 text-[12px] text-bad bg-bad/10 border border-bad/20 rounded-lg px-3 py-2'>{error}</p>}

                        <div className='flex gap-2 mt-5'>
                            <button type='button' disabled={saving} onClick={close} className='flex-1 py-2 rounded-xl text-[13px] font-medium text-ink-soft bg-input border border-line hover:bg-hover disabled:opacity-50 transition-all cursor-pointer'>Cancel</button>
                            <button type='button' disabled={saving} onClick={save} className='flex-1 py-2 rounded-xl text-[13px] font-medium text-white bg-brand-solid hover:bg-brand-solid/90 disabled:opacity-60 active:scale-[0.98] border-none shadow-[var(--shadow-brand)] transition-all cursor-pointer'>{saving ? "Saving..." : "Save Keys"}</button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    )
}

export default ApiKeySettings
