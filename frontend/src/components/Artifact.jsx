import { Check, Code2, Copy, Download, Eye, FileText, PanelRightClose, PanelRightOpen, X } from 'lucide-react'
import React, { Suspense, lazy, useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { AnimatePresence, easeInOut, motion } from "motion/react"
import { safePdfUrl } from '../utils/url'
import { getSignedFileUrl } from '../features/fileUrl'
const Editor = lazy(() => import('@monaco-editor/react'));
function Artifact() {
  const [collapsed, setCollapsed] = useState(false)
  const { artifacts } = useSelector(state => state.message)
  const [tab, setTab] = useState("code")
  const [activeFile, setActiveFile] = useState(0)
  const [copied, setCopied] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [freshFileUrl, setFreshFileUrl] = useState("")
  const artifactFileKey = artifacts?.[0]?.fileKey
  useEffect(() => {
    setFreshFileUrl("")
    if (!artifactFileKey) return
    let cancelled = false
    getSignedFileUrl(artifactFileKey).then((url) => { if (!cancelled) setFreshFileUrl(url) })
    return () => { cancelled = true }
  }, [artifactFileKey])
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
    } catch {}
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

  const PanelContent = ({onClose}) => {
    const artifact = artifacts?.[0]

    if (artifact?.type === "PDF" || artifact?.type === "PPT") {
      const isPpt = artifact?.type === "PPT"
      if (collapsed && !onClose) {
        return (
          <div className='hidden lg:flex h-full border-l border-white/[0.06] bg-[#0d0f14] flex-col items-center py-4 gap-3 shrink-0'>
            <button className='flex items-center justify-center w-7 h-7 rounded-lg text-slate-500 hover:text-slate-200 hover:bg-white/[0.05] transition-colors duration-150 bg-transparent border-none cursor-pointer shrink-0' onClick={() => setCollapsed(false)}>
              <PanelRightOpen size={16} />
            </button>
            <div className='flex items-center gap-2 flex-1 min-w-0'>
              <div
                className='text-[10px] font-medium text-slate-600 tracking-widest uppercase whitespace-nowrap'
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
        } catch {}
      }

      return (
        <div className='flex flex-col h-full bg-[#0d0f14]'>
          <div className='h-14 px-4 border-b border-white/[0.06] flex items-center gap-3 shrink-0'>
            <button className='flex items-center justify-center w-7 h-7 rounded-lg text-slate-500 hover:text-slate-200 hover:bg-white/[0.05] transition-colors duration-150 bg-transparent border-none cursor-pointer shrink-0' onClick={onClose ?? (() => setCollapsed(true))}>
              {onClose ? <X size={15}/> : <PanelRightClose size={16} />}
            </button>
            <div className='flex items-center gap-2 flex-1 min-w-0'>
              <div className='flex items-center justify-center w-6 h-6 rounded-md bg-red-500/10 border border-red-500/20 shrink-0'>
                <FileText className="text-red-400" size={12} />
              </div>
              <div className='text-[13px] font-medium text-slate-200 truncate'>{artifact?.title}.{isPpt ? "pptx" : "pdf"}</div>
            </div>
            <div className='flex items-center gap-1 shrink-0'>
              <button
                onClick={copyPdfLink}
                disabled={!pdfUrl}
                title='Copy download link'
                className='flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-white/[0.05] transition-colors duration-150 bg-transparent border-none cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed'
              >
                {copied ? <Check size={15} className="text-emerald-400" /> : <Copy size={15} />}
              </button>
              {pdfUrl ? (
                <a
                  href={pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className='flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium text-white bg-gradient-to-r from-indigo-500 to-violet-600 hover:opacity-90 active:scale-[0.97] rounded-lg transition-all duration-150 no-underline'
                >
                  <Download size={13} />
                  Download
                </a>
              ) : null}
            </div>
          </div>
          {isPpt ? (
            <div className='flex-1 flex flex-col items-center justify-center gap-4 px-8 text-center'>
              <FileText className="text-red-400" size={40} />
              <p className='text-sm text-slate-300'>PPTX files can't be previewed here — download to open in PowerPoint or Google Slides.</p>
              {pdfUrl ? (
                <a href={pdfUrl} target="_blank" rel="noopener noreferrer" className='inline-flex items-center gap-1.5 px-4 py-2 text-[12px] font-medium text-white bg-gradient-to-r from-indigo-500 to-violet-600 hover:opacity-90 rounded-lg transition-all no-underline'>
                  <Download size={14} /> Download PPT
                </a>
              ) : null}
            </div>
          ) : pdfUrl ? (
            <iframe src={pdfUrl} title="PDF preview" sandbox="allow-scripts allow-same-origin" referrerPolicy="no-referrer" className='flex-1 w-full bg-white' />
          ) : (
            <div className='flex-1 flex items-center justify-center text-xs text-slate-500'>Preview unavailable</div>
          )}
          <p className='px-4 py-2.5 text-[11px] text-slate-600 border-t border-white/[0.06] shrink-0'>Preview link expires in 24 hours • Use Download to save a permanent copy</p>
        </div>
      )
    }

    return (
      <>
        {!collapsed ? <div className='flex flex-col h-full bg-[#0d0f14]'>

          <div className='h-14 px-4 border-b border-white/[0.06] flex items-center gap-3 shrink-0'>
            <button className='flex items-center justify-center w-7 h-7 rounded-lg text-slate-500 hover:text-slate-200 hover:bg-white/[0.05] transition-colors duration-150 bg-transparent border-none cursor-pointer shrink-0' onClick={onClose ?? (() => setCollapsed(true))}>
              {onClose?<X size={15}/>:<PanelRightClose size={16} />}
            </button>
            <div className='flex items-center gap-2 flex-1 min-w-0'>
              <div className='flex items-center justify-center w-6 h-6 rounded-md bg-indigo-500/10 border border-indigo-500/20 shrink-0'>
                <Code2 className="text-indigo-400" size={12} />
              </div>
              <div className='text-[13px] font-medium text-slate-200 truncate'>{artifacts[0]?.title}</div>
            </div>

            <div className='flex items-center gap-1 shrink-0'>
              <button
                onClick={handleCopy}
                className='flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-slate-400 hover:text-slate-200 hover:bg-white/[0.05] rounded-lg transition-colors duration-150 bg-transparent border-none cursor-pointer'
              >
                {copied ? <Check size={15} /> : <Copy size={15} />}
              </button>
            </div>
            {canPreview &&
              <div className='flex items-center gap-1 bg-white/[0.04] border border-white/[0.06] p-1 rounded-lg'>
                <button
                  onClick={() => setTab("code")}
                  className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors duration-150
                  ${tab === "code" ? "bg-indigo-500 text-white" : "text-slate-500 hover:text-slate-200"}`}
                >
                  <Code2 size={11} /> Code
                </button>
                <button
                  onClick={() => setTab("preview")}
                  className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors duration-150
                  ${tab === "preview" ? "bg-indigo-500 text-white" : "text-slate-500 hover:text-slate-200"}`}
                >
                  <Eye size={11} /> Preview
                </button>
              </div>}

          </div>
          {tab === "code" && <div className='flex h-auto border-b border-white/[0.06] overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden shrink-0'>
            {
              artifacts[0]?.files?.map((f, index) => (
                <button
                  key={f.name || index}
                  onClick={() => setActiveFile(index)}
                  className={`px-4 py-2.5 text-[11px] font-medium whitespace-nowrap transition-colors duration-150 border-r border-white/[0.05] relative cursor-pointer bg-transparent   ${activeFile === index ? "text-indigo-400" : "text-slate-500 hover:text-slate-300"}`}
                >
                  {f?.name}
                  {activeFile === index && <div className='absolute bottom-0 left-0 right-0 h-[2px] bg-indigo-500 rounded-t-full' />}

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
                <Suspense fallback={<div className='flex items-center justify-center h-full text-xs text-slate-500'>Loading editor…</div>}>
                  <Editor
                    theme='vs-dark'
                    language={detectLanguage(file?.name)}
                    value={file?.content}
                    options={{ readOnly: true, minimap: { enabled: false }, fontSize: 13, wordWrap: "on", automaticLayout: true, scrollBeyondLastLine: false, padding: { top: 16 }, lineNumbers: "on", renderLineHighlight: "none" }}

                  />
                </Suspense>

              </motion.div>
            }

          </div>


        </div> :
          <div className='hidden lg:flex h-full border-l border-white/[0.06] bg-[#0d0f14] flex-col items-center py-4 gap-3 shrink-0'>
            <button className='flex items-center justify-center w-7 h-7 rounded-lg text-slate-500 hover:text-slate-200 hover:bg-white/[0.05] transition-colors duration-150 bg-transparent border-none cursor-pointer shrink-0' onClick={() => setCollapsed(false)}>
              <PanelRightOpen size={16} />
            </button>
            <div className='flex items-center gap-2 flex-1 min-w-0'>
              <div
                className='text-[10px] font-medium text-slate-600 tracking-widest uppercase whitespace-nowrap'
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
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed bottom-24 right-4 z-40 flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[12px] font-medium shadow-lg shadow-indigo-500/20 border-none cursor-pointer transition-colors duration-150"

      >
        {artifacts[0]?.type === "PDF" ? <><FileText size={13} /> View PDF</> : artifacts[0]?.type === "PPT" ? <><FileText size={13} /> View PPT</> : <><Code2 size={13} /> View Code</>}
      </button>
      <AnimatePresence>
        {mobileOpen && <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={() => setMobileOpen(false)} className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />

          <motion.div initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ duration: 0.25, ease: "easeInOut" }} className="lg:hidden fixed inset-y-0 right-0 z-50 w-[88vw] max-w-[420px] border-l border-white/[0.06] overflow-hidden">
            <PanelContent onClose={()=>setMobileOpen(false)}/>
          </motion.div>

        </>
        }

      </AnimatePresence>


      <motion.div
        initial={{ width: artifacts[0]?.type === "PDF" ? 560 : 400 }}
        animate={{ width: collapsed ? 48 : (artifacts[0]?.type === "PDF" ? 560 : 400) }}
        transition={{
          duration: 0.25,
          ease: easeInOut
        }}
        className='hidden lg:flex h-full border-l border-white/[0.06] flex-col overflow-hidden shrink-0 '>

        <PanelContent />
      </motion.div>
    </>
  )
}

export default Artifact
