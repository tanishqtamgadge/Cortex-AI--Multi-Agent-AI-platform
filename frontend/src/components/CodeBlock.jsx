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
    <div className='my-4 overflow-hidden rounded-xl border border-[var(--code-line)] bg-[var(--code-bg)]'>
      <div className='flex items-center justify-between px-4 py-2 bg-[var(--code-head)]'>
        <span className='text-[12px] leading-none text-[color:var(--code-muted)]'>{language || 'code'}</span>
        <button
          type='button'
          aria-label='Copy code'
          title='Copy code'
          onClick={handleCopy}
          className='flex items-center gap-1.5 text-[12px] leading-none text-[color:var(--code-muted)] hover:text-[color:var(--code-text)] transition-colors duration-150 bg-transparent border-none cursor-pointer'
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
