import { Check, Copy, ExternalLink, RotateCcw, ThumbsDown, ThumbsUp, X } from 'lucide-react'
import { BrandLogo } from './Brand'
import { useEffect, useMemo, useState } from 'react'
import { getSignedFileUrl, fileToken } from '../features/fileUrl'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { motion } from 'motion/react'
import { safeHttpUrl, safeLinkUrl } from '../utils/url'
function MessageBubble({ role, content, images }) {
  const isUser = role === "user"
  const safeImages = Array.isArray(images) ? images.map((img) => safeHttpUrl(img)).filter(Boolean) : []
  const [lightBox, setLightBox] = useState(null)
  const [copiedCode, setCopiedCode] = useState("")
  const [copiedMsg, setCopiedMsg] = useState(false)
  const [feedback, setFeedback] = useState(null)

  // Generated files are stored as cortex-file://<key> tokens (signed URLs
  // expire). Resolve them to fresh signed URLs before rendering, so old
  // conversations keep working forever.
  const tokenKeys = useMemo(() => [...new Set([...String(content || "").matchAll(/cortex-file:\/\/([A-Za-z0-9._-]+)/g)].map((m) => m[1]))], [content])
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
    let out = String(content || "")
    for (const k of tokenKeys) out = out.split(fileToken(k)).join(signedMap[k] || "")
    return out
  }, [content, tokenKeys, signedMap])

  const copyCode = async (code) => {
    await navigator.clipboard.writeText(code)
    setCopiedCode(code)
    setTimeout(() => {
      setCopiedCode("")
    }, 2000)
  }

  const copyAnswer = async () => {
    try {
      await navigator.clipboard.writeText(resolvedContent || "")
      setCopiedMsg(true)
      setTimeout(() => setCopiedMsg(false), 2000)
    } catch { /* clipboard unavailable */ }
  }

  const regenerate = () => {
    window.dispatchEvent(new CustomEvent("cortex:regenerate"))
  }


  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={`group flex ${isUser ? "justify-end" : "justify-start"}`}
    >
      <div className={`min-w-0 ${isUser ? "max-w-[78%] md:max-w-[68%]" : "w-full"}`}>
        {!isUser && (
          <div className='flex items-center gap-2.5 mb-2.5'>
            <BrandLogo size={24} />
            <span className='text-[13px] font-semibold text-ink-soft tracking-tight'>CortexAI</span>
          </div>
        )}
      <div className={`break-words overflow-hidden leading-relaxed
        ${isUser
          ? "chat-prose px-4 py-2.5 rounded-2xl rounded-br-md bg-brand-solid text-white shadow-[var(--shadow-card)]"
          : "chat-prose text-ink text-[15px] leading-[1.75]"
        }`}>


        {safeImages.length > 0 && (
          <div className='flex flex-wrap gap-3 mt-4'>
            {safeImages.map((img, i) => (
              <img
                key={i}
                src={img}
                alt={`Generated image ${i + 1}`}
                referrerPolicy="no-referrer"
                onClick={() => setLightBox(img)}
                loading="lazy"
                onError={(e) => e.currentTarget.remove()}
                className="w-full max-w-[420px] h-auto max-h-[420px] object-contain rounded-2xl border border-line cursor-zoom-in hover:opacity-90 transition my-2"

              />
            ))}
          </div>
        )}


        <Markdown
          remarkPlugins={[remarkGfm]}
          components={{
            h1: ({ children }) => (
              <h1 className='text-[21px] leading-snug font-bold mt-6 mb-3 tracking-tight'>{children}</h1>
            ),
            h2: ({ children }) => (
              <h2 className='text-[18px] leading-snug font-semibold mt-5 mb-2 tracking-tight'>{children}</h2>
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
              <li className='leading-[1.7]'>{children}</li>
            ),
            blockquote: ({ children }) => (
              <blockquote className={`border-l-[3px] pl-4 my-4 ${isUser ? "border-white/50 text-white/90" : "border-brand/50 text-ink-soft"}`}>{children}</blockquote>
            ),
            hr: () => (
              <hr className={`my-6 ${isUser ? "border-white/25" : "border-line"}`} />
            ),
            strong: ({ children }) => (
              <strong className={`font-semibold ${isUser ? "text-white" : "text-ink"}`}>{children}</strong>
            ),
            pre: ({ children }) => <>{children}</>,
            table: ({ children }) => (
              <div className='overflow-x-auto my-4'>
                <table className={`min-w-full border ${isUser ? "border-white/20" : "border-line"}`}>
                  {children}
                </table>
              </div>
            ),
            th: ({ children }) => (

              <th className={`px-3 py-2 text-left ${isUser ? "border border-white/20 bg-white/10" : "border border-line bg-input"}`}>
                {children}
              </th>

            ),
            td: ({ children }) => (

              <td className={`px-3 py-2 ${isUser ? "border border-white/20" : "border border-line"}`}>
                {children}
              </td>

            ),

            a: ({ href, children }) => {
              const safeHref = safeLinkUrl(href)
              if (!safeHref) return <span>{children}</span>
              return (
                <a href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className={`underline underline-offset-2 transition-colors inline-flex items-center gap-1 break-all ${isUser ? "text-white decoration-white/50 hover:decoration-white" : "text-brand-ink decoration-brand/40 hover:decoration-brand/80"}`}
                >
                  {children}
                  <ExternalLink size={12} className="shrink-0" />
                </a>
              )
            },
            code: ({ className, children }) => {
              const value = String(children).trim()


              if (!className) {
                return (
                  <code className={`px-1.5 py-0.5 rounded-md border text-[13px] font-mono ${isUser ? "bg-white/15 border-white/25 text-white" : "bg-input border-line text-ink"}`}>
                    {value}
                  </code>
                )

              }

              const language = className.replace("language-", "")

              return (
                <div className='my-4 overflow-hidden rounded-xl border border-[var(--code-line)] bg-[var(--code-bg)]'>
                  <div className='flex items-center justify-between bg-[var(--code-head)] border-b border-[var(--code-line)] px-4 py-2'>
                    <span className='uppercase tracking-wider text-[11px] font-medium text-[color:var(--code-muted)]'>
                      {language}
                    </span>
                    <button type='button' aria-label='Copy code' title='Copy code' className='flex items-center gap-1 text-[11px] text-[color:var(--code-muted)] hover:text-[color:var(--code-text)] transition-colors bg-transparent border-none cursor-pointer'
                    onClick={() => copyCode(value)}>
                      {
                        copiedCode == value ?
                          <>
                            <Check size={14}/>
                            Copied
                          </> :
                          <><Copy size={14} />Copy</>
                      }
                    </button>
                  </div>


                  <SyntaxHighlighter
                    language={language}
                    style={oneDark}
                    wrapLongLines
                    showLineNumbers
                    customStyle={{
                      margin: 0,
                      padding: "16px",
                      background: "var(--code-bg)",
                      fontSize: "13px",
                    }}

                  >
                    {value}
                  </SyntaxHighlighter>


                </div>
              )
            },
          img: ({ src, alt }) => {
            const safeSrc = safeHttpUrl(src)
            if (!safeSrc) return null;
            return (
              <img
                src={safeSrc}
                alt={alt || "Image"}
                referrerPolicy="no-referrer"
                onClick={() => setLightBox(safeSrc)}
                loading="lazy"
                onError={(e) => e.currentTarget.remove()}
                className="w-full max-w-[420px] h-auto max-h-[420px] object-contain rounded-2xl border border-line cursor-zoom-in hover:opacity-90 transition my-2"
              />
            )
          }





          }}
        >
          {resolvedContent}
        </Markdown>
      </div>

      {!isUser && (
        <div className='flex items-center gap-1 mt-2.5'>
          <button type='button' aria-label='Copy response' title='Copy' onClick={copyAnswer} className='flex items-center justify-center w-8 h-8 rounded-lg bg-transparent border-none text-ink-muted hover:text-ink hover:bg-hover active:scale-95 cursor-pointer transition-all'>
            {copiedMsg ? <Check size={15} className="text-ok" /> : <Copy size={15} />}
          </button>
          <button type='button' aria-label='Regenerate response' title='Regenerate' onClick={regenerate} className='flex items-center justify-center w-8 h-8 rounded-lg bg-transparent border-none text-ink-muted hover:text-ink hover:bg-hover active:scale-95 cursor-pointer transition-all'>
            <RotateCcw size={15} />
          </button>
          <button type='button' aria-label='Good response' title='Good response' onClick={() => setFeedback(feedback === "up" ? null : "up")} className={`flex items-center justify-center w-8 h-8 rounded-lg bg-transparent border-none active:scale-95 cursor-pointer transition-all ${feedback === "up" ? "text-brand-ink bg-brand-soft" : "text-ink-muted hover:text-ink hover:bg-hover"}`}>
            <ThumbsUp size={15} fill={feedback === "up" ? "currentColor" : "none"} />
          </button>
          <button type='button' aria-label='Bad response' title='Bad response' onClick={() => setFeedback(feedback === "down" ? null : "down")} className={`flex items-center justify-center w-8 h-8 rounded-lg bg-transparent border-none active:scale-95 cursor-pointer transition-all ${feedback === "down" ? "text-bad bg-bad/10" : "text-ink-muted hover:text-ink hover:bg-hover"}`}>
            <ThumbsDown size={15} fill={feedback === "down" ? "currentColor" : "none"} />
          </button>
        </div>
      )}
      </div>
      {lightBox &&
        <div onClick={() => setLightBox(null)} className='fixed inset-0 z-50 bg-[var(--overlay-strong)] backdrop-blur-sm flex items-center justify-center p-6 cursor-zoom-out'>
          <button
            type='button' aria-label='Close image preview'
            className='absolute top-5 right-5 text-white/80 hover:text-white bg-white/10 rounded-full p-2 border-none cursor-pointer'
            onClick={() => setLightBox(null)}
          >
            <X />
          </button>
          <img
            src={safeHttpUrl(lightBox)}
            alt="Image preview"
            referrerPolicy="no-referrer"
            className="max-w-[90vw] max-h-[85vh] rounded-2xl border border-white/10 shadow-2xl object-contain"

          />

        </div>}
    </motion.div>
  )
}

export default MessageBubble
