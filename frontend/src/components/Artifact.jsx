import { Check, Code2, Copy, Download, Eye, FileText, PanelRightClose, PanelRightOpen, Presentation, X } from 'lucide-react'
import { Suspense, lazy, useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { AnimatePresence, easeInOut, motion } from "motion/react"
import { safePdfUrl } from '../utils/url'
import { getSignedFileUrl } from '../features/fileUrl'
import { useTheme } from '../utils/useTheme'
const Editor = lazy(() => import('@monaco-editor/react'));
function Artifact() {
  const [collapsed, setCollapsed] = useState(false)
  const { artifacts } = useSelector(state => state.message)
  const [tab, setTab] = useState("code")
  const [activeFile, setActiveFile] = useState(0)
  const [copied, setCopied] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [freshFile, setFreshFile] = useState({ key: "", url: "" })
  const { isDark } = useTheme()
  const artifactFileKey = artifacts?.[0]?.fileKey
  useEffect(() => {
    if (!artifactFileKey) return
    let cancelled = false
    const key = artifactFileKey
    getSignedFileUrl(key).then((url) => { if (!cancelled) setFreshFile({ key, url }) })
    return () => { cancelled = true }
  }, [artifactFileKey])
  const freshFileUrl = freshFile.key === artifactFileKey ? freshFile.url : ""
  if (artifacts.length == 0) return;



  const file = artifacts[0]?.files[activeFile]
  const htmlFile = artifacts[0]?.files?.find(f => f.name == "index.html")
  const cssFile = artifacts[0]?.files?.find(f => f.name == "style.css")
  const jsFile = artifacts[0]?.files?.find(f => f.name == "script.js")

  const canPreview = Boolean(htmlFile)

  const previewDoc = `
  <!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: data: blob:; style-src 'unsafe-inline' https:; font-src https: data:; script-src 'unsafe-inline'; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-src 'none'; object-src 'none'">
    <style>
     ${cssFile?.content || ""}
    </style>
</head>
<body>
 ${htmlFile?.content || ""} 
<script>
    ${jsFile?.content || ""}
</script>    
</body>
</html>`


  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(file?.content || "")
      setCopied(true)
      setTimeout(() => {
        setCopied(false)
      }, 2000)
    } catch { /* clipboard unavailable */ }
  }

  const detectLanguage = (fileName = "") => {
    const name = fileName.toLowerCase()

    if (name.endsWith(".html"))
      return "html";

    if (name.endsWith(".css"))
      return "css";

    if (name.endsWith(".js"))
      return "javascript";

    if (name.endsWith(".jsx"))
      return "javascript";

    if (name.endsWith(".ts"))
      return "typescript";

    if (name.endsWith(".tsx"))
      return "typescript";

    if (name.endsWith(".json"))
      return "json";

    if (name.endsWith(".py"))
      return "python";

    if (name.endsWith(".java"))
      return "java";

    if (name.endsWith(".cpp"))
      return "cpp";

    if (name.endsWith(".c"))
      return "c";

    return "plaintext";

  }

  const renderPanel = (onClose) => {
    const artifact = artifacts?.[0]

    if (artifact?.type === "PDF" || artifact?.type === "PPT") {
      const isPpt = artifact?.type === "PPT"
      if (collapsed && !onClose) {
        return (
          <div className='hidden lg:flex h-full border-l border-line bg-surface flex-col items-center py-4 gap-3 shrink-0'>
            <button type='button' aria-label='Expand artifact panel' title='Expand artifact panel' className='flex items-center justify-center w-7 h-7 rounded-lg text-ink-muted hover:text-ink hover:bg-hover transition-colors duration-150 bg-transparent border-none cursor-pointer shrink-0' onClick={() => setCollapsed(false)}>
              <PanelRightOpen size={16} />
            </button>
            <div className='flex items-center gap-2 flex-1 min-w-0'>
              <div
                className='text-[10px] font-medium text-ink-muted tracking-widest uppercase whitespace-nowrap'
                style={{
                  writingMode: "vertical-lr",
                  transform: "rotate(180deg)"
                }}
              >{artifact?.title}</div>
            </div>
          </div>
        )
      }

      const pdfUrl = freshFileUrl || safePdfUrl(artifact?.url)

      const copyPdfLink = async () => {
        if (!pdfUrl) return
        try {
          await navigator.clipboard.writeText(pdfUrl)
          setCopied(true)
          setTimeout(() => setCopied(false), 2000)
        } catch { /* clipboard unavailable */ }
      }

      return (
        <div className='flex flex-col h-full bg-surface'>
          <div className='h-14 px-4 border-b border-line flex items-center gap-3 shrink-0'>
            <button type='button' aria-label={onClose ? 'Close artifact panel' : 'Collapse artifact panel'} title={onClose ? 'Close' : 'Collapse'} className='flex items-center justify-center w-7 h-7 rounded-lg text-ink-muted hover:text-ink hover:bg-hover transition-colors duration-150 bg-transparent border-none cursor-pointer shrink-0' onClick={onClose ?? (() => setCollapsed(true))}>
              {onClose ? <X size={15}/> : <PanelRightClose size={16} />}
            </button>
            <div className='flex items-center gap-2 flex-1 min-w-0'>
              {isPpt
                ? <Presentation className="text-orange-600 shrink-0" size={16} />
                : <FileText className="text-bad shrink-0" size={16} />}
              <div className='text-[14px] font-medium text-ink truncate'>{artifact?.title}.{isPpt ? "pptx" : "pdf"}</div>
            </div>
            <div className='flex items-center gap-1 shrink-0'>
              <button
                type='button'
                aria-label='Copy download link'
                onClick={copyPdfLink}
                disabled={!pdfUrl}
                title='Copy download link'
                className='flex items-center justify-center w-7 h-7 rounded-lg text-ink-muted hover:text-ink hover:bg-hover transition-colors duration-150 bg-transparent border-none cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed'
              >
                {copied ? <Check size={15} className="text-ok" /> : <Copy size={15} />}
              </button>
              {pdfUrl ? (
                <a
                  href={pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className='flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium text-white bg-brand-solid hover:bg-brand-solid/90 active:scale-[0.97] shadow-[var(--shadow-brand)] rounded-lg transition-all duration-150 no-underline'
                >
                  <Download size={13} />
                  Download
                </a>
              ) : null}
            </div>
          </div>
          {isPpt ? (
            <div className='flex-1 flex flex-col items-center justify-center gap-4 px-8 text-center'>
              <span className='flex items-center justify-center w-16 h-16 rounded-2xl bg-orange-500/10 shrink-0'>
                <Presentation className="text-orange-600" size={30} />
              </span>
              <div>
                <p className='text-[15px] font-medium text-ink'>{artifact?.title}</p>
                <p className='text-[12px] text-ink-muted mt-1'>PowerPoint Presentation</p>
              </div>
              <p className='text-sm text-ink-soft max-w-[320px]'>PPTX files can't be previewed here — download to open in PowerPoint or Google Slides.</p>
              {pdfUrl ? (
                <a href={pdfUrl} target="_blank" rel="noopener noreferrer" className='inline-flex items-center gap-1.5 px-4 py-2 text-[12px] font-medium text-white bg-brand-solid hover:bg-brand-solid/90 shadow-[var(--shadow-brand)] rounded-lg transition-all no-underline'>
                  <Download size={14} /> Download PPT
                </a>
              ) : null}
            </div>
          ) : pdfUrl ? (
            <iframe src={pdfUrl} title="PDF preview" sandbox="allow-scripts allow-same-origin" referrerPolicy="no-referrer" className='flex-1 w-full bg-white' />
          ) : (
            <div className='flex-1 flex items-center justify-center text-xs text-ink-muted'>Preview unavailable</div>
          )}
          <p className='px-4 py-2.5 text-[11px] text-ink-muted border-t border-line shrink-0'>Preview link expires in 24 hours • Use Download to save a permanent copy</p>
        </div>
      )
    }

    return (
      <>
        {!collapsed ? <div className='flex flex-col h-full bg-surface'>

          <div className='h-14 px-4 border-b border-line flex items-center gap-3 shrink-0'>
            <button type='button' aria-label={onClose ? 'Close artifact panel' : 'Collapse artifact panel'} title={onClose ? 'Close' : 'Collapse'} className='flex items-center justify-center w-7 h-7 rounded-lg text-ink-muted hover:text-ink hover:bg-hover transition-colors duration-150 bg-transparent border-none cursor-pointer shrink-0' onClick={onClose ?? (() => setCollapsed(true))}>
              {onClose?<X size={15}/>:<PanelRightClose size={16} />}
            </button>
            <div className='flex items-center gap-2 flex-1 min-w-0'>
              <Code2 className="text-brand-ink shrink-0" size={16} />
              <div className='text-[14px] font-medium text-ink truncate'>{artifacts[0]?.title}</div>
            </div>

            <div className='flex items-center gap-1 shrink-0'>
              <button
                type='button'
                aria-label='Copy file'
                title='Copy file'
                onClick={handleCopy}
                className='flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-ink-muted hover:text-ink hover:bg-hover rounded-lg transition-colors duration-150 bg-transparent border-none cursor-pointer'
              >
                {copied ? <Check size={15} /> : <Copy size={15} />}
              </button>
            </div>
            {canPreview &&
              <div className='flex items-center gap-0.5 bg-input border border-line p-0.5 rounded-full'>
                <button
                  type='button'
                  aria-pressed={tab === "code"}
                  onClick={() => setTab("code")}
                  className={`flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium rounded-full transition-colors duration-150
                  ${tab === "code" ? "bg-surface text-ink shadow-sm" : "text-ink-muted hover:text-ink"}`}
                >
                  <Code2 size={11} /> Code
                </button>
                <button
                  type='button'
                  aria-pressed={tab === "preview"}
                  onClick={() => setTab("preview")}
                  className={`flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium rounded-full transition-colors duration-150
                  ${tab === "preview" ? "bg-surface text-ink shadow-sm" : "text-ink-muted hover:text-ink"}`}
                >
                  <Eye size={11} /> Preview
                </button>
              </div>}

          </div>
          {tab === "code" && <div className='flex h-auto border-b border-line overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden shrink-0'>
            {
              artifacts[0]?.files?.map((f, index) => (
                <button
                  type='button'
                  key={f.name || index}
                  onClick={() => setActiveFile(index)}
                  className={`px-4 py-2.5 text-[11px] font-medium whitespace-nowrap transition-colors duration-150 border-r border-line relative cursor-pointer bg-transparent   ${activeFile === index ? "text-brand-ink" : "text-ink-muted hover:text-ink"}`}
                >
                  {f?.name}
                  {activeFile === index && <div className='absolute bottom-0 left-0 right-0 h-[2px] bg-brand rounded-t-full' />}

                </button>
              ))
            }
          </div>}


          <div className='flex-1 overflow-hidden'>
            {(tab == "preview" && canPreview) ? <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
              className='w-full h-full'
            >
              <iframe title='preview' srcDoc={previewDoc} sandbox='allow-scripts' referrerPolicy='no-referrer' className='w-full h-full bg-white' />
            </motion.div>
              :
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5 }}
                className='w-full h-full'
              >
                <Suspense fallback={<div className='flex items-center justify-center h-full text-xs text-ink-muted'>Loading editor…</div>}>
                  <Editor
                    theme={isDark ? 'vs-dark' : 'vs'}
                    language={detectLanguage(file?.name)}
                    value={file?.content}
                    options={{ readOnly: true, minimap: { enabled: false }, fontSize: 13, wordWrap: "on", automaticLayout: true, scrollBeyondLastLine: false, padding: { top: 16 }, lineNumbers: "on", renderLineHighlight: "none" }}

                  />
                </Suspense>

              </motion.div>
            }

          </div>


        </div> :
          <div className='hidden lg:flex h-full border-l border-line bg-surface flex-col items-center py-4 gap-3 shrink-0'>
            <button type='button' aria-label='Expand artifact panel' title='Expand artifact panel' className='flex items-center justify-center w-7 h-7 rounded-lg text-ink-muted hover:text-ink hover:bg-hover transition-colors duration-150 bg-transparent border-none cursor-pointer shrink-0' onClick={() => setCollapsed(false)}>
              <PanelRightOpen size={16} />
            </button>
            <div className='flex items-center gap-2 flex-1 min-w-0'>
              <div
                className='text-[10px] font-medium text-ink-muted tracking-widest uppercase whitespace-nowrap'
                style={{
                  writingMode: "vertical-lr",
                  transform: "rotate(180deg)"
                }}
              >{artifacts[0]?.title}</div>
            </div>
          </div>}
      </>
    )
  }





  return (
    <>

      <button
        type='button'
        aria-label='Open artifact panel'
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed bottom-24 right-4 z-40 flex items-center gap-2 px-3.5 py-2 rounded-xl bg-brand-solid hover:bg-brand-solid/90 text-white text-[12px] font-medium shadow-[var(--shadow-brand)] border-none cursor-pointer transition-colors duration-150"

      >
        {artifacts[0]?.type === "PDF" ? <><FileText size={13} /> View PDF</> : artifacts[0]?.type === "PPT" ? <><FileText size={13} /> View PPT</> : <><Code2 size={13} /> View Code</>}
      </button>
      <AnimatePresence>
        {mobileOpen && <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={() => setMobileOpen(false)} className="lg:hidden fixed inset-0 z-50 bg-[var(--overlay-strong)] backdrop-blur-sm" />

          <motion.div initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ duration: 0.25, ease: "easeInOut" }} className="lg:hidden fixed inset-y-0 right-0 z-50 w-[88vw] max-w-[420px] border-l border-line overflow-hidden">
            {renderPanel(()=>setMobileOpen(false))}
          </motion.div>

        </>
        }

      </AnimatePresence>


      <motion.div
        initial={{ width: artifacts[0]?.type === "PDF" || artifacts[0]?.type === "PPT" ? 560 : 520 }}
        animate={{ width: collapsed ? 48 : (artifacts[0]?.type === "PDF" || artifacts[0]?.type === "PPT" ? 560 : 520) }}
        transition={{
          duration: 0.25,
          ease: easeInOut
        }}
        className={`hidden lg:flex h-full shrink-0 overflow-hidden ${collapsed ? "" : "p-3 pl-2"}`}>

        {collapsed ? renderPanel() : (
          <div className='flex flex-1 min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-pop)]'>
            {renderPanel()}
          </div>
        )}
      </motion.div>
    </>
  )
}

export default Artifact
