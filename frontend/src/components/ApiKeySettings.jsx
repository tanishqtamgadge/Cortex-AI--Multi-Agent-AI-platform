import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Eye, EyeOff, ExternalLink, KeyRound, MoreVertical, Trash2, X } from 'lucide-react'
import { getApiKeyStatus, updateApiKeys } from '../features/apiKeySettings'
import { ProviderIcon } from './Brand'

const FIELDS = [
    { key: "groq", label: "Groq", help: "Used for chat, PDF, PPT and vision prompts", url: "https://console.groq.com/keys" },
    { key: "google", label: "Google Gemini", help: "Used for image generation and analysis", url: "https://aistudio.google.com/apikey" },
    { key: "openrouter", label: "OpenRouter", help: "Used for the coding agent (DeepSeek)", url: "https://openrouter.ai/keys" },
    { key: "tavily", label: "Tavily", help: "Used for live web search", url: "https://app.tavily.com/home" },
]

const EMPTY = { groq: "", google: "", openrouter: "", tavily: "" }
const HIDDEN_MASK = "\u2022".repeat(12)

function ApiKeySettings({ open, onClose }) {
    const [status, setStatus] = useState({})
    const [values, setValues] = useState(EMPTY)
    const [revealed, setRevealed] = useState({})
    const [menuOpen, setMenuOpen] = useState(null)
    const [message, setMessage] = useState("")
    const [error, setError] = useState("")
    const [saving, setSaving] = useState(false)
    const menuWrapRef = useRef(null)

    useEffect(() => {
        if (!open) return
        let cancelled = false
        getApiKeyStatus().then((data) => { if (!cancelled && data) setStatus(data) })
        return () => { cancelled = true }
    }, [open])

    // Close the per-provider action menu on outside click / Escape.
    useEffect(() => {
        if (!menuOpen) return
        const onPointerDown = (e) => {
            if (menuWrapRef.current && !menuWrapRef.current.contains(e.target)) setMenuOpen(null)
        }
        const onKeyDown = (e) => {
            if (e.key === "Escape") setMenuOpen(null)
        }
        document.addEventListener("mousedown", onPointerDown)
        document.addEventListener("keydown", onKeyDown)
        return () => {
            document.removeEventListener("mousedown", onPointerDown)
            document.removeEventListener("keydown", onKeyDown)
        }
    }, [menuOpen])

    const close = () => {
        setMessage("")
        setError("")
        setMenuOpen(null)
        setRevealed({})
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
        setRevealed({})
        setMessage("Keys saved securely.")
    }

    const remove = async (field) => {
        setSaving(true)
        setError("")
        setMessage("")
        setMenuOpen(null)
        const data = await updateApiKeys({ [field]: "" })
        setSaving(false)
        if (!data) {
            setError("Could not remove key. Please try again.")
            return
        }
        setStatus(data.keys || {})
        setRevealed((prev) => ({ ...prev, [field]: false }))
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
                        initial={{ opacity: 0, scale: 0.96, y: 8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: 8 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        onClick={(e) => e.stopPropagation()}
                        className='w-full max-w-[510px] rounded-3xl border border-line bg-surface p-5 sm:p-6 shadow-[var(--shadow-pop)] my-auto'
                    >
                        <div className='flex items-start gap-3'>
                            <div className='flex items-center justify-center w-10 h-10 rounded-xl bg-brand-soft text-brand-ink shrink-0'>
                                <KeyRound size={18} />
                            </div>
                            <div className='flex-1 min-w-0'>
                                <h3 className='text-[17px] font-bold text-ink tracking-tight'>API Keys</h3>
                                <p className='text-[12px] leading-relaxed text-ink-soft mt-0.5'>
                                    Add or update your API keys to use CortexAI.
                                </p>
                            </div>
                            <button
                                type='button'
                                aria-label='Close settings'
                                onClick={() => !saving && close()}
                                className='shrink-0 flex items-center justify-center w-7 h-7 rounded-lg text-ink-muted hover:text-ink hover:bg-hover border-none bg-transparent cursor-pointer transition-all'
                            >
                                <X size={16} />
                            </button>
                        </div>

                        <div className='flex flex-col gap-3 mt-5'>
                            {FIELDS.map((f) => {
                                const saved = status[f.key]?.set
                                const last4 = status[f.key]?.last4 || ""
                                const isRevealed = Boolean(revealed[f.key])
                                const savedMask = `${"\u2022".repeat(8)}${last4}`
                                const placeholder = saved
                                    ? (isRevealed ? savedMask : HIDDEN_MASK)
                                    : `Enter your ${f.label} API key`
                                const menuIsOpen = menuOpen === f.key
                                return (
                                    <div
                                        key={f.key}
                                        className='grid grid-cols-[minmax(0,1fr)_auto_auto] sm:grid-cols-[136px_minmax(0,1fr)_auto_auto] items-center gap-x-2 gap-y-2'
                                    >
                                        <div className='col-start-1 row-start-1 flex items-center gap-2.5 min-w-0'>
                                            <ProviderIcon provider={f.key} size={26} />
                                            <span className='text-[12.5px] font-semibold text-ink truncate'>{f.label}</span>
                                        </div>

                                        <div className='col-span-3 row-start-2 sm:col-span-1 sm:col-start-2 sm:row-start-1 relative min-w-0'>
                                            <input
                                                id={`apikey-${f.key}`}
                                                type={isRevealed ? 'text' : 'password'}
                                                aria-label={`${f.label} API key`}
                                                autoComplete='off'
                                                spellCheck='false'
                                                placeholder={placeholder}
                                                title={saved ? `Saved key ending in ${last4} — type a new key to replace it` : f.help}
                                                value={values[f.key]}
                                                onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                                                className='w-full h-9 rounded-xl bg-input border border-line pl-3 pr-9 text-[12px] text-ink placeholder:text-ink-muted outline-none focus:border-brand/45 transition-colors duration-150'
                                            />
                                            <button
                                                type='button'
                                                aria-label={isRevealed ? `Hide ${f.label} key` : `Show ${f.label} key`}
                                                title={isRevealed ? "Hide key" : "Show key"}
                                                onClick={() => setRevealed((prev) => ({ ...prev, [f.key]: !prev[f.key] }))}
                                                className='absolute right-2 top-1/2 -translate-y-1/2 flex items-center justify-center w-6 h-6 rounded-md border-none bg-transparent text-ink-muted hover:text-ink cursor-pointer transition-colors duration-150'
                                            >
                                                {isRevealed ? <EyeOff size={14} /> : <Eye size={14} />}
                                            </button>
                                        </div>

                                        <span
                                            title={saved ? `Connected · key ending in ${last4}` : f.help}
                                            className={`col-start-2 row-start-1 sm:col-start-3 inline-flex items-center justify-center gap-1.5 h-7 px-2.5 rounded-full text-[10.5px] font-semibold whitespace-nowrap ${
                                                saved
                                                    ? "bg-ok/10 text-ok"
                                                    : "bg-input text-ink-muted border border-line"
                                            }`}
                                        >
                                            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${saved ? "bg-ok" : "bg-ink-muted/50"}`} />
                                            {saved ? "Connected" : "Not added"}
                                        </span>

                                        <div
                                            ref={menuIsOpen ? menuWrapRef : null}
                                            className='col-start-3 row-start-1 sm:col-start-4 relative justify-self-end'
                                        >
                                            <button
                                                type='button'
                                                aria-label={`${f.label} key options`}
                                                aria-haspopup='menu'
                                                aria-expanded={menuIsOpen}
                                                onClick={() => setMenuOpen(menuIsOpen ? null : f.key)}
                                                className='flex items-center justify-center w-7 h-7 rounded-lg border-none bg-transparent text-ink-muted hover:text-ink hover:bg-hover cursor-pointer transition-colors duration-150'
                                            >
                                                <MoreVertical size={15} />
                                            </button>

                                            <AnimatePresence>
                                                {menuIsOpen && (
                                                    <motion.div
                                                        role='menu'
                                                        aria-label={`${f.label} key actions`}
                                                        initial={{ opacity: 0, y: -4, scale: 0.97 }}
                                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                                        exit={{ opacity: 0, y: -4, scale: 0.97 }}
                                                        transition={{ duration: 0.14, ease: "easeOut" }}
                                                        className='absolute right-0 top-full mt-1.5 z-30 w-[168px] rounded-xl border border-line bg-surface p-1 shadow-[var(--shadow-pop)]'
                                                    >
                                                        <a
                                                            href={f.url}
                                                            target='_blank'
                                                            rel='noreferrer'
                                                            className='flex items-center gap-2 px-2.5 py-2 rounded-lg text-[12px] font-medium text-ink-soft hover:bg-hover hover:text-ink no-underline transition-colors duration-150'
                                                        >
                                                            <ExternalLink size={13} />
                                                            Get API key
                                                        </a>
                                                        {saved && (
                                                            <button
                                                                type='button'
                                                                disabled={saving}
                                                                onClick={() => remove(f.key)}
                                                                className='w-full flex items-center gap-2 px-2.5 py-2 rounded-lg border-none bg-transparent text-[12px] font-medium text-bad hover:bg-bad/10 cursor-pointer disabled:opacity-50 transition-colors duration-150'
                                                            >
                                                                <Trash2 size={13} />
                                                                Remove key
                                                            </button>
                                                        )}
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>

                        <div aria-live='polite'>
                            {message && <p className='mt-4 text-[12px] text-ok bg-ok/10 border border-ok/20 rounded-xl px-3 py-2'>{message}</p>}
                            {error && <p role='alert' className='mt-4 text-[12px] text-bad bg-bad/10 border border-bad/20 rounded-xl px-3 py-2'>{error}</p>}
                        </div>

                        <div className='flex gap-3 mt-6'>
                            <button
                                type='button'
                                disabled={saving}
                                onClick={close}
                                className='flex-1 h-11 rounded-xl text-[13px] font-semibold text-ink bg-surface border border-line hover:bg-hover disabled:opacity-50 transition-all duration-150 cursor-pointer'
                            >
                                Cancel
                            </button>
                            <button
                                type='button'
                                disabled={saving}
                                onClick={save}
                                className='flex-1 h-11 rounded-xl text-[13px] font-semibold text-white bg-brand-solid hover:bg-brand-solid/90 disabled:opacity-60 active:scale-[0.98] border-none shadow-[var(--shadow-brand)] transition-all duration-150 cursor-pointer'
                            >
                                {saving ? "Saving..." : "Save Keys"}
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    )
}

export default ApiKeySettings
