import { LogOut, Menu, MessageSquare, PanelLeftIcon, Plus, Search, Settings, Trash2, X } from "lucide-react"
import { useState, useEffect } from 'react'
import { getConversations } from '../features/getConversations'
import { useDispatch, useSelector } from 'react-redux'
import { removeConversation, setConversations, setSelectedConversation } from '../redux/conversationSlice'
import logOut from '../features/logOut'
import { setUserdata } from '../redux/userSlice'
import { deleteConversation } from '../features/deleteConversation'
import ApiKeySettings from './ApiKeySettings'
import CreditsPopup from './CreditsPopup'
import ApiKeyOnboarding from './ApiKeyOnboarding'
import { BrandLogo } from './Brand'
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
    const [mobileOpen, setMobileOpen] = useState(false)
    const [query, setQuery] = useState("")
    const [deleteTarget, setDeleteTarget] = useState(null)
    const [deleting, setDeleting] = useState(false)
    const [deleteError, setDeleteError] = useState("")
    const [settingsOpen, setSettingsOpen] = useState(false)
    const [creditsOpen, setCreditsOpen] = useState(false)
    const [onboardingOpen, setOnboardingOpen] = useState(false)

    const sidebarTotal = Math.max(1, userData?.totalCredits ?? 1)
    const sidebarUsed = userData?.usedCredits ?? Math.max(0, sidebarTotal - (userData?.credits ?? 0))
    const rawUsedPercent = Number(userData?.usedPercent ?? (sidebarUsed / sidebarTotal) * 100)
    const sidebarUsedPercent = Math.min(100, Math.max(0, Number.isFinite(rawUsedPercent) ? rawUsedPercent : 0))
    const sidebarUsedPercentLabel = `${sidebarUsedPercent >= 10 ? sidebarUsedPercent.toFixed(1) : sidebarUsedPercent.toFixed(2)}%`
    const normalizedQuery = query.trim().toLowerCase()
    const visibleConversations = normalizedQuery
        ? conversations.filter((conv) => (conv?.title || "New Chat").toLowerCase().includes(normalizedQuery))
        : conversations
    const planLabel = userData?.plan ? userData.plan.charAt(0).toUpperCase() + userData.plan.slice(1) : "Free"
    const initial = (userData?.name || "U").trim().charAt(0).toUpperCase() || "U"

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

    // Top-bar shortcuts in the chat workspace ask the sidebar to open the
    // settings / credits modals.
    useEffect(() => {
        const openSettings = () => { setCollapsed(false); setSettingsOpen(true) }
        const openCredits = () => { setCollapsed(false); setCreditsOpen(true) }
        window.addEventListener("cortex:open-settings", openSettings)
        window.addEventListener("cortex:open-credits", openCredits)
        return () => {
            window.removeEventListener("cortex:open-settings", openSettings)
            window.removeEventListener("cortex:open-credits", openCredits)
        }
    }, [])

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

    const startNewChat = () => {
        dispatch(setSelectedConversation(null))
        dispatch(setMessages([]))
        dispatch(setArtifacts([]))
        setMobileOpen(false)
    }

    const logout = async () => {
        await logOut();
        dispatch(setUserdata(null))
        dispatch(setConversations([]))
        dispatch(setSelectedConversation(null))
        dispatch(setMessages([]))
        dispatch(setArtifacts([]))
    }

    if (collapsed) {
        return (
            <aside className='hidden lg:flex flex-col items-center w-[60px] h-screen bg-sidebar border-r border-line py-3.5 gap-1.5 shrink-0 [background-image:radial-gradient(80%_35%_at_50%_0%,var(--glow),transparent_70%)]'>
                <button
                    type='button'
                    aria-label='Expand sidebar'
                    title='Expand sidebar'
                    className='flex items-center justify-center border-none bg-transparent p-0 cursor-pointer'
                    onClick={() => setCollapsed(false)}
                >
                    <BrandLogo size={34} />
                </button>

                <button
                    type='button'
                    aria-label='New chat'
                    title='New chat'
                    className='flex items-center justify-center w-9 h-9 rounded-xl text-white bg-gradient-to-b from-brand-2 to-brand-solid shadow-[var(--shadow-brand)] transition-[filter,transform] duration-150 hover:brightness-[1.06] active:translate-y-px border-none cursor-pointer mt-1'
                    onClick={startNewChat}
                >
                    <Plus size={17} />
                </button>

                <div className='w-7 h-px bg-line my-1' />

                <div className='flex-1 w-full flex flex-col items-center gap-1.5 overflow-y-auto px-2 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>
                    {conversations.map((conv, i) => {
                        const isActive = selectedConversation?._id == conv?._id
                        return (
                            <button
                                key={conv?._id || i}
                                type='button'
                                title={conv?.title || "New Chat"}
                                aria-label={conv?.title || "New Chat"}
                                onClick={() => dispatch(setSelectedConversation(conv))}
                                className={`flex items-center justify-center w-9 h-9 rounded-xl border transition-colors duration-150 cursor-pointer shrink-0 ${
                                    isActive
                                        ? "bg-brand-soft border-brand/20 text-brand-ink shadow-[var(--shadow-card)]"
                                        : "bg-transparent border-transparent text-ink-muted hover:bg-hover hover:text-ink"
                                }`}
                            >
                                <MessageSquare size={15} />
                            </button>
                        )
                    })}
                </div>

                <div className='shrink-0'>
                    {(userData?.avatar && !imageError)
                        ? (
                            <img
                                className='w-9 h-9 rounded-full object-cover border border-line'
                                src={userData?.avatar}
                                alt={userData?.name || "Profile"}
                                onError={() => setImageError(true)} />
                        )
                        : (
                            <div className='w-9 h-9 rounded-full bg-brand-soft border border-brand/15 flex items-center justify-center text-[12px] font-semibold text-brand-ink'>
                                {initial}
                            </div>
                        )}
                </div>
            </aside>
        )
    }

    return (
        <>
            <button
                type='button'
                aria-label='Open sidebar'
                className='lg:hidden fixed top-3.5 left-4 z-50 flex items-center justify-center w-8 h-8 rounded-xl bg-surface border border-line text-ink-soft shadow-[var(--shadow-card)] hover:text-ink transition-colors duration-150 cursor-pointer'
                onClick={() => setMobileOpen(true)}
            >
                <Menu size={15} />
            </button>

            {mobileOpen && (
                <div
                    onClick={() => setMobileOpen(false)}
                    className='lg:hidden fixed inset-0 z-40 bg-[var(--overlay)] backdrop-blur-sm'
                />
            )}

            <aside className={`fixed lg:static inset-y-0 left-0 z-50 w-[272px] h-screen shrink-0 bg-sidebar border-r border-line transition-transform duration-200 [background-image:radial-gradient(80%_35%_at_50%_0%,var(--glow),transparent_70%)] ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}>
                <div className='flex flex-col h-full'>
                    <div className='flex items-center gap-2.5 px-4 pt-4 pb-3'>
                        <BrandLogo size={32} />
                        <span className='font-serif text-[19px] font-medium text-ink tracking-tight flex-1 truncate'>
                            CortexAI
                        </span>
                        <span className='rounded-full border border-brand/20 bg-brand-soft/70 px-2 py-0.5 font-mono text-[10px] text-brand-ink shrink-0'>
                            {planLabel}
                        </span>
                        <button
                            type='button'
                            aria-label='Collapse sidebar'
                            title='Collapse sidebar'
                            className='hidden lg:flex items-center justify-center w-7 h-7 rounded-lg text-ink-muted hover:text-ink hover:bg-hover transition-colors duration-150 bg-transparent border-none cursor-pointer shrink-0'
                            onClick={() => setCollapsed(true)}
                        >
                            <PanelLeftIcon size={16} />
                        </button>
                        <button
                            type='button'
                            aria-label='Close sidebar'
                            onClick={() => setMobileOpen(false)}
                            className='lg:hidden flex items-center justify-center w-7 h-7 rounded-lg text-ink-muted hover:text-ink hover:bg-hover transition-colors duration-150 bg-transparent border-none cursor-pointer shrink-0'
                        >
                            <X size={16} />
                        </button>
                    </div>

                    <div className='px-3.5 pt-1'>
                        <button
                            type='button'
                            onClick={startNewChat}
                            className='w-full flex items-center justify-center gap-2 text-[13px] font-semibold text-white bg-gradient-to-b from-brand-2 to-brand-solid rounded-xl h-10 border-none cursor-pointer shadow-[var(--shadow-brand)] transition-[filter,transform] duration-150 hover:brightness-[1.06] active:translate-y-px'
                        >
                            <Plus size={15} />
                            New Chat
                        </button>
                    </div>

                    <div className='px-3.5 mt-3'>
                        <div className='relative'>
                            <Search size={14} className='absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none' />
                            <input
                                type='text'
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder='Search chats'
                                aria-label='Search chats'
                                className='w-full h-10 rounded-xl bg-surface/70 border border-line pl-9 pr-8 text-[12.5px] text-ink placeholder:text-ink-muted shadow-[var(--shadow-card)] outline-none backdrop-blur transition-[border-color,box-shadow] duration-150 focus:border-brand/50 focus:ring-[3px] focus:ring-brand/15'
                            />
                            {query && (
                                <button
                                    type='button'
                                    aria-label='Clear search'
                                    title='Clear search'
                                    onClick={() => setQuery("")}
                                    className='absolute right-1.5 top-1/2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md border-none bg-transparent text-ink-muted transition-colors hover:bg-hover hover:text-ink'
                                >
                                    <X size={13} />
                                </button>
                            )}
                        </div>
                    </div>

                    <div className='flex items-center justify-between px-4 pt-5 pb-1.5'>
                        <span className='font-mono text-[10.5px] text-ink-muted'>
                            Recent
                        </span>
                        {conversations.length > 0 && (
                            <span className='font-mono text-[10.5px] text-ink-muted'>
                                {visibleConversations.length}
                            </span>
                        )}
                    </div>

                    <div className='flex-1 overflow-y-auto px-2.5 pb-2 space-y-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>
                        {conversations.length === 0 && (
                            <p className='px-2.5 py-3 text-[12px] leading-relaxed text-ink-muted'>
                                Start a new chat to see it here.
                            </p>
                        )}
                        {conversations.length > 0 && visibleConversations.length === 0 && (
                            <p className='px-2.5 py-3 text-[12px] leading-relaxed text-ink-muted'>
                                No chats match your search.
                            </p>
                        )}
                        {visibleConversations.map((conv, i) => {
                            const isActive = selectedConversation?._id == conv?._id
                            return (
                                <div
                                    key={conv?._id || i}
                                    onClick={() => dispatch(setSelectedConversation(conv))}
                                    className={`group relative flex items-center gap-2.5 cursor-pointer px-2.5 py-2 rounded-xl border transition-colors duration-150 ${
                                        isActive
                                            ? "bg-brand-soft border-brand/15 shadow-[var(--shadow-card)]"
                                            : "bg-transparent border-transparent hover:bg-hover"
                                    }`}
                                >
                                    {isActive && (
                                        <span aria-hidden='true' className='absolute inset-y-2 left-0 w-[3px] rounded-full bg-brand-ink shadow-[var(--shadow-brand)]' />
                                    )}
                                    <div className={`flex items-center justify-center shrink-0 w-7 h-7 rounded-lg transition-colors duration-150 ${
                                        isActive
                                            ? "bg-surface text-brand-ink shadow-[var(--shadow-card)]"
                                            : "bg-input text-ink-muted group-hover:bg-surface group-hover:text-ink-soft group-hover:shadow-[var(--shadow-card)]"
                                    }`}>
                                        <MessageSquare size={13} />
                                    </div>
                                    <span title={conv?.title || "New Chat"} className={`flex-1 min-w-0 text-[12.5px] truncate ${isActive ? "font-semibold text-ink" : "font-medium text-ink-soft"}`}>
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

                    <div className='px-3.5 py-3 border-t border-line'>
                        {userData ? (
                            <div className='flex items-center gap-2.5 rounded-2xl border border-line bg-surface/70 p-2.5 shadow-[var(--shadow-card)] backdrop-blur'>
                                <div className='relative shrink-0'>
                                    {(userData?.avatar && !imageError)
                                        ? (
                                            <img
                                                className='w-9 h-9 rounded-full object-cover border border-brand/25'
                                                src={userData?.avatar}
                                                alt={userData?.name || "Profile"}
                                                onError={() => setImageError(true)} />
                                        )
                                        : (
                                            <div className='w-9 h-9 rounded-full bg-brand-soft border border-brand/15 flex items-center justify-center text-[13px] font-semibold text-brand-ink'>
                                                {initial}
                                            </div>
                                        )}
                                </div>
                                <div className='flex-1 min-w-0'>
                                    <p className='text-[13px] font-semibold text-ink truncate'>{userData?.name || "user"}</p>
                                    <button
                                        type='button'
                                        onClick={() => setCreditsOpen(true)}
                                        title='View credits used per API key'
                                        aria-label='View credits used per API key'
                                        className='block w-full text-left bg-transparent border-none p-0 cursor-pointer'
                                    >
                                        <span className='block text-[10.5px] text-ink-soft mt-0.5 truncate' title='Credits used out of 100%'>
                                            {`${sidebarUsedPercentLabel} used`}
                                        </span>
                                        <span className='block h-1 w-full rounded-full bg-line mt-1 overflow-hidden'>
                                            <span
                                                className='block h-full rounded-full bg-gradient-to-r from-brand-2 to-brand-solid transition-[width] duration-500'
                                                style={{ width: `${Math.min(100, Math.max(0, sidebarUsedPercent))}%` }}
                                            />
                                        </span>
                                    </button>
                                </div>
                                <div className='flex items-center gap-0.5 shrink-0'>
                                    <button
                                        type='button'
                                        aria-label='API key settings'
                                        title='API key settings'
                                        onClick={() => setSettingsOpen(true)}
                                        className='flex items-center justify-center w-7 h-7 rounded-lg border-none bg-transparent text-ink-muted cursor-pointer hover:bg-hover hover:text-ink transition-all duration-150'
                                    >
                                        <Settings size={15} />
                                    </button>
                                    <button
                                        type='button'
                                        aria-label='Log out'
                                        title='Log out'
                                        className='flex items-center justify-center w-7 h-7 rounded-lg border-none bg-transparent text-ink-muted cursor-pointer hover:bg-hover hover:text-ink transition-all duration-150'
                                        onClick={logout}
                                    >
                                        <LogOut size={15} />
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <button
                                type='button'
                                className='w-full flex items-center justify-center gap-2 text-sm font-medium text-ink bg-input border border-line rounded-xl py-2.5 cursor-pointer hover:bg-hover transition-colors duration-150'
                            >
                                Login
                            </button>
                        )}
                    </div>
                </div>
            </aside>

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
                            initial={{ opacity: 0, scale: 0.96, y: 8 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96, y: 8 }}
                            transition={{ duration: 0.2, ease: "easeOut" }}
                            onClick={(e) => e.stopPropagation()}
                            className='w-full max-w-[360px] rounded-2xl border border-line bg-surface p-5 shadow-[var(--shadow-pop)]'
                        >
                            <div className='flex items-start gap-3'>
                                <div className='flex items-center justify-center w-9 h-9 rounded-xl bg-bad/10 shrink-0'>
                                    <Trash2 size={16} className="text-bad" />
                                </div>
                                <div className='min-w-0'>
                                    <h3 className='text-[15px] font-semibold text-ink'>Delete this chat permanently?</h3>
                                    <p className='text-[12px] leading-relaxed text-ink-soft mt-1'>
                                        “{deleteTarget?.title || "New Chat"}” and all its messages will be permanently deleted. This cannot be undone.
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
                                    {deleting ? "Deleting..." : "Delete"}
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
