import { Code2, FileText, Globe, ImageIcon, MessageSquare, Mic, MicOff, Paperclip, Presentation, Send, Square, X, Zap } from 'lucide-react'
import React, { useEffect, useState } from 'react'
import sendMessage from '../features/sendMessage'
import { useDispatch, useSelector } from 'react-redux'
import { addMessage, setArtifacts, setIsLoading, setMessages } from '../redux/messageSlice'
import { createConversation } from '../features/createConversation'
import { addConversation, setConvTitle, setSelectedConversation } from '../redux/conversationSlice'
import { updateConversation } from '../features/updateConversation'
import getCurrentUser from '../features/getCurrentUser'
import { setUserdata } from '../redux/userSlice'
import { useRef } from 'react'

const MAX_PROMPT = 20000
const MAX_FILE_BYTES = 10 * 1024 * 1024
const ALLOWED_FILE_TYPES = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp", "image/gif"])

function ChatInput() {
  const [value, setValue] = useState("")
  const [selectedAgent, setSelectedAgent] = useState("Auto")
  const { selectedConversation } = useSelector(state => state.conversation)
  const { messages, isLoading } = useSelector(state => state.message)
  const [selectedFile, setSelectedFile] = useState(null)
  const [listening, setListening] = useState(false)
  const recognitionRef = useRef(null)
  const abortRef = useRef(null)
  const fileRef = useRef(null)
  const textareaRef = useRef(null)
  const [micHint, setMicHint] = useState("")
  const dispatch = useDispatch()
  const hintTimer = useRef(null)

  const flashHint = (text) => {
    setMicHint(text)
    if (hintTimer.current) clearTimeout(hintTimer.current)
    hintTimer.current = setTimeout(() => setMicHint(""), 3500)
  }


  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition()
    recognition.lang = "en-US"
    recognition.interimResults = true;
    recognition.continuous = true;

    recognition.onresult = (event) => {
      let transcript = ""

      for (let index = event.resultIndex; index < event.results.length; index++) {

        transcript += event.results[index][0].transcript
      }
      setValue(transcript)
    }

    recognition.onend = () => {
      setListening(false)
    }

    recognitionRef.current = recognition
  }, [])

  // Suggestion chips / capability cards (MessageList) insert prompt + agent here
  useEffect(() => {
    const handler = (e) => {
      const { prompt, agent } = e.detail || {}
      if (prompt) setValue(prompt)
      if (agent) setSelectedAgent(agent)
      textareaRef.current?.focus({ preventScroll: true })
    }
    window.addEventListener("cortex:prompt", handler)
    return () => window.removeEventListener("cortex:prompt", handler)
  }, [])

  // Keyboard shortcuts when the cursor is NOT inside the message box:
  // "/" or Enter focuses the input, Ctrl/Cmd+K starts a new chat
  useEffect(() => {
    const handler = (e) => {
      const target = e.target
      const tag = target?.tagName
      const inEditable = tag === "TEXTAREA" || tag === "INPUT" || tag === "SELECT" || target?.isContentEditable

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        dispatch(setSelectedConversation(null))
        dispatch(setMessages([]))
        setTimeout(() => textareaRef.current?.focus({ preventScroll: true }), 50)
        return
      }
      if (inEditable) return
      if (e.key === "/" || (e.key === "Enter" && tag === "BODY")) {
        e.preventDefault()
        textareaRef.current?.focus({ preventScroll: true })
      }
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [dispatch])

  // Keep the cursor ready in the message box (desktop)
  useEffect(() => {
    if (window.innerWidth >= 1024) {
      textareaRef.current?.focus({ preventScroll: true })
    }
  }, [selectedConversation?._id])

  // Auto-grow the textarea up to ~200px
  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = "auto"
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`
  }, [value])

  const formatSize = (bytes) => {
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    return `${Math.max(1, Math.round(bytes / 1024))} KB`
  }

  const toggleMic = () => {
    if (!recognitionRef.current) {
      setMicHint("Voice input isn't supported in this browser")
      setTimeout(() => setMicHint(""), 3000)
      return
    }
    if (listening) {
      recognitionRef.current.stop()
      setListening(false)
    } else {
      recognitionRef.current.start()
      setListening(true)
    }

  }








  const sendPrompt = async (promptOverride) => {
    const prompt = (promptOverride ?? value).trim()
    if (!prompt || isLoading) return
    if (prompt.length > MAX_PROMPT) {
      flashHint(`Messages are limited to ${MAX_PROMPT.toLocaleString()} characters.`)
      return
    }
    if (selectedFile && (selectedFile.size > MAX_FILE_BYTES || !ALLOWED_FILE_TYPES.has(selectedFile.type))) {
      flashHint("That attachment is not allowed.")
      return
    }

    let conversation = selectedConversation
    if (!conversation) {
      dispatch(setMessages([]))
      const conv = await createConversation()
      dispatch(setSelectedConversation(conv))

      dispatch(addConversation(conv))
      conversation = conv
    }

    if (conversation.title == "New Chat") {
      await updateConversation({ id: conversation?._id, title: prompt })
      dispatch(setConvTitle({ conversationId: conversation?._id, title: prompt.slice(0, 40) }))
    }


    const formData = new FormData()
    formData.append("prompt", prompt)
    formData.append("conversationId", conversation?._id)
    formData.append("agent", selectedAgent.toLowerCase())
    if (selectedFile) {
      formData.append("file", selectedFile)
    }



    dispatch(addMessage({ role: "user", content: prompt }))
    setValue("")
    setSelectedFile(null)
    if (fileRef.current) fileRef.current.value = ""
    dispatch(setIsLoading(true))

    const controller = new AbortController()
    abortRef.current = controller
    try {
      const data = await sendMessage(formData, controller.signal)
      if (!data) {
        dispatch(addMessage({ role: "assistant", content: "Something went wrong while sending your message. Please try again." }))
      } else {
        dispatch(setArtifacts(data.artifacts || []))
        dispatch(addMessage({ role: "assistant", content: data?.answer || "No response received.", images: data?.images }))
      }
    } catch (error) {
      const cancelled = error?.code === "ERR_CANCELED" || error?.name === "CanceledError" || error?.message === "canceled"
      if (cancelled) {
        dispatch(addMessage({ role: "assistant", content: "⏹ Generation stopped." }))
      } else {
        const serverMessage = error?.response?.data?.message || error?.message
        dispatch(addMessage({ role: "assistant", content: serverMessage ? `⚠️ ${serverMessage}` : "Something went wrong while sending your message. Please try again." }))
      }
    } finally {
      abortRef.current = null
      dispatch(setIsLoading(false))
      textareaRef.current?.focus({ preventScroll: true })
      // Refresh the real credit balance/profile so the sidebar updates
      // immediately after a generation instead of showing login-time values.
      const freshUser = await getCurrentUser().catch(() => null)
      if (freshUser) dispatch(setUserdata(freshUser))
    }
  }

  const handleSendMessage = () => sendPrompt()

  // Regenerate button under an assistant answer (MessageBubble)
  useEffect(() => {
    const handler = () => {
      const lastUser = [...messages].reverse().find((m) => m.role === "user")
      if (lastUser?.content) sendPrompt(lastUser.content)
    }
    window.addEventListener("cortex:regenerate", handler)
    return () => window.removeEventListener("cortex:regenerate", handler)
  }, [messages, isLoading, value, selectedFile, selectedAgent, selectedConversation])

  const agents = [
    {
      id: "auto",
      icon: Zap,
      label: "Auto"
    },

    {
      id: "chat",
      icon: MessageSquare,
      label: "Chat"
    },

    {
      id: "coding",
      icon: Code2,
      label: "Coding"
    },

    {
      id: "pdf",
      icon: FileText,
      label: "PDF"
    },

    {
      id: "ppt",
      icon: Presentation,
      label: "PPT"
    },

    {
      id: "vision",
      icon: ImageIcon,
      label: "Vision"
    },

    {
      id: "search",
      icon: Globe,
      label: "Search"
    }

  ]

  return (
    <div className='w-full overflow-hidden px-3 md:px-5 py-4 border-t border-white/[0.06] bg-[#0d0f14]'>
      <div className='flex flex-col gap-2 bg-white/[0.03] border border-white/[0.07] rounded-2xl px-4 pt-3.5 pb-3 focus-within:border-indigo-400/40 focus-within:shadow-[0_0_0_3px_rgba(99,102,241,0.15)] transition-all duration-200'>

        <div className='flex w-[80%] gap-2 pr-2 flex-wrap'>
          {agents.map((agent) => {
            const isActive = selectedAgent === agent.label
            const Icon = agent.icon
            return (
              <button
                key={agent.id}
                type='button'
                onClick={() => setSelectedAgent(agent.label)}
                className={`
            flex-shrink-0
            cursor-pointer
            inline-flex
            items-center
            gap-1.5
            px-3
            py-2
            rounded-full
            text-xs
            font-medium
            border
            transition-all

            ${isActive
                    ? "bg-gradient-to-r from-indigo-500 to-violet-600 text-white border-transparent shadow-[0_1px_8px_rgba(99,102,241,.35)]"
                    : "bg-white/[0.03] text-slate-400 border-white/[0.06] hover:bg-white/[0.07]"
                  }
          `}>

                <Icon size={14}
                  className={
                    isActive
                      ? "text-white"
                      : "text-slate-500"
                  } />

                {agent.label}

              </button>
            )

          })}
        </div>

        {
          selectedFile && <div className='my-3'>

            <div className='inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2'>
              {
                selectedFile?.type === "application/pdf" ? <FileText size={16}

                  className="text-red-400"
                /> : selectedFile.type.startsWith("image/") && <img src={URL.createObjectURL(selectedFile)} className="h-10 w-10 rounded-xl object-cover"
                />
              }

              <div>
                <p className='text-xs text-white'>
                  {selectedFile?.name}
                </p>
                <p className='text-[10px] text-slate-500'>
                  {formatSize(selectedFile.size)}
                </p>

              </div>
              <button className='ml-2' onClick={() => { setSelectedFile(null); fileRef.current.value = "" }}><X size={14} className='text-slate-500 hover:text-white' /></button>
            </div>


          </div>
        }


        <textarea
          ref={textareaRef}
          placeholder='Ask anything...'
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              handleSendMessage()
            }
          }}
          value={value}
          className="w-full bg-transparent outline-none resize-none text-[14px] text-slate-200 placeholder:text-slate-600 leading-relaxed [scrollbar-width:none] [&::-webkit-scrollbar]:hidden disabled:opacity-50"
          rows={1}
        />
        <p className='text-[10px] text-slate-600 -mt-0.5'>Enter ↵ to send · Shift + Enter for a new line · / to focus · Ctrl + K new chat</p>
        <div className='flex items-center justify-between'>
          <div className='flex items-center gap-1'>

            <input type="file" accept='.pdf,image/jpeg,image/png,image/webp,image/gif' hidden ref={fileRef} onChange={(e) => {
              const file = e.target.files[0]
              if (!file) return
              if (!ALLOWED_FILE_TYPES.has(file.type)) {
                flashHint("Only PDF, JPEG, PNG, WebP or GIF files are allowed.")
                e.target.value = ""
                return
              }
              if (file.size === 0 || file.size > MAX_FILE_BYTES) {
                flashHint("Files must be 10 MB or smaller.")
                e.target.value = ""
                return
              }
              setSelectedFile(file)
            }} />

            <button aria-label='Attach file' className='flex items-center justify-center w-8 h-8 rounded-lg text-slate-600 hover:text-slate-400 hover:bg-white/[0.05] border border-transparent hover:border-white/[0.06] transition-all duration-150 bg-transparent cursor-pointer' onClick={() => fileRef.current.click()}>
              <Paperclip size={16} />
            </button>
            <button
              type='button'
              aria-label={listening ? "Stop voice input" : "Voice input"}
              onClick={toggleMic}
              className={`flex items-center justify-center w-8 h-8 rounded-lg  transition-all duration-150 cursor-pointer ${listening ?"bg-red-500 text-white":"text-slate-600 hover:bg-white/[0.05]" }`}>
             {listening?<Mic size={16} />:<MicOff size={16}/>}
            </button>
            {micHint && <span className='text-[11px] text-amber-400 ml-1'>{micHint}</span>}
          </div>
          {isLoading ? (
            <button
              type='button'
              aria-label='Stop generating'
              title='Stop generating'
              onClick={() => abortRef.current?.abort()}
              className="flex items-center justify-center w-8 h-8 rounded-lg border-none cursor-pointer transition-all duration-150 bg-red-500/90 hover:bg-red-500 text-white"
            >
              <Square size={13} fill="currentColor" />
            </button>
          ) : (
            <button
              type='button'
              aria-label='Send message'
              disabled={!value.trim()}
              onClick={handleSendMessage}
              className={`flex items-center justify-center w-8 h-8 rounded-lg border-none cursor-pointer transition-all duration-150 ${value.trim() ? "bg-linear-to-br from-indigo-500 to-violet-700 hover:opacity-90 text-white" : "bg-white/[0.05] text-slate-600 cursor-not-allowed"}`}>
            <Send size={15} />
          </button>
          )}
      </div>
    </div>
    </div >
  )
}

export default ChatInput
