import { Check, ChevronDown, Code2, FileText, Globe, ImageIcon, Loader2, MessageSquare, Mic, MicOff, Paperclip, Presentation, Send, Square, X, Zap } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import sendMessage from '../features/sendMessage'
import { useDispatch, useSelector } from 'react-redux'
import { addMessage, setArtifacts, setIsLoading, setMessages } from '../redux/messageSlice'
import { createConversation } from '../features/createConversation'
import transcribeAudio from '../features/transcribeAudio'
import { addConversation, setConvTitle, setSelectedConversation } from '../redux/conversationSlice'
import { updateConversation } from '../features/updateConversation'
import getCurrentUser from '../features/getCurrentUser'
import { setUserdata } from '../redux/userSlice'
import { agentToneClass } from '../utils/agents'
import { decodeAudioTo16kHzMono, isLocalWhisperSupported, transcribeWithLocalWhisper } from '../utils/localWhisper'

const MAX_PROMPT = 20000
const MAX_FILE_BYTES = 10 * 1024 * 1024
const ALLOWED_FILE_TYPES = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp", "image/gif"])

const AGENTS = [
  { id: "auto", icon: Zap, label: "Auto" },
  { id: "chat", icon: MessageSquare, label: "Chat" },
  { id: "coding", icon: Code2, label: "Coding" },
  { id: "pdf", icon: FileText, label: "PDF" },
  { id: "ppt", icon: Presentation, label: "PPT" },
  { id: "vision", icon: ImageIcon, label: "Vision" },
  { id: "search", icon: Globe, label: "Search" },
]

function ChatInput() {
  const [value, setValue] = useState("")
  const [selectedAgent, setSelectedAgent] = useState("Auto")
  const { selectedConversation } = useSelector(state => state.conversation)
  const { messages, isLoading } = useSelector(state => state.message)
  const [selectedFile, setSelectedFile] = useState(null)
  const [listening, setListening] = useState(false)
  const [agentMenuOpen, setAgentMenuOpen] = useState(false)
  const recognitionRef = useRef(null)
  const baseTextRef = useRef("")
  const abortRef = useRef(null)
  const fileRef = useRef(null)
  const textareaRef = useRef(null)
  const agentMenuRef = useRef(null)
  const [micHint, setMicHint] = useState("")
  const [whisperBusy, setWhisperBusy] = useState(false)
  const mediaRecorderRef = useRef(null)
  const mediaStreamRef = useRef(null)
  const whisperFallbackRef = useRef(null)
  const dispatch = useDispatch()
  const hintTimer = useRef(null)

  const flashHint = useCallback((text) => {
    setMicHint(text)
    if (hintTimer.current) clearTimeout(hintTimer.current)
    hintTimer.current = setTimeout(() => setMicHint(""), 3500)
  }, [])

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition()
    recognition.lang = navigator.language || "en-IN"
    recognition.interimResults = true;
    recognition.continuous = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setListening(true)
    }

    recognition.onresult = (event) => {
      let finalTranscript = ""
      let interimTranscript = ""

      for (let index = 0; index < event.results.length; index++) {
        const transcript = event.results[index][0].transcript
        if (event.results[index].isFinal) {
          finalTranscript += transcript
        } else {
          interimTranscript += transcript
        }
      }

      const spoken = `${finalTranscript}${interimTranscript}`.trimStart()
      setValue(`${baseTextRef.current}${spoken}`.slice(0, MAX_PROMPT))
    }

    recognition.onerror = (event) => {
      if (event.error === "aborted") return
      setListening(false)
      if (event.error === "network") {
        // The browser's hosted speech service is unreachable (common in
        // embedded browsers and when offline). Fall back to the free
        // on-device Whisper recorder instead of failing outright.
        const baseText = baseTextRef.current
        flashHint("Browser speech service unavailable. Switching to on-device voice...")
        whisperFallbackRef.current?.(baseText)
        return
      }
      const errors = {
        "not-allowed": "Microphone permission denied. Allow access in your browser.",
        "service-not-allowed": "Speech service blocked. Allow microphone access and try again.",
        "audio-capture": "No microphone found. Check your device and try again.",
        "no-speech": "No speech detected. Try again.",
        "language-not-supported": "Voice language is not supported by this browser.",
      }
      flashHint(errors[event.error] || "Voice input failed. Please try again.")
    }

    recognition.onend = () => {
      setListening(false)
      baseTextRef.current = ""
    }

    recognitionRef.current = recognition

    return () => {
      recognition.onstart = null
      recognition.onresult = null
      recognition.onerror = null
      recognition.onend = null
      try {
        recognition.abort()
      } catch {
        // Recognition may already be stopped.
      }
      recognitionRef.current = null
    }
  }, [flashHint])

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

  // Close the agent picker when clicking outside or pressing Escape
  useEffect(() => {
    if (!agentMenuOpen) return
    const onPointerDown = (e) => {
      if (agentMenuRef.current && !agentMenuRef.current.contains(e.target)) setAgentMenuOpen(false)
    }
    const onKeyDown = (e) => {
      if (e.key === "Escape") setAgentMenuOpen(false)
    }
    document.addEventListener("mousedown", onPointerDown)
    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("mousedown", onPointerDown)
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [agentMenuOpen])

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

  // --- Local Whisper fallback (free, on-device, no tokens used) ---
  // Chrome/Edge/Safari use the live Web Speech API above. Browsers
  // without it (Firefox) record with MediaRecorder and transcribe
  // locally with an in-browser Whisper model instead.

  const cleanupWhisperRecording = () => {
    mediaRecorderRef.current = null
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop())
    mediaStreamRef.current = null
    setListening(false)
  }

  // Stop the recorder and release the mic without transcribing (unmount).
  useEffect(() => () => {
    const recorder = mediaRecorderRef.current
    if (recorder) {
      recorder.onstop = null
      recorder.ondataavailable = null
      try {
        if (recorder.state !== "inactive") recorder.stop()
      } catch {
        // Recorder may already be stopped.
      }
    }
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop())
    mediaStreamRef.current = null
  }, [])

  const transcribeWhisperRecording = async (chunks, mimeType) => {
    if (!chunks.length) {
      flashHint("No speech recorded. Try again.")
      baseTextRef.current = ""
      return
    }

    setWhisperBusy(true)
    flashHint("Transcribing...")
    try {
      const blob = new Blob(chunks, { type: mimeType || chunks[0]?.type || "audio/webm" })

      // Prefer the cloud API (user's own Groq key via the backend) —
      // far more accurate than the tiny on-device model. It throws
      // when no Groq key is saved or the provider fails; then we fall
      // back to local Whisper below. No Cortex credits are deducted.
      let text = ""
      let apiSucceeded = false
      try {
        text = (await transcribeAudio(blob)).trim()
        apiSucceeded = true
      } catch (apiError) {
        console.warn("Cloud transcription unavailable, using local Whisper:", apiError?.response?.status || apiError?.message)
      }

      if (!apiSucceeded) {
        const samples = await decodeAudioTo16kHzMono(blob)
        // Under ~0.5s of audio there is nothing worth transcribing.
        if (samples.length < 8000) {
          flashHint("No speech detected. Try again.")
          return
        }

        text = (await transcribeWithLocalWhisper(samples, (progress) => {
          flashHint(
            progress === null
              ? "Transcribing on your device..."
              : `Downloading speech model (one-time, free)... ${progress}%`
          )
        })).trim()
      }

      if (!text) {
        flashHint("No speech detected. Try again.")
        return
      }

      setValue(`${baseTextRef.current}${text}`.slice(0, MAX_PROMPT))
      flashHint("Voice text added. Review it, then press Send.")
      textareaRef.current?.focus({ preventScroll: true })
    } catch (error) {
      console.error("Voice transcription failed:", error)
      flashHint("Voice transcription failed. Please try again.")
    } finally {
      setWhisperBusy(false)
      baseTextRef.current = ""
    }
  }

  const startWhisperRecording = async (baseTextOverride) => {
    if (mediaRecorderRef.current) return
    if (!isLocalWhisperSupported()) {
      flashHint("Voice input isn't supported in this browser.")
      return
    }

    let stream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch (error) {
      if (error?.name === "NotAllowedError") {
        flashHint("Microphone permission denied. Allow access in your browser.")
      } else if (error?.name === "NotFoundError") {
        flashHint("No microphone found. Check your device and try again.")
      } else {
        flashHint("Could not access the microphone. Please try again.")
      }
      return
    }

    const mimeCandidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus", ""]
    const mimeType = mimeCandidates.find((type) => !type || MediaRecorder.isTypeSupported(type))
    let recorder
    try {
      recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
    } catch {
      stream.getTracks().forEach((track) => track.stop())
      flashHint("Could not start voice recording. Please try again.")
      return
    }

    const chunks = []
    recorder.ondataavailable = (event) => {
      if (event.data?.size) chunks.push(event.data)
    }
    recorder.onerror = () => {
      cleanupWhisperRecording()
      flashHint("Voice recording failed. Please try again.")
    }
    recorder.onstop = () => {
      const recordedMimeType = recorder.mimeType
      cleanupWhisperRecording()
      void transcribeWhisperRecording(chunks, recordedMimeType)
    }

    baseTextRef.current = baseTextOverride !== undefined
      ? baseTextOverride
      : value.trim() ? `${value.trimEnd()} ` : ""
    mediaRecorderRef.current = recorder
    mediaStreamRef.current = stream
    try {
      recorder.start(250)
      setListening(true)
      flashHint("Recording on your device... click the mic again to transcribe (free, no tokens used)")
    } catch {
      cleanupWhisperRecording()
      flashHint("Could not start voice input. Please try again.")
    }
  }

  // Keep the once-created recognition error handler pointing at the
  // latest Whisper starter (for the network-error fallback above).
  useEffect(() => {
    whisperFallbackRef.current = startWhisperRecording
  })

  const stopWhisperRecording = () => {
    const recorder = mediaRecorderRef.current
    if (!recorder) return
    try {
      if (recorder.state !== "inactive") recorder.stop()
    } catch {
      cleanupWhisperRecording()
    }
    // recorder.onstop fires next and runs the local transcription.
  }

  const toggleMic = () => {
    if (whisperBusy) return

    // A local Whisper recording is in progress: stop it, then transcribe.
    if (mediaRecorderRef.current) {
      stopWhisperRecording()
      return
    }

    const recognition = recognitionRef.current
    if (!recognition) {
      // No Web Speech API in this browser (e.g. Firefox): record
      // locally and transcribe with the on-device Whisper model.
      void startWhisperRecording()
      return
    }

    if (listening) {
      try {
        recognition.stop()
      } catch {
        setListening(false)
      }
      return
    }

    baseTextRef.current = value.trim() ? `${value.trimEnd()} ` : ""
    try {
      recognition.start()
      flashHint("Listening... click the mic again to stop")
    } catch (error) {
      if (error?.name !== "InvalidStateError") {
        flashHint("Could not start voice input. Please try again.")
      }
    }
  }

  const pickAgent = (label) => {
    setSelectedAgent(label)
    setAgentMenuOpen(false)
    textareaRef.current?.focus({ preventScroll: true })
  }

  const sendPrompt = useCallback(async (promptOverride) => {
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
        dispatch(addMessage({ role: "assistant", content: data?.answer || "No response received.", images: data?.images, artifacts: Array.isArray(data?.artifacts) ? data.artifacts : [] }))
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
  }, [value, isLoading, selectedFile, selectedAgent, selectedConversation, dispatch, flashHint])

  const handleSendMessage = () => sendPrompt()

  // Regenerate button under an assistant answer (MessageBubble)
  useEffect(() => {
    const handler = () => {
      const lastUser = [...messages].reverse().find((m) => m.role === "user")
      if (lastUser?.content) sendPrompt(lastUser.content)
    }
    window.addEventListener("cortex:regenerate", handler)
    return () => window.removeEventListener("cortex:regenerate", handler)
  }, [messages, sendPrompt])

  const activeAgent = AGENTS.find((agent) => agent.label === selectedAgent) || AGENTS[0]
  const ActiveAgentIcon = activeAgent.icon

  return (
    <div className='relative z-30 w-full px-3 pt-4 pb-3.5 md:px-5 [background-image:linear-gradient(to_top,var(--canvas)_62%,transparent)]'>
      <div className='mx-auto flex w-full max-w-[768px] flex-col gap-1.5 rounded-[26px] border border-line bg-surface/85 px-3 py-2.5 shadow-[var(--shadow-pop)] backdrop-blur-xl transition-[border-color,box-shadow] duration-200 focus-within:border-brand/50 focus-within:ring-[3px] focus-within:ring-brand/15'>

        {selectedFile && (
          <div className='flex items-center gap-2 rounded-xl border border-line bg-input px-2 py-1.5 max-w-full shadow-[var(--shadow-card)]'>
            {selectedFile?.type === "application/pdf" ? (
              <span className='flex items-center justify-center w-8 h-8 rounded-lg bg-bad/10 text-bad shrink-0'>
                <FileText size={15} />
              </span>
            ) : selectedFile.type.startsWith("image/") && (
              <img src={URL.createObjectURL(selectedFile)} alt='' className='h-8 w-8 rounded-lg object-cover shrink-0' />
            )}
            <div className='min-w-0 flex-1'>
              <p className='text-[12px] font-medium text-ink truncate'>{selectedFile?.name}</p>
              <p className='text-[10px] text-ink-muted'>{formatSize(selectedFile.size)}</p>
            </div>
            <button
              type='button'
              aria-label='Remove attachment'
              className='shrink-0 flex items-center justify-center w-7 h-7 rounded-lg border-none bg-transparent text-ink-muted hover:text-ink hover:bg-hover transition-colors cursor-pointer'
              onClick={() => { setSelectedFile(null); fileRef.current.value = "" }}
            >
              <X size={14} />
            </button>
          </div>
        )}

        <div className='flex items-end gap-1.5 sm:gap-2'>
          <div ref={agentMenuRef} className='relative shrink-0'>
            <button
              type='button'
              aria-haspopup='menu'
              aria-expanded={agentMenuOpen}
              aria-label={`Agent: ${selectedAgent}`}
              title='Choose agent'
              onClick={() => setAgentMenuOpen((open) => !open)}
              className='inline-flex items-center gap-1.5 h-9 pl-3 pr-2.5 rounded-full bg-brand-soft/80 text-brand-ink text-[12px] font-semibold border border-brand/20 shadow-[var(--shadow-card)] backdrop-blur hover:bg-brand-soft transition-colors duration-150 cursor-pointer'
            >
              <ActiveAgentIcon size={13} fill={selectedAgent === "Auto" ? "currentColor" : "none"} />
              <span className='max-w-[60px] truncate'>{selectedAgent}</span>
              <ChevronDown size={12} className={`transition-transform duration-150 ${agentMenuOpen ? "rotate-180" : ""}`} />
            </button>

            <AnimatePresence>
              {agentMenuOpen && (
                <motion.div
                  role='menu'
                  aria-label='Choose agent'
                  initial={{ opacity: 0, y: 6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  transition={{ duration: 0.15, ease: "easeOut" }}
                  className='absolute bottom-full left-0 mb-2 z-30 w-[190px] rounded-2xl border border-line bg-surface/95 p-1.5 shadow-[var(--shadow-pop)] backdrop-blur-xl'
                >
                  <p className='px-2.5 pt-1.5 pb-1 font-mono text-[10px] text-ink-muted'>Agent</p>
                  {AGENTS.map((agent) => {
                    const Icon = agent.icon
                    const active = selectedAgent === agent.label
                    return (
                      <button
                        key={agent.id}
                        type='button'
                        role='menuitemradio'
                        aria-checked={active}
                        onClick={() => pickAgent(agent.label)}
                        className={`agent-tone ${agentToneClass(agent.label)} w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-[12px] font-medium text-left border-none cursor-pointer transition-colors duration-150 ${
                          active ? "bg-brand-soft text-brand-ink" : "bg-transparent text-ink-soft hover:bg-hover hover:text-ink"
                        }`}
                      >
                        <Icon size={13} className={active ? "text-brand-ink" : "text-[color:var(--agent)]"} />
                        <span className='flex-1'>{agent.label}</span>
                        {active && <Check size={12} />}
                      </button>
                    )
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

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
            className='flex-1 min-w-0 self-center bg-transparent outline-none resize-none text-[15px] leading-6 py-1.5 text-ink placeholder:text-ink-muted [scrollbar-width:none] [&::-webkit-scrollbar]:hidden disabled:opacity-50'
            rows={1}
          />

          <div className='flex items-center gap-0.5 shrink-0'>
            <input
              type="file"
              aria-label='Upload attachment'
              accept='.pdf,image/jpeg,image/png,image/webp,image/gif'
              hidden
              ref={fileRef}
              onChange={(e) => {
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
              }}
            />

            <button
              type='button'
              aria-label='Attach file'
              title='Attach file'
              className='flex items-center justify-center w-9 h-9 rounded-full border-none text-ink-muted hover:text-ink hover:bg-hover transition-colors duration-150 bg-transparent cursor-pointer'
              onClick={() => fileRef.current.click()}
            >
              <Paperclip size={16} />
            </button>
            <button
              type='button'
              aria-label={whisperBusy ? "Transcribing voice input" : listening ? "Stop voice input" : "Voice input"}
              aria-pressed={listening}
              title={whisperBusy ? "Transcribing on your device..." : listening ? "Stop voice input" : "Voice input (free, on-device)"}
              disabled={whisperBusy}
              onClick={toggleMic}
              className={`flex items-center justify-center w-9 h-9 rounded-full border-none transition-colors duration-150 ${
                whisperBusy
                  ? "bg-brand-soft text-brand-ink cursor-wait"
                  : listening
                    ? "bg-bad-solid text-white cursor-pointer animate-pulse"
                    : "bg-transparent text-ink-muted hover:bg-hover hover:text-ink cursor-pointer"
              }`}
            >
              {whisperBusy ? <Loader2 size={16} className='animate-spin' /> : listening ? <MicOff size={16} /> : <Mic size={16} />}
            </button>
          </div>

          {isLoading ? (
            <button
              type='button'
              aria-label='Stop generating'
              title='Stop generating'
              onClick={() => abortRef.current?.abort()}
              className='flex items-center justify-center w-9 h-9 rounded-full border-none cursor-pointer transition-[filter,transform] duration-150 bg-bad-solid hover:brightness-110 active:scale-95 text-white shrink-0'
            >
              <Square size={12} fill="currentColor" />
            </button>
          ) : (
            <button
              type='button'
              aria-label='Send message'
              title='Send message'
              disabled={!value.trim()}
              onClick={handleSendMessage}
              className={`flex items-center justify-center w-9 h-9 rounded-full border-none shrink-0 ${
                value.trim()
                  ? "bg-gradient-to-b from-brand-2 to-brand-solid text-white shadow-[var(--shadow-brand)] transition-[filter,transform] duration-150 hover:brightness-[1.06] cursor-pointer active:scale-95"
                  : "bg-hover text-ink-muted cursor-not-allowed transition-colors"
              }`}
            >
              <Send size={14} />
            </button>
          )}
        </div>
      </div>

      <div className='mx-auto mt-2 flex min-h-[14px] w-full max-w-[768px] items-center justify-between gap-3 px-2'>
        <p className='hidden sm:block text-[10.5px] text-ink-muted'>Enter to send · Shift + Enter new line · Ctrl + K new chat</p>
        {micHint && <span className='text-[11px] text-coin ml-auto'>{micHint}</span>}
      </div>
    </div>
  )
}

export default ChatInput
