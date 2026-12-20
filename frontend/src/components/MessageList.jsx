import { useEffect, useRef } from 'react'
import { useSelector } from 'react-redux'
import MessageBubble from './MessageBubble'
import LoadingAnimation from './LoadingAnimation'
import { Code2, FileText, Globe, ImageIcon, MessageSquare, Presentation, Sparkles } from 'lucide-react'
import { agentToneClass } from '../utils/agents'

const SUGGESTIONS = [
    { label: "Write a Netflix clone", prompt: "Build a Netflix clone landing page with a hero section and movie grid", agent: "Coding" },
    { label: "Explain Redis", prompt: "Explain Redis in simple terms with a real-world example", agent: "Chat" },
    { label: "Build a dashboard", prompt: "Build a modern analytics dashboard page with stat cards and charts", agent: "Coding" },
]

const CAPABILITIES = [
    { icon: MessageSquare, label: "Chat", desc: "Answers, ideas & explanations", agent: "Chat", prompt: "Help me with " },
    { icon: Globe, label: "Search", desc: "Live answers from the web", agent: "Search", prompt: "Search the web for the latest news about " },
    { icon: Code2, label: "Coding", desc: "Build & explain projects", agent: "Coding", prompt: "Build a " },
    { icon: FileText, label: "PDF", desc: "Create PDFs, or ask about one you attach", agent: "PDF", prompt: "Create a PDF about " },
    { icon: Presentation, label: "PPT", desc: "Presentations in seconds", agent: "PPT", prompt: "Create a presentation about " },
    { icon: ImageIcon, label: "Vision", desc: "Generate images from a sentence", agent: "Vision", prompt: "Generate an image of " },
]

const insertPrompt = (prompt, agent) => {
    window.dispatchEvent(new CustomEvent("cortex:prompt", { detail: { prompt, agent } }))
}

function MessageList() {
    const {selectedConversation}=useSelector(state=>state.conversation)
    const {messages,isLoading}=useSelector(state=>state.message)
    const bottemRef=useRef(null)

   useEffect(()=>{
       requestAnimationFrame(()=>{
        bottemRef?.current?.scrollIntoView({
          behavior:"smooth",
          block:"end"
        })
       })
   },[messages?.length,isLoading])


  return (
    <div className='flex-1 overflow-y-auto px-6 py-6 space-y-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>

      {messages.length==0 || !selectedConversation ?(
        <div className='h-full flex flex-col items-center justify-center gap-5 text-center px-2 py-8 overflow-y-auto'>
           <div className='flex items-center justify-center w-12 h-12 rounded-2xl bg-brand-solid shadow-[var(--shadow-brand)] shrink-0'>
               <Sparkles size={22} className="text-white" />
           </div>
           <div className='flex flex-col gap-1.5'>
               <h1 className='text-[22px] font-semibold text-ink tracking-tight'>How can I help you today?</h1>
               <p className='text-[13px] text-ink-soft leading-relaxed'>Ask anything below — or pick a capability to get started.</p>
           </div>
           <div className='flex flex-wrap justify-center gap-2'>
            {SUGGESTIONS.map((s)=>(
              <button key={s.label} type='button' onClick={() => insertPrompt(s.prompt, s.agent)} className='text-[12px] text-ink-soft bg-surface border border-line px-3.5 py-1.5 rounded-full hover:bg-hover hover:border-brand/30 hover:text-ink active:scale-[0.97] transition-all duration-150 cursor-pointer'>
                {s.label}
              </button>
            ))}
           </div>
           <div className='grid grid-cols-2 md:grid-cols-3 gap-2.5 w-full max-w-2xl mt-1'>
            {CAPABILITIES.map((c) => {
              const Icon = c.icon
              return (
                <button key={c.label} type='button' onClick={() => insertPrompt(c.prompt, c.agent)} className={`agent-tone ${agentToneClass(c.agent)} agent-hover flex items-start gap-3 rounded-xl border border-line bg-surface p-3.5 text-left active:scale-[0.98] transition-all duration-150 cursor-pointer`}>
                  <span className='agent-icon flex items-center justify-center w-8 h-8 rounded-lg shrink-0'>
                    <Icon size={15} />
                  </span>
                  <span className='min-w-0'>
                    <span className='block text-[13px] font-medium text-ink'>{c.label}</span>
                    <span className='block text-[11px] leading-snug text-ink-soft mt-0.5'>{c.desc}</span>
                  </span>
                </button>
              )
            })}
           </div>
        </div>
      ):
      <div className='space-y-7 w-full max-w-[820px] mx-auto'>

        {messages?.map((msg,i)=>(
            <div key={msg?._id || i}>
               <MessageBubble role={msg?.role} content={msg?.content} images={msg.images || []} />
            </div>
        ))}

        {isLoading && <LoadingAnimation/>}

      </div>
      }
      <div ref={bottemRef}/>
    </div>
  )
}

export default MessageList
