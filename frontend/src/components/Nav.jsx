import { MessageSquare } from 'lucide-react'
import { useSelector } from 'react-redux'
import ThemeToggle from './ThemeToggle'

function Nav() {
  const { selectedConversation } = useSelector(state => state.conversation)
  const { messages } = useSelector(state => state.message)

  if (!selectedConversation) {
    return (
      <div className='absolute top-4 right-4 md:right-6 z-20'>
        <ThemeToggle />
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
      <ThemeToggle className='w-8 h-8 shrink-0 shadow-none' />
    </div>
  )
}

export default Nav
