import React, { useEffect, useRef } from 'react'
import { useSelector } from 'react-redux'
import MessageBubble from './MessageBubble'
import LoadingAnimation from './LoadingAnimation'
import { Code2, FileText, Globe, ImageIcon, MessageSquare, Presentation, Sparkles } from 'lucide-react'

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
           <div className='flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-600 to-fuchsia-500 shadow-[0_0_36px_rgba(99,102,241,0.45)] shrink-0'>
               <Sparkles size={22} className="text-white" />
           </div>
           <div className='flex flex-col gap-1.5'>
               <h1 className='text-[22px] font-semibold text-slate-100 tracking-tight'>How can I help you today?</h1>
               <p className='text-[13px] text-slate-500 leading-relaxed'>Ask anything below — or pick a capability to get started.</p>
           </div>
           <div className='flex flex-wrap justify-center gap-2'>
            {SUGGESTIONS.map((s)=>(
              <button key={s.label} type='button' onClick={() => insertPrompt(s.prompt, s.agent)} className='text-[12px] text-slate-400 bg-white/[0.04] border border-white/[0.07] px-3.5 py-1.5 rounded-full hover:bg-indigo-500/15 hover:border-indigo-400/40 hover:text-slate-100 active:scale-[0.97] transition-all duration-150 cursor-pointer'>
                {s.label}
              </button>
            ))}
           </div>
           <div className='grid grid-cols-2 md:grid-cols-3 gap-2.5 w-full max-w-2xl mt-1'>
            {CAPABILITIES.map((c) => {
              const Icon = c.icon
              return (
                <button key={c.label} type='button' onClick={() => insertPrompt(c.prompt, c.agent)} className='flex items-start gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3.5 text-left hover:border-indigo-400/40 hover:bg-indigo-500/[0.07] active:scale-[0.98] transition-all duration-150 cursor-pointer'>
                  <span className='flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 shrink-0'>
                    <Icon size={15} className="text-indigo-400" />
                  </span>
                  <span className='min-w-0'>
                    <span className='block text-[13px] font-medium text-slate-200'>{c.label}</span>
                    <span className='block text-[11px] leading-snug text-slate-500 mt-0.5'>{c.desc}</span>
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
