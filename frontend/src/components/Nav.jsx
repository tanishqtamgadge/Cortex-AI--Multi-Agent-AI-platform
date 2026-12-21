import { MessageSquare, Settings } from 'lucide-react'
import { useSelector } from 'react-redux'

const openSettings = () => window.dispatchEvent(new CustomEvent("cortex:open-settings"))

function Nav() {
  const { selectedConversation } = useSelector(state => state.conversation)
  const { messages } = useSelector(state => state.message)

  if (!selectedConversation) {
    return (
      <div className='absolute top-4 right-4 md:right-6 z-20'>
        <button
          type='button'
          aria-label='API key settings'
          title='API key settings'
          onClick={openSettings}
          className='flex items-center justify-center w-9 h-9 rounded-xl border border-line bg-surface text-ink-soft hover:text-ink hover:bg-hover shadow-[var(--shadow-card)] cursor-pointer transition-colors duration-150'
        >
          <Settings size={16} />
        </button>
      </div>
    )
  }

  return (
    <div className='sticky top-0 z-20 h-14 flex items-center gap-2.5 px-4 md:px-5 border-b border-line bg-canvas/85 backdrop-blur-md shrink-0'>
      <div className='flex items-center justify-center w-7 h-7 rounded-lg bg-brand-soft border border-brand/15 shrink-0'>
        <MessageSquare size={13} className='text-brand-ink' />
      </div>
      <div className='flex-1 min-w-0 truncate text-[14px] font-semibold text-ink tracking-tight'>
        {selectedConversation?.title || "New Chat"}
      </div>
      <div className='hidden sm:block shrink-0 text-[10px] font-medium text-ink-soft bg-input border border-line px-2 py-0.5 rounded-full'>
        {messages?.length} {messages?.length === 1 ? 'Message' : 'Messages'}
      </div>
      <button
        type='button'
        aria-label='API key settings'
        title='API key settings'
        onClick={openSettings}
        className='flex items-center justify-center w-8 h-8 rounded-xl border-none bg-transparent text-ink-muted hover:text-ink hover:bg-hover cursor-pointer transition-colors duration-150 shrink-0'
      >
        <Settings size={15} />
      </button>
    </div>
  )
}

export default Nav
