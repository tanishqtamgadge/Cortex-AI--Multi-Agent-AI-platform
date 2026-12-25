import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism'

// ChatGPT-style fenced code block: dark surface in both themes, a header
// strip with the language on the left and a Copy button on the right,
// and horizontally scrolling code (no line numbers / no soft-wrap).
function CodeBlock({ language, code }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* clipboard unavailable */ }
  }

  return (
    <div className='my-4 overflow-hidden rounded-2xl border border-[var(--code-line)] bg-[var(--code-bg)] shadow-[var(--shadow-card)]'>
      <div className='flex items-center justify-between px-4 py-2.5 bg-[var(--code-head)] border-b border-[var(--code-line)]'>
        <span className='font-mono text-[11px] lowercase leading-none tracking-wide text-[color:var(--code-muted)]'>{language || 'code'}</span>
        <button
          type='button'
          aria-label='Copy code'
          title='Copy code'
          onClick={handleCopy}
          className={`flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] leading-none transition-colors duration-150 border-none cursor-pointer ${copied ? 'text-[color:var(--success)]' : 'text-[color:var(--code-muted)] hover:bg-white/5 hover:text-[color:var(--code-text)]'}`}
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <SyntaxHighlighter
        language={language || 'plaintext'}
        style={oneDark}
        wrapLongLines={false}
        customStyle={{
          margin: 0,
          padding: '14px 16px',
          background: 'var(--code-bg)',
          fontSize: '13.5px',
          lineHeight: 1.55,
        }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  )
}

export default CodeBlock
