import { Check, ChevronRight, Code2, Copy, Download, ExternalLink, FileText, Presentation, RotateCcw, ThumbsDown, ThumbsUp, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useDispatch } from 'react-redux'
import { getSignedFileUrl, fileToken } from '../features/fileUrl'
import { setArtifacts } from '../redux/messageSlice'
import CodeBlock from './CodeBlock'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { motion, useReducedMotion } from 'motion/react'
import { safeHttpUrl, safeLinkUrl } from '../utils/url'
import { BrandLogo } from './Brand'

const IMAGE_CLASS = 'block w-full max-w-[512px] h-auto rounded-2xl cursor-zoom-in hover:opacity-95 transition-opacity duration-150 my-3'

function artifactMeta(artifact) {
  if (artifact?.type === 'PDF') return { Icon: FileText, label: 'PDF Document', className: 'bg-bad/10 text-bad' }
  if (artifact?.type === 'PPT') return { Icon: Presentation, label: 'PowerPoint Presentation', className: 'bg-coin/10 text-coin' }
  return { Icon: Code2, label: 'Code Project', className: 'bg-brand-soft text-brand-ink' }
}

// ChatGPT canvas-style card shown inline in the message flow. Clicking
// it opens the artifact in the side panel (same setArtifacts flow the
// auto-open on generation already uses).
function ArtifactCard({ artifact, onOpen }) {
  const { Icon, label, className } = artifactMeta(artifact)
  return (
    <button
      type='button'
      onClick={onOpen}
      aria-label={`Open ${artifact?.title || label}`}
      className='group w-full flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-left shadow-[var(--shadow-card)] transition-[border-color,box-shadow,background-color] duration-150 hover:border-brand/35 hover:bg-hover hover:shadow-[var(--shadow-pop)] cursor-pointer'
    >
      <span className={`flex items-center justify-center w-10 h-10 rounded-xl shrink-0 ${className}`}>
        <Icon size={18} />
      </span>
      <span className='flex-1 min-w-0'>
        <span className='block text-[14px] font-medium text-ink truncate'>{artifact?.title || 'Untitled'}</span>
        <span className='block text-[12px] text-ink-muted truncate'>{label}</span>
      </span>
      <ChevronRight size={16} className='text-ink-muted shrink-0 transition-transform duration-150 group-hover:translate-x-0.5' />
    </button>
  )
}

function MessageBubble({ role, content, images, artifacts }) {
  const isUser = role === 'user'
  const reduceMotion = useReducedMotion()
  const dispatch = useDispatch()
  const safeImages = Array.isArray(images) ? images.map((img) => safeHttpUrl(img)).filter(Boolean) : []
  const safeArtifacts = Array.isArray(artifacts)
    ? artifacts.filter((a) => a && (a.title || a.type || a.url || a.fileKey))
    : []
  const [lightBox, setLightBox] = useState(null)
  const [copiedMsg, setCopiedMsg] = useState(false)
  const [feedback, setFeedback] = useState(null)

  // Generated files are stored as cortex-file://<key> tokens (signed URLs
  // expire). Resolve them to fresh signed URLs before rendering, so old
  // conversations keep working forever.
  const tokenKeys = useMemo(() => [...new Set([...String(content || '').matchAll(/cortex-file:\/\/([A-Za-z0-9._-]+)/g)].map((m) => m[1]))], [content])
  const [signedMap, setSignedMap] = useState({})
  useEffect(() => {
    if (!tokenKeys.length) return
    let cancelled = false
    Promise.all(tokenKeys.map(async (k) => [k, await getSignedFileUrl(k)]))
      .then((entries) => { if (!cancelled) setSignedMap(Object.fromEntries(entries)) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [tokenKeys])
  const resolvedContent = useMemo(() => {
    let out = String(content || '')
    for (const k of tokenKeys) out = out.split(fileToken(k)).join(signedMap[k] || '')
    return out
  }, [content, tokenKeys, signedMap])

  const copyAnswer = async () => {
    try {
      await navigator.clipboard.writeText(resolvedContent || '')
      setCopiedMsg(true)
      setTimeout(() => setCopiedMsg(false), 2000)
    } catch { /* clipboard unavailable */ }
  }

  const regenerate = () => {
    window.dispatchEvent(new CustomEvent('cortex:regenerate'))
  }

  const renderInlineImage = (src, alt) => (
    <img
      src={src}
      alt={alt || 'Image'}
      referrerPolicy='no-referrer'
      onClick={() => setLightBox(src)}
      loading='lazy'
      onError={(e) => e.currentTarget.remove()}
      className={IMAGE_CLASS}
    />
  )

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className={`group flex ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      <div className={`min-w-0 ${isUser ? 'max-w-[85%] sm:max-w-[80%] md:max-w-[70%]' : 'w-full'}`}>
        {!isUser && (
          <div className='mb-2.5 flex items-center gap-2'>
            <BrandLogo size={22} />
            <span className='text-[12px] font-medium text-ink-soft'>CortexAI</span>
          </div>
        )}
        <div className={`break-words overflow-hidden
          ${isUser
            ? 'chat-prose rounded-[24px] rounded-br-md border border-brand/20 bg-brand-soft px-4 py-2.5 text-ink shadow-[var(--shadow-card)] text-[15px] leading-relaxed'
            : 'chat-prose text-ink text-[16px] leading-[1.65]'
          }`}>

          {safeImages.length > 0 && (
            <div className='flex flex-wrap gap-3'>
              {safeImages.map((img, i) => (
                <span key={i} className='block w-full max-w-[512px]'>
                  {renderInlineImage(img, `Generated image ${i + 1}`)}
                </span>
              ))}
            </div>
          )}

          <Markdown
            remarkPlugins={[remarkGfm]}
            components={{
              h1: ({ children }) => (
                <h1 className='font-serif text-[21px] leading-snug font-medium mt-6 mb-2 tracking-tight'>{children}</h1>
              ),
              h2: ({ children }) => (
                <h2 className='font-serif text-[18px] leading-snug font-medium mt-5 mb-2 tracking-tight'>{children}</h2>
              ),
              h3: ({ children }) => (
                <h3 className='text-[16px] leading-snug font-semibold mt-4 mb-1.5'>{children}</h3>
              ),
              h4: ({ children }) => (
                <h4 className='text-[15px] leading-snug font-semibold mt-3 mb-1'>{children}</h4>
              ),
              p: ({ children }) => (
                <p className='mb-3 last:mb-0 whitespace-pre-wrap break-words'>{children}</p>
              ),
              ul: ({ children }) => (
                <ul className='list-disc pl-6 space-y-1.5 my-3'>{children}</ul>
              ),
              ol: ({ children }) => (
                <ol className='list-decimal pl-6 space-y-1.5 my-3'>{children}</ol>
              ),
              li: ({ children }) => (
                <li className='leading-[1.65]'>{children}</li>
              ),
              blockquote: ({ children }) => (
                <blockquote className={`border-l-[3px] pl-4 my-4 ${isUser ? 'border-brand/40 text-ink-soft' : 'border-brand/50 text-ink-soft'}`}>{children}</blockquote>
              ),
              hr: () => (
                <hr className={`my-6 ${isUser ? 'border-brand/20' : 'border-line'}`} />
              ),
              strong: ({ children }) => (
                <strong className='font-semibold text-ink'>{children}</strong>
              ),
              pre: ({ children }) => <>{children}</>,
              table: ({ children }) => (
                <div className='overflow-x-auto my-4 rounded-xl border border-line bg-surface shadow-[var(--shadow-card)]'>
                  <table className='min-w-full text-[14px] leading-relaxed'>
                    {children}
                  </table>
                </div>
              ),
              th: ({ children }) => (
                <th className='px-4 py-2.5 text-left font-medium text-ink bg-input'>
                  {children}
                </th>
              ),
              td: ({ children }) => (
                <td className='px-4 py-2.5 border-t border-line text-ink'>
                  {children}
                </td>
              ),
              a: ({ href, children }) => {
                const safeHref = safeLinkUrl(href)
                if (!safeHref) return <span>{children}</span>
                const label = Array.isArray(children) ? children.join('') : String(children ?? '')
                const isCitation = /^\d{1,2}$/.test(label.trim()) && /^https?:\/\//i.test(safeHref)
                if (isCitation) {
                  return (
                    <a href={safeHref}
                      target='_blank'
                      rel='noopener noreferrer nofollow'
                      title={safeHref}
                      aria-label={`Source ${label.trim()}`}
                      className='inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 mx-0.5 relative -top-px align-baseline rounded-full bg-brand-soft text-brand-ink text-[11px] font-medium leading-none no-underline hover:bg-brand/15 transition-colors'
                    >
                      {label.trim()}
                    </a>
                  )
                }
                return (
                  <a href={safeHref}
                    target='_blank'
                    rel='noopener noreferrer nofollow'
                    className='text-brand-ink underline decoration-brand/40 underline-offset-2 hover:decoration-brand/80 transition-colors inline-flex items-center gap-1 break-all'
                  >
                    {children}
                    <ExternalLink size={12} className='shrink-0' />
                  </a>
                )
              },
              code: ({ className, children }) => {
                const value = String(children)
                const language = className ? className.replace('language-', '') : ''
                // Fenced blocks carry a language class (or span multiple
                // lines); everything else is inline code.
                if (className || value.includes('\n')) {
                  return <CodeBlock language={language} code={value.replace(/\n$/, '')} />
                }
                return (
                  <code className={`px-1.5 py-0.5 rounded-md font-mono text-[0.85em] ${isUser ? 'bg-white/60 text-ink' : 'border border-line bg-hover text-ink'}`}>
                    {value}
                  </code>
                )
              },
              img: ({ src, alt }) => {
                const safeSrc = safeHttpUrl(src)
                if (!safeSrc) return null
                return renderInlineImage(safeSrc, alt)
              },
            }}
          >
            {resolvedContent}
          </Markdown>
        </div>

        {!isUser && safeArtifacts.length > 0 && (
          <div className='mt-4 space-y-2.5 max-w-[440px]'>
            {safeArtifacts.map((artifact, i) => (
              <ArtifactCard
                key={i}
                artifact={artifact}
                onOpen={() => dispatch(setArtifacts([artifact]))}
              />
            ))}
          </div>
        )}

        {!isUser && (
          <div className='mt-3 inline-flex items-center gap-0.5 rounded-full border border-line bg-surface/80 px-1 py-0.5 shadow-[var(--shadow-card)] backdrop-blur transition-opacity duration-200 opacity-100 focus-within:opacity-100 md:opacity-0 md:group-hover:opacity-100'>
            <button type='button' aria-label='Copy response' title='Copy' onClick={copyAnswer} className='flex items-center justify-center w-7 h-7 rounded-full bg-transparent border-none text-ink-muted hover:text-ink hover:bg-hover active:scale-95 cursor-pointer transition-[background-color,color,transform] duration-150'>
              {copiedMsg ? <Check size={15} className='text-ok' /> : <Copy size={15} />}
            </button>
            <button type='button' aria-label='Regenerate response' title='Regenerate' onClick={regenerate} className='flex items-center justify-center w-7 h-7 rounded-full bg-transparent border-none text-ink-muted hover:text-ink hover:bg-hover active:scale-95 cursor-pointer transition-[background-color,color,transform] duration-150'>
              <RotateCcw size={15} />
            </button>
            <button type='button' aria-label='Good response' title='Good response' onClick={() => setFeedback(feedback === 'up' ? null : 'up')} className={`flex items-center justify-center w-7 h-7 rounded-full bg-transparent border-none active:scale-95 cursor-pointer transition-[background-color,color,transform] duration-150 ${feedback === 'up' ? 'text-brand-ink bg-brand-soft' : 'text-ink-muted hover:text-ink hover:bg-hover'}`}>
              <ThumbsUp size={15} fill={feedback === 'up' ? 'currentColor' : 'none'} />
            </button>
            <button type='button' aria-label='Bad response' title='Bad response' onClick={() => setFeedback(feedback === 'down' ? null : 'down')} className={`flex items-center justify-center w-7 h-7 rounded-full bg-transparent border-none active:scale-95 cursor-pointer transition-[background-color,color,transform] duration-150 ${feedback === 'down' ? 'text-bad bg-bad/10' : 'text-ink-muted hover:text-ink hover:bg-hover'}`}>
              <ThumbsDown size={15} fill={feedback === 'down' ? 'currentColor' : 'none'} />
            </button>
          </div>
        )}
      </div>
      {lightBox &&
        <div onClick={() => setLightBox(null)} className='fixed inset-0 z-50 bg-[var(--overlay-strong)] backdrop-blur-sm flex items-center justify-center p-6 cursor-zoom-out'>
          <div className='absolute top-0 inset-x-0 z-10 flex items-center justify-end gap-2 p-4'>
            <a
              href={safeHttpUrl(lightBox)}
              target='_blank'
              rel='noopener noreferrer'
              aria-label='Open image in new tab'
              title='Download / open image'
              onClick={(e) => e.stopPropagation()}
              className='flex items-center justify-center w-9 h-9 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors'
            >
              <Download size={17} />
            </a>
            <button
              type='button'
              aria-label='Close image preview'
              className='flex items-center justify-center w-9 h-9 rounded-full text-white bg-white/10 hover:bg-white/20 border-none cursor-pointer transition-colors'
              onClick={() => setLightBox(null)}
            >
              <X size={18} />
            </button>
          </div>
          <img
            src={safeHttpUrl(lightBox)}
            alt='Image preview'
            referrerPolicy='no-referrer'
            className='max-w-[92vw] max-h-[82vh] rounded-2xl object-contain mt-10'
          />
        </div>}
    </motion.div>
  )
}

export default MessageBubble
