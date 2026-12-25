import { signInWithPopup } from 'firebase/auth'
import { useEffect, useState } from 'react'
import { auth, googleProvider } from '../../utils/firebase'
import api from '../../utils/axios'
import { FcGoogle } from "react-icons/fc";
import { useDispatch, useSelector } from 'react-redux';
import { setUserdata } from '../redux/userSlice';
import SideBar from '../components/SideBar';
import ChatArea from '../components/ChatArea';
import Artifact from '../components/Artifact';
import ThemeToggle from '../components/ThemeToggle';
import { BrandLogo } from '../components/Brand';
import { Check, Code2, FileText, ImageIcon, Presentation, ShieldCheck, Sparkles } from 'lucide-react'
import { motion } from 'motion/react'

const HIGHLIGHTS = [
    "Multiple AI agents",
    "Use your own API keys",
    "Create, analyze and generate content",
]

function FloatingTile({ children, className = "", delay = 0 }) {
    return (
        <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut", delay }}
            className={`absolute flex items-center justify-center w-14 h-14 rounded-2xl border border-line bg-surface shadow-[var(--shadow-pop)] ${className}`}
        >
            {children}
        </motion.div>
    )
}

function Home() {
    const { userData, authChecked } = useSelector(state => state.user)
    const dispatch = useDispatch()
    const [loginError, setLoginError] = useState("")
    const [signingIn, setSigningIn] = useState(false)
    const showLanding = import.meta.env.PROD && !new URLSearchParams(window.location.search).has('classic')

    useEffect(() => {
        if (showLanding && authChecked && !userData) {
            window.location.replace('/welcome/')
        }
    }, [showLanding, authChecked, userData])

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
            <div className='h-screen flex flex-col items-center justify-center gap-4 bg-canvas text-ink'>
                <div className='animate-pulse'>
                    <BrandLogo size={54} />
                </div>
                <p className='text-sm text-ink-soft tracking-wide'>CortexAI</p>
            </div>
        )
    }

    if (showLanding && !userData) {
        return (
            <div className='h-screen flex flex-col items-center justify-center gap-4 bg-canvas text-ink'>
                <div className='animate-pulse'>
                    <BrandLogo size={54} />
                </div>
                <p className='text-sm text-ink-soft tracking-wide'>Opening CortexAI</p>
            </div>
        )
    }

    if (!userData) {
        return (
            <div className='relative min-h-screen overflow-hidden bg-canvas text-ink'>
                {/* soft ember ambient light */}
                <div className='pointer-events-none absolute inset-0 overflow-hidden'>
                    <div className='absolute -top-64 right-[-12%] w-[640px] h-[640px] rounded-full bg-[var(--glow)] blur-3xl' />
                    <div className='absolute bottom-[-35%] left-[-12%] w-[540px] h-[540px] rounded-full bg-[var(--glow)] blur-3xl opacity-80' />
                </div>

                <header className='relative z-10 mx-auto w-full max-w-6xl flex items-center justify-between px-5 sm:px-8 py-5'>
                    <div className='flex items-center gap-2.5'>
                        <BrandLogo size={32} />
                        <span className='text-[18px] font-bold tracking-tight text-ink'>CortexAI</span>
                    </div>
                    <ThemeToggle />
                </header>

                <main className='relative z-10 mx-auto w-full max-w-6xl px-5 sm:px-8 pt-6 pb-14 lg:pt-10 grid lg:grid-cols-[1.05fr_0.95fr] gap-12 lg:gap-6 items-center'>
                    <motion.section
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, ease: "easeOut" }}
                        className='max-w-[560px]'
                    >
                        <h1 className='font-serif text-[38px] sm:text-[50px] leading-[1.04] font-medium tracking-[-0.015em] text-ink'>
                            Your All-in-One
                            <br />
                            <span className='italic text-brand-ink'>AI Workspace</span>
                        </h1>
                        <p className='mt-5 text-[15px] sm:text-[16px] leading-relaxed text-ink-soft max-w-[440px]'>
                            Chat, search the web, write code, and create documents {'\u2014'} all in one place.
                        </p>

                        <ul className='mt-7 space-y-3'>
                            {HIGHLIGHTS.map((item) => (
                                <li key={item} className='flex items-center gap-3 text-[13.5px] font-medium text-ink'>
                                    <span className='flex items-center justify-center w-5 h-5 rounded-full bg-brand-soft text-brand-ink shrink-0'>
                                        <Check size={12} strokeWidth={3} />
                                    </span>
                                    {item}
                                </li>
                            ))}
                        </ul>

                        {loginError && (
                            <p role='alert' className='mt-5 max-w-[400px] text-[12px] leading-relaxed text-bad bg-bad/10 border border-bad/25 rounded-xl px-4 py-2.5'>{loginError}</p>
                        )}

                        <button
                            onClick={googleLogin}
                            disabled={signingIn}
                            className='mt-8 w-full sm:w-[360px] h-12 rounded-2xl px-2 bg-brand-solid text-white text-[14px] font-semibold shadow-[var(--shadow-brand)] hover:bg-brand-solid/90 active:scale-[0.99] transition-all duration-150 cursor-pointer border-none disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2'
                        >
                            <span className='flex items-center justify-center w-8 h-8 rounded-full bg-white shrink-0'>
                                <FcGoogle size={18} />
                            </span>
                            <span className='flex-1 text-center pr-8'>
                                {signingIn ? "Signing in\u2026" : "Continue with Google"}
                            </span>
                        </button>

                        <p className='mt-4 flex items-center gap-1.5 text-[11.5px] text-ink-soft'>
                            <ShieldCheck size={13} className='text-ok shrink-0' />
                            Secure sign-in {'\u00b7'} No password stored
                        </p>
                    </motion.section>

                    <motion.section
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.5, ease: "easeOut", delay: 0.06 }}
                        aria-hidden='true'
                        className='relative hidden lg:flex items-center justify-center'
                    >
                        <div className='relative w-[390px] h-[400px] flex items-center justify-center'>
                            <div className='absolute w-[330px] h-[330px] rounded-full bg-brand-soft opacity-80 blur-2xl' />
                            <div className='absolute w-[230px] h-[230px] rounded-full bg-brand-2/25 blur-3xl translate-x-14 -translate-y-12' />

                            <motion.div
                                animate={{ y: [0, -6, 0] }}
                                transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                                className='relative w-[306px] h-[214px] -rotate-[7deg] rounded-[26px] border border-line bg-surface shadow-[var(--shadow-pop)] p-5'
                            >
                                <div className='flex items-center gap-1.5'>
                                    <span className='w-2 h-2 rounded-full bg-bad/70' />
                                    <span className='w-2 h-2 rounded-full bg-coin/70' />
                                    <span className='w-2 h-2 rounded-full bg-ok/70' />
                                </div>
                                <div className='mt-5 h-[112px] rounded-2xl bg-brand-soft border border-brand/15 flex items-center justify-center'>
                                    <div className='flex items-center justify-center w-14 h-14 rounded-2xl bg-surface text-brand-ink shadow-[var(--shadow-card)]'>
                                        <Sparkles size={27} />
                                    </div>
                                </div>
                                <div className='mt-4 flex items-center gap-2'>
                                    <span className='h-2 w-24 rounded-full bg-hover' />
                                    <span className='h-2 w-12 rounded-full bg-input' />
                                </div>
                            </motion.div>

                            <FloatingTile delay={0} className='left-1 top-12 text-[color:var(--success)]'>
                                <Code2 size={22} />
                            </FloatingTile>
                            <FloatingTile delay={0.6} className='right-0 top-7 text-[color:var(--error)]'>
                                <FileText size={22} />
                            </FloatingTile>
                            <FloatingTile delay={0.9} className='left-8 bottom-8 text-[color:var(--coin)]'>
                                <Presentation size={22} />
                            </FloatingTile>
                            <FloatingTile delay={0.3} className='right-6 bottom-12 text-brand-ink'>
                                <ImageIcon size={22} />
                            </FloatingTile>
                        </div>
                    </motion.section>
                </main>
            </div>
        )
    }

    return (
        <div className='h-screen flex bg-canvas text-ink overflow-hidden'>
            <SideBar />
            <ChatArea />
            <Artifact />
        </div>
    )
}

export default Home
