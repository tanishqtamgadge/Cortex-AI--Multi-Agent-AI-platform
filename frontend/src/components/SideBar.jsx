import { Coins, LogOut, Menu, MessageSquare, PanelLeftIcon, PanelRight, PenSquare, Plus, Settings, Sparkles, Trash2, User, X } from "lucide-react"
import { useState } from 'react'
import { useEffect } from 'react'
import { getConversations } from '../features/getConversations'
import { useDispatch, useSelector } from 'react-redux'
import { removeConversation, setConversations, setSelectedConversation } from '../redux/conversationSlice'
import logOut from '../features/logOut'
import { setUserdata } from '../redux/userSlice'
import { deleteConversation } from '../features/deleteConversation'
import ApiKeySettings from './ApiKeySettings'
import CreditsPopup from './CreditsPopup'
import ApiKeyOnboarding from './ApiKeyOnboarding'
import { onboardingDismissedKey } from '../utils/onboarding'
import { getApiKeyStatus } from '../features/apiKeySettings'
import { setArtifacts, setMessages } from '../redux/messageSlice'
import { AnimatePresence, motion } from 'motion/react'
function SideBar() {
    const [collapsed, setCollapsed] = useState(false)
    const dispatch = useDispatch()
    const [imageError, setImageError] = useState(false)
    const { conversations, selectedConversation } = useSelector(state => state.conversation)
    const { userData } = useSelector(state => state.user)
    const [mobileOpen,setMobileOpen]=useState(false)
    const [deleteTarget, setDeleteTarget] = useState(null)
    const [deleting, setDeleting] = useState(false)
    const [deleteError, setDeleteError] = useState("")
    const [settingsOpen, setSettingsOpen] = useState(false)
    const [creditsOpen, setCreditsOpen] = useState(false)
    const [onboardingOpen, setOnboardingOpen] = useState(false)
    const sidebarTotal = Math.max(1, userData?.totalCredits ?? 1)
    const sidebarUsed = userData?.usedCredits ?? Math.max(0, sidebarTotal - (userData?.credits ?? 0))
    const sidebarUsedPercent = userData?.usedPercent ?? (sidebarUsed / sidebarTotal) * 100
    useEffect(() => {
        const getConv = async () => {
            const data = await getConversations()
            dispatch(setConversations(data))
        }
        getConv()
    }, [userData?._id, dispatch])

    // First-run setup: prompt for the required Groq key until it is saved
    // (or the user dismisses it for this browser/account).
    useEffect(() => {
        if (!userData?._id) return
        let dismissed = false
        try { dismissed = localStorage.getItem(onboardingDismissedKey(userData._id)) === "1" } catch { /* storage unavailable */ }
        if (dismissed) return
        getApiKeyStatus().then((data) => {
            if (data && !data.groq?.set) setOnboardingOpen(true)
        })
    }, [userData?._id])

    const dismissOnboarding = () => {
        setOnboardingOpen(false)
        try { localStorage.setItem(onboardingDismissedKey(userData?._id), "1") } catch { /* storage unavailable */ }
    }

    const confirmDelete = async () => {
        if (!deleteTarget || deleting) return
        setDeleting(true)
        setDeleteError("")
        const data = await deleteConversation(deleteTarget._id)
        setDeleting(false)
        if (!data) {
            setDeleteError("Could not delete this chat. Please try again.")
            return
        }
        const wasSelected = selectedConversation?._id === deleteTarget._id
        dispatch(removeConversation(deleteTarget._id))
        if (wasSelected) {
            dispatch(setSelectedConversation(null))
            dispatch(setMessages([]))
            dispatch(setArtifacts([]))
        }
        setDeleteTarget(null)
    }



    if (collapsed) {
        return (
            <div className='hidden lg:flex flex-col items-center w-[56px] h-screen bg-sidebar border-r border-line py-4 gap-1 shrink-0'>
                <button className='flex items-center justify-center w-9 h-9 rounded-xl text-ink-muted hover:text-ink hover:bg-hover transition-colors duration-150 bg-transparent border-none cursor-pointer mb-1'
                    onClick={() => setCollapsed(false)}
                >
                    <PanelRight />
                </button>

                <button
                    className='flex items-center justify-center w-9 h-9 rounded-xl text-ink-muted hover:text-ink hover:bg-hover transition-colors duration-150 bg-transparent border-none cursor-pointer '
                    onClick={()=>dispatch(setSelectedConversation(null))}
                >
                    <Plus size={17} />
                </button>

                <div className='flex-1 overflow-y-auto px-2.5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pt-5'>
                    {conversations.map((conv, i) => {
                        const isActive = selectedConversation?._id == conv?._id
                        return (
                            <div
                                key={conv?._id || i}
                                onClick={() => dispatch(setSelectedConversation(conv))}
                                className={`group flex items-center gap-2.5 cursor-pointer mb-0.5 px-3 py-2.5 rounded-[10px] border transition-colors duration-150
                ${isActive ? "bg-brand-soft border-brand/25"
                                        : "bg-transparent border-transparent hover:bg-hover"}`}>
                                <div className={`flex items-center justify-center shrink-0 w-[20px] h-[20px] rounded-lg transition-colors duration-150
                ${isActive ? "bg-brand/15 text-brand-ink" : "bg-input text-ink-muted"}`}>
                                    <MessageSquare size={13} />
                                </div>
                               

                            </div>
                        )
                    })}

                </div>

<div className='relative shrink-0'>
                                {
                                    (userData?.avatar && !imageError)
                                        ?
                                        <img
                                            className='w-9 h-9 rounded-[10px] object-cover border-2 border-brand/25'
                                            src={userData?.avatar}
                                            alt={"image"}
                                            onError={() => setImageError(true)} />
                                        :
                                        <div className='w-9 h-9 rounded-[10px] bg-hover flex items-center justify-center'>
                                            <User size={15} className="text-ink-soft" />
                                        </div>

                                }

                            </div>
                

            </div>
        )
    }


    return (
        <>
         
       <button className='lg:hidden fixed top-3.5 left-4 z-50 flex items-center justify-center w-8 h-8 rounded-lg bg-surface border border-line text-ink-soft hover:text-ink transition-colors duration-150 cursor-pointer' onClick={()=>setMobileOpen(true)}>
            <Menu size={14}/>
         </button>

         {mobileOpen && <div onClick={()=>setMobileOpen(false)} className='lg:hidden fixed inset-0 z-40 bg-[var(--overlay)] backdrop-blur-sm'/>}
  


        <div className={` fixed lg:static inset-y-0 left-0 z-50
        w-[270px] h-screen shrink-0
        bg-sidebar border-r border-line
        transition-transform duration-250
        ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
`}
      >

            

            <div className='flex flex-col h-full'>
                <div className='flex items-center gap-2.5 px-4 py-4 border-b border-line'>
                    <div className='hidden lg:flex items-center justify-center w-7 h-7 rounded-lg text-ink-muted hover:text-ink hover:bg-hover transition-colors duration-150 bg-transparent border-none cursor-pointer'
                        onClick={() => setCollapsed(true)}
                    >
                        <PanelLeftIcon />
                    </div>

                    <button  onClick={() => setMobileOpen(false)}
          className="lg:hidden flex items-center justify-center w-7 h-7 rounded-lg text-ink-muted hover:text-ink hover:bg-hover transition-colors duration-150 bg-transparent border-none cursor-pointer"
>
                        <X/>
                    </button>
                    <div className='flex items-center justify-center w-7 h-7 rounded-lg bg-brand-solid shadow-[var(--shadow-brand)] shrink-0'>
                        <Sparkles size={15} className="text-white" />
                    </div>
                    <span className='text-[16px] font-semibold text-ink tracking-tight flex-1'>
                        CortexAI
                    </span>
                    <span className='text-[10px] font-medium text-brand-ink bg-brand-soft border border-brand/20 px-2 py-0.5 rounded-full tracking-wide'>{userData?.plan ? userData.plan.charAt(0).toUpperCase() + userData.plan.slice(1) : "Free"}</span>
                    <button className='flex items-center justify-center w-7 h-7 rounded-lg text-ink-muted hover:text-ink hover:bg-hover transition-colors duration-150 bg-transparent border-none cursor-pointer'
                        onClick={()=>dispatch(setSelectedConversation(null))}>
                        <PenSquare size={14} />
                    </button>
                </div>

                <div className='px-4 pt-4 pb-1'>
                    <button className='w-full flex items-center justify-center gap-2 text-sm font-medium text-white bg-brand-solid rounded-xl py-[10px] border-none cursor-pointer hover:bg-brand-solid/90 active:scale-[0.99] shadow-[var(--shadow-brand)] transition-all duration-150'
                        onClick={()=>dispatch(setSelectedConversation(null))}
                    >
                        <Plus size={15} />
                        New Chat
                    </button>
                </div>

                {conversations.length == 0
                    ?
                    <div className='px-5 pt-4 pb-1.5 text-[10.5px] font-semibold uppercase tracking-widest text-ink-soft'>
                        No Recent Conversations
                    </div>
                    :
                    (
                        <div className='px-5 pt-4 pb-1.5 text-[10.5px] font-semibold uppercase tracking-widest text-ink-soft'>
                            Recents
                        </div>
                    )}


                <div className='flex-1 overflow-y-auto px-2.5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>
                    {conversations?.map((conv, i) => {
                        const isActive = selectedConversation?._id == conv?._id
                        return (
                            <div
                                key={conv?._id || i}
                                onClick={() => dispatch(setSelectedConversation(conv))}
                                className={`group flex items-center gap-2.5 cursor-pointer mb-0.5 px-3 py-2.5 rounded-[10px] border transition-colors duration-150
                ${isActive ? "bg-brand-soft border-brand/25"
                                        : "bg-transparent border-transparent hover:bg-hover"}`}>
                                <div className={`flex items-center justify-center shrink-0 w-[28px] h-[28px] rounded-lg transition-colors duration-150
                ${isActive ? "bg-brand/15 text-brand-ink" : "bg-input text-ink-muted"}`}>
                                    <MessageSquare size={13} />
                                </div>
                                <span className={`flex-1 min-w-0 text-[13px] font-medium truncate ${isActive ? "text-ink" : "text-ink-soft"}`}>
                                    {conv?.title || "New Chat"}
                                </span>
                                <button
                                    type='button'
                                    aria-label='Delete chat'
                                    title='Delete chat'
                                    onClick={(e) => { e.stopPropagation(); setDeleteError(""); setDeleteTarget(conv) }}
                                    className='shrink-0 flex items-center justify-center w-6 h-6 rounded-md bg-transparent border-none text-ink-muted hover:text-bad hover:bg-bad/10 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 focus:opacity-100 transition-all duration-150 cursor-pointer'
                                >
                                    <Trash2 size={13} />
                                </button>

                            </div>
                        )
                    })}

                </div>

                <div className='mx-2.5 h-px bg-line' />
                <div className='px-3.5 py-3.5'>
                    {userData ? (
                        <div className='flex items-center gap-2.5 cursor-pointer rounded-xl px-3 py-2.5 hover:bg-hover transition-colors duration-150'>
                            <div className='relative shrink-0'>
                                {
                                    (userData?.avatar && !imageError)
                                        ?
                                        <img
                                            className='w-9 h-9 rounded-[10px] object-cover border-2 border-brand/25'
                                            src={userData?.avatar}
                                            alt={"image"}
                                            onError={() => setImageError(true)} />
                                        :
                                        <div className='w-9 h-9 rounded-[10px] bg-hover flex items-center justify-center'>
                                            <User size={15} className="text-ink-soft" />
                                        </div>

                                }

                            </div>
                            <div className='flex-1 min-w-0'>
                                <p className='text-[13.5px] font-semibold text-ink truncate'>{userData?.name || "user"}</p>
                                <button
                                    type='button'
                                    onClick={() => setCreditsOpen(true)}
                                    title='View credits used per API key'
                                    aria-label='View credits used per API key'
                                    className='block w-full text-left bg-transparent border-none p-0 cursor-pointer'
                                >
                                    <p className='text-[11px] text-ink-soft mt-px flex items-center gap-1'>
                                        <Coins size={11} className="text-coin shrink-0" />
                                        <span className='truncate'>{`${(userData?.credits ?? 0).toLocaleString()} / ${(userData?.totalCredits ?? 0).toLocaleString()} credits · ${sidebarUsedPercent >= 10 ? sidebarUsedPercent.toFixed(1) : sidebarUsedPercent.toFixed(2)}% used`}</span>
                                    </p>
                                    <div className='h-1 rounded-full bg-line mt-1.5 overflow-hidden'>
                                        <div className='h-full rounded-full bg-brand transition-all duration-500' style={{ width: `${Math.min(100, Math.max(0, sidebarUsedPercent))}%` }} />
                                    </div>
                                </button>
                            </div>
                            <div className='flex gap-1'>
                                <button
                                    type='button'
                                    aria-label='API key settings'
                                    title='API key settings'
                                    onClick={() => setSettingsOpen(true)}
                                    className='flex items-center justify-center w-7 h-7 rounded-[7px] border-none bg-transparent text-ink-muted cursor-pointer hover:bg-hover hover:text-ink transition-all duration-150'
                                >
                                    <Settings size={16} />
                                </button>
                                <button className='flex items-center justify-center w-7 h-7 rounded-[7px] border-none bg-transparent text-ink-muted cursor-pointer hover:bg-hover hover:text-ink transition-all duration-150'
                                    onClick={async () => {
                                        await logOut();
                                        dispatch(setUserdata(null))
                                        dispatch(setConversations([]))
                                        dispatch(setSelectedConversation(null))
                                        dispatch(setMessages([]))
                                        dispatch(setArtifacts([]))
                                    }}
                                >
                                    <LogOut size={16} />
                                </button>
                            </div>
                        </div>)
                        :
                        <button className='w-full flex items-center justify-center gap-2 text-sm font-medium text-ink bg-input border border-line rounded-xl py-[11px] cursor-pointer hover:bg-hover transition-colors duration-150'>
                            Login
                        </button>}
                </div>
            </div>

        </div>

        <AnimatePresence>
            {deleteTarget && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    onClick={() => !deleting && setDeleteTarget(null)}
                    className='fixed inset-0 z-[70] bg-[var(--overlay-strong)] backdrop-blur-sm flex items-center justify-center px-4'
                >
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 8 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        onClick={(e) => e.stopPropagation()}
                        className='w-full max-w-[360px] rounded-2xl border border-line bg-surface p-5 shadow-[var(--shadow-pop)]'
                    >
                        <div className='flex items-start gap-3'>
                            <div className='flex items-center justify-center w-10 h-10 rounded-xl bg-bad/10 border border-bad/25 shrink-0'>
                                <Trash2 size={17} className="text-bad" />
                            </div>
                            <div className='min-w-0'>
                                <h3 className='text-[15px] font-semibold text-ink'>Delete this chat permanently?</h3>
                                <p className='text-[12px] leading-relaxed text-ink-soft mt-1'>
                                    “{deleteTarget?.title || "New Chat"}” and all its messages will be permanently deleted from the database. This cannot be undone.
                                </p>
                            </div>
                        </div>
                        {deleteError && (
                            <p className='mt-3 text-[12px] text-bad bg-bad/10 border border-bad/20 rounded-lg px-3 py-2'>{deleteError}</p>
                        )}
                        <div className='flex gap-2 mt-5'>
                            <button
                                type='button'
                                disabled={deleting}
                                onClick={() => setDeleteTarget(null)}
                                className='flex-1 py-2 rounded-xl text-[13px] font-medium text-ink-soft bg-input border border-line hover:bg-hover disabled:opacity-50 transition-all duration-150 cursor-pointer'
                            >
                                Cancel
                            </button>
                            <button
                                type='button'
                                disabled={deleting}
                                onClick={confirmDelete}
                                className='flex-1 py-2 rounded-xl text-[13px] font-medium text-white bg-bad-solid hover:bg-bad-solid/90 disabled:opacity-60 active:scale-[0.98] border-none transition-all duration-150 cursor-pointer'
                            >
                                {deleting ? "Deleting..." : "Delete Permanently"}
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>

        <ApiKeySettings open={settingsOpen} onClose={() => setSettingsOpen(false)} />
        <CreditsPopup open={creditsOpen} onClose={() => setCreditsOpen(false)} />
        <ApiKeyOnboarding open={onboardingOpen} onClose={dismissOnboarding} />

        </>
    )




}

export default SideBar
