import { signInWithPopup } from 'firebase/auth'
import React, { useState } from 'react'
import { auth, googleProvider } from '../../utils/firebase'
import api from '../../utils/axios'
import { FcGoogle } from "react-icons/fc";
import { useDispatch, useSelector } from 'react-redux';
import { setUserdata } from '../redux/userSlice';
import SideBar from '../components/SideBar';
import ChatArea from '../components/ChatArea';
import Artifact from '../components/Artifact';
import { Code2, FileText, Globe, ImageIcon, MessageSquare, Presentation, Sparkles } from 'lucide-react'
import { motion } from 'motion/react'

const FEATURES = [
    { icon: MessageSquare, label: "Smart Chat", desc: "Answers, explanations & ideas" },
    { icon: Globe, label: "Web Search", desc: "Live information from the internet" },
    { icon: Code2, label: "Coding Agent", desc: "Builds runnable web projects" },
    { icon: FileText, label: "PDF Assistant", desc: "Ask questions inside your PDFs" },
    { icon: Presentation, label: "Presentations", desc: "Slides generated in seconds" },
    { icon: ImageIcon, label: "Vision", desc: "Create images from a sentence" },
]

function LogoMark({ size = "w-14 h-14" }) {
    return (
        <div className={`${size} rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-600 to-fuchsia-500 flex items-center justify-center shadow-[0_0_40px_rgba(99,102,241,0.45)]`}>
            <Sparkles className="text-white" size={26} />
        </div>
    )
}

function Home() {
    const { userData, authChecked } = useSelector(state => state.user)
    const dispatch = useDispatch()
    const [loginError, setLoginError] = useState("")
    const [signingIn, setSigningIn] = useState(false)
    const handleLogin = async (token) => {
        try {
            const { data } = await api.post("/api/auth/login", { token })
            dispatch(setUserdata(data))
        } catch (error) {
            setLoginError(error?.response?.data?.message || "Sign-in failed on the server. Please try again in a moment.")
        }
    }


    const googleLogin = async () => {
        setLoginError("")
        setSigningIn(true)
        try {
            const data = await signInWithPopup(auth, googleProvider)
            const token = await data.user.getIdToken()
            await handleLogin(token)
        } catch (error) {
            // Closing/cancelling the popup is not an error worth showing.
            const cancelled = ["auth/popup-closed-by-user", "auth/cancelled-popup-request"].includes(error?.code)
            if (!cancelled) setLoginError("Could not open Google sign-in. Please check your connection / popup blocker and try again.")
        } finally {
            setSigningIn(false)
        }
    }

    if (!authChecked) {
        return (
            <div className='h-screen flex flex-col items-center justify-center gap-4 bg-[#0d0f14] text-white'>
                <div className='animate-pulse'>
                    <LogoMark />
                </div>
                <p className='text-sm text-slate-500 tracking-wide'>CortexAI</p>
            </div>
        )
    }

    if (!userData) {
        return (
            <div className='relative min-h-screen overflow-hidden bg-[#0d0f14] text-white flex items-center justify-center px-4 py-10'>
                {/* ambient glows */}
                <div className='pointer-events-none absolute -top-48 left-1/4 w-96 h-96 rounded-full bg-indigo-600/20 blur-3xl' />
                <div className='pointer-events-none absolute -bottom-48 right-1/4 w-96 h-96 rounded-full bg-violet-600/20 blur-3xl' />

                <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, ease: "easeOut" }}
                    className='relative w-full max-w-lg flex flex-col items-center text-center'
                >
                    <LogoMark />

                    <h1 className='mt-6 text-3xl font-bold tracking-tight'>Welcome to CortexAI</h1>
                    <p className='mt-2 text-[15px] leading-relaxed text-slate-400 max-w-sm'>
                        Your all-in-one AI workspace — chat, search the web, write code,
                        and create documents, presentations and images.
                        <span className='block mt-2 text-[13px] text-slate-500'>Runs on <span className='text-slate-300 font-medium'>your own free API keys</span> — sign in, add your keys in Settings (encrypted), and create. You only use each provider’s free tier directly.</span>
                    </p>

                    <div className='grid grid-cols-2 sm:grid-cols-3 gap-2.5 mt-8 w-full text-left'>
                        {FEATURES.map((f) => {
                            const Icon = f.icon
                            return (
                                <div key={f.label} className='rounded-xl border border-white/[0.08] bg-white/[0.03] p-3 hover:border-indigo-400/40 hover:bg-indigo-500/[0.07] transition-colors duration-200'>
                                    <div className='flex items-center justify-center w-7 h-7 rounded-lg bg-indigo-500/10 border border-indigo-500/20 mb-2'>
                                        <Icon size={14} className="text-indigo-400" />
                                    </div>
                                    <p className='text-[13px] font-medium text-slate-200'>{f.label}</p>
                                    <p className='text-[11px] leading-snug text-slate-500 mt-0.5'>{f.desc}</p>
                                </div>
                            )
                        })}
                    </div>

                    {loginError && (
                        <p role='alert' className='mt-6 w-full max-w-sm text-[12px] leading-relaxed text-red-300 bg-red-500/10 border border-red-500/25 rounded-xl px-4 py-2.5'>{loginError}</p>
                    )}
                    <button
                        onClick={googleLogin}
                        disabled={signingIn}
                        className='mt-8 w-full max-w-sm flex items-center justify-center gap-3 py-[12px] rounded-xl text-sm font-semibold text-black/90 bg-white hover:bg-gray-100 hover:shadow-[0_8px_30px_rgba(255,255,255,0.15)] active:scale-[0.98] transition-all duration-150 cursor-pointer border-none disabled:opacity-60'
                    >
                        <FcGoogle size={18} />
                        {signingIn ? "Signing in…" : "Continue With Google"}
                    </button>
                    <p className='mt-4 text-[11px] text-slate-500'>Secure sign-in with Google · No password stored · Bring your own free API keys</p>

                    <div className='grid grid-cols-3 gap-2.5 mt-8 w-full text-left'>
                        {[
                            { n: "1", t: "Sign in", d: "One-click Google sign-in" },
                            { n: "2", t: "Add free keys", d: "Groq required; others optional" },
                            { n: "3", t: "Create", d: "Chat, PDFs, PPTs, code & images" },
                        ].map((s) => (
                            <div key={s.n} className='rounded-xl border border-white/[0.08] bg-white/[0.03] p-3'>
                                <p className='text-[11px] font-semibold text-indigo-300'>{s.n}. {s.t}</p>
                                <p className='text-[11px] leading-snug text-slate-500 mt-1'>{s.d}</p>
                            </div>
                        ))}
                    </div>
                </motion.div>
            </div>
        )
    }

    return (
        <div className='h-screen  flex bg-[#0d0f14] text-white overflow-hidden'>
            <SideBar />
            <ChatArea />
            <Artifact />
        </div>
    )
}

export default Home
