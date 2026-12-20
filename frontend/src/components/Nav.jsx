import { MessageSquare } from 'lucide-react'
import { useSelector } from 'react-redux'

function Nav() {
const {selectedConversation}=useSelector(state=>state.conversation)
const {messages}=useSelector(state=>state.message)
  return (
<>
    {selectedConversation &&   <div className='h-14 flex items-center gap-2.5  px-5 border-b border-line bg-canvas/80 backdrop-blur-sm'>
      <div className='flex items-center justify-center w-7 h-7 rounded-lg bg-brand-soft border border-brand/15'>
        <MessageSquare size={13} className="text-brand-ink"/>
      </div>
      <div className='text-[14px] font-semibold text-ink tracking-tight'>
{selectedConversation?.title || "New Chat"}
      </div>
      <div className='text-[10px] font-medium text-ink-soft bg-input border border-line px-2 py-0.5 rounded-full'>
        {messages?.length} Messages
      </div>
    </div>}
  </>
  )
}

export default Nav
