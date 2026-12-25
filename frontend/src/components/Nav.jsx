import { useSelector } from 'react-redux'
import ThemeToggle from './ThemeToggle'
import { BrandLogo } from './Brand'

function Nav() {
  const { selectedConversation } = useSelector(state => state.conversation)
  const { messages } = useSelector(state => state.message)

  const title = selectedConversation?.title || "New chat"
  const messageCount = messages?.length || 0

  return (
    <header className='sticky top-0 z-20 shrink-0 border-b border-line/70 bg-canvas/75 backdrop-blur-xl [background-image:linear-gradient(to_bottom,var(--glow),transparent_140%)]'>
      <div className='flex h-14 items-center gap-3 pl-14 pr-4 md:px-5 lg:pl-5'>
        <BrandLogo size={26} className='shrink-0' />
        <div className='flex min-w-0 flex-1 items-center gap-2.5'>
          <span
            aria-hidden='true'
            className='h-1.5 w-1.5 shrink-0 rounded-full bg-brand shadow-[var(--shadow-brand)]'
          />
          <h2 className='min-w-0 truncate text-[15px] font-medium tracking-tight text-ink'>
            {title}
          </h2>
          {messageCount > 0 && (
            <span className='hidden shrink-0 font-mono text-[10.5px] text-ink-muted sm:block'>
              {messageCount} {messageCount === 1 ? 'message' : 'messages'}
            </span>
          )}
        </div>
        <span className='hidden shrink-0 font-mono text-[10.5px] text-ink-muted md:block'>
          CortexAI workspace
        </span>
        <ThemeToggle className='h-8 w-8 shrink-0 shadow-none' />
      </div>
    </header>
  )
}

export default Nav
