import { useEffect, useRef } from 'react'
import Nav from './Nav'
import MessageList from './MessageList'
import ChatInput from './ChatInput'
import { useDispatch, useSelector } from 'react-redux'
import getMessages from '../features/getMessages'
import { setArtifacts, setMessages } from '../redux/messageSlice'

function ChatArea() {
  const {selectedConversation}=useSelector(state=>state.conversation)
  const dispatch=useDispatch()
  const selectedId = selectedConversation?._id
  const isNewChat = selectedConversation?.title === "New Chat"
  // Conversations created locally in this session: their title changes
  // from "New Chat" to the first prompt (see ChatInput) which must NOT
  // retrigger a fetch — the messages aren't saved in the DB yet at that
  // point, and the empty result would wipe the just-sent messages,
  // leaving a blank new-chat screen with only the title on top.
  const localNewIdsRef = useRef(new Set())
  const prevIdRef = useRef(null)

  useEffect(()=>{
    if (!selectedId) return

    // Navigated away from a locally-created chat: allow refetching it
    // from the DB next time it is opened.
    if (prevIdRef.current && prevIdRef.current !== selectedId) {
      localNewIdsRef.current.delete(prevIdRef.current)
    }
    prevIdRef.current = selectedId

    if (isNewChat) {
      localNewIdsRef.current.add(selectedId)
      return
    }
    if (localNewIdsRef.current.has(selectedId)) return

    let cancelled = false
    const getMesg=async () => {
      const data=await getMessages(selectedId)
      if (cancelled) return
      dispatch(setMessages(data))
      const latestArtifactMessage=[...data].reverse().find(msg=>msg.artifacts && msg.artifacts.length>0)
      dispatch(setArtifacts(latestArtifactMessage?.artifacts || []))
    }

    getMesg()
    return () => { cancelled = true }
  },[selectedId, isNewChat, dispatch])
  return (
    <div className='relative flex-1 flex flex-col min-w-0 bg-canvas [background-image:radial-gradient(55%_40%_at_85%_0%,var(--glow),transparent_70%),radial-gradient(45%_35%_at_8%_100%,var(--glow),transparent_70%)]'>
      <Nav/>
      <MessageList/>
      <ChatInput/>
    </div>
  )
}

export default ChatArea
