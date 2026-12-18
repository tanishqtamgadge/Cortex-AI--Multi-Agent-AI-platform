import React, { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ExternalLink, KeyRound, X } from 'lucide-react'
import { getApiKeyStatus, updateApiKeys } from '../features/apiKeySettings'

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

    useEffect(() => {
        if (!open) return
        setMessage("")
        setError("")
        getApiKeyStatus().then((data) => { if (data) setStatus(data) })
    }, [open])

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
                    onClick={() => !saving && onClose()}
                    className='fixed inset-0 z-[70] bg-black/65 backdrop-blur-sm flex items-center justify-center px-4 py-6 overflow-y-auto'
                >
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 8 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        onClick={(e) => e.stopPropagation()}
                        className='w-full max-w-[440px] rounded-2xl border border-white/[0.09] bg-[#15171f] p-5 shadow-2xl my-auto'
                    >
                        <div className='flex items-start gap-3'>
                            <div className='flex items-center justify-center w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/25 shrink-0'>
                                <KeyRound size={17} className="text-indigo-400" />
                            </div>
                            <div className='flex-1 min-w-0'>
                                <h3 className='text-[15px] font-semibold text-slate-100'>Your API Keys</h3>
                                <p className='text-[12px] leading-relaxed text-slate-400 mt-1'>
                                    Connect your API keys to unlock the full CortexAI experience. Keys are encrypted at rest and used exclusively for your requests.
                                </p>
                            </div>
                            <button type='button' aria-label='Close settings' onClick={() => !saving && onClose()} className='shrink-0 flex items-center justify-center w-7 h-7 rounded-lg text-slate-500 hover:text-slate-200 hover:bg-white/[0.06] border-none bg-transparent cursor-pointer transition-all'>
                                <X size={16} />
                            </button>
                        </div>

                        <div className='flex flex-col gap-4 mt-5'>
                            {FIELDS.map((f) => (
                                <div key={f.key}>
                                    <div className='flex items-center justify-between'>
                                        <label htmlFor={`apikey-${f.key}`} className='text-[12px] font-medium text-slate-300'>{f.label}</label>
                                        <span className='flex items-center gap-2'>
                                            {status[f.key]?.set && (
                                                <button type='button' disabled={saving} onClick={() => remove(f.key)} className='text-[11px] text-red-400 hover:text-red-300 disabled:opacity-50 bg-transparent border-none cursor-pointer transition-colors'>Remove</button>
                                            )}
                                            <a href={f.url} target='_blank' rel='noreferrer' className='text-[11px] text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1'>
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
                                        className='mt-1.5 w-full rounded-xl bg-white/[0.04] border border-white/[0.09] px-3 py-2.5 text-[13px] text-slate-200 placeholder:text-slate-600 outline-none focus:border-indigo-400/50 focus:ring-2 focus:ring-indigo-500/20 transition-all'
                                    />
                                    <p className='text-[10px] text-slate-600 mt-1'>{f.help}</p>
                                </div>
                            ))}
                        </div>

                        {message && <p className='mt-4 text-[12px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2'>{message}</p>}
                        {error && <p className='mt-4 text-[12px] text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2'>{error}</p>}

                        <div className='flex gap-2 mt-5'>
                            <button type='button' disabled={saving} onClick={onClose} className='flex-1 py-2 rounded-xl text-[13px] font-medium text-slate-300 bg-white/[0.05] border border-white/[0.08] hover:bg-white/[0.09] disabled:opacity-50 transition-all cursor-pointer'>Cancel</button>
                            <button type='button' disabled={saving} onClick={save} className='flex-1 py-2 rounded-xl text-[13px] font-medium text-white bg-gradient-to-r from-indigo-500 to-violet-600 hover:opacity-90 disabled:opacity-60 active:scale-[0.98] border-none transition-all cursor-pointer'>{saving ? "Saving..." : "Save Keys"}</button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    )
}

export default ApiKeySettings
