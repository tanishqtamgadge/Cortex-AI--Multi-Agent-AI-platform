import fs from "fs"
import {PDFParse} from "pdf-parse"
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters"
import { Pinecone } from "@pinecone-database/pinecone"
import { vectorStore } from "../config/vectorDb.js"
import { getModel } from "../config/llmModels.js"
import { HumanMessage, SystemMessage } from "@langchain/core/messages"
import { assertCredits, deductCredits } from "../utils/deductCredits.js"
import { checkAgentLimit } from "../config/agentLimit.js"
import { getUserKeys } from "../utils/userKeys.js"
import { toAgentError } from "../utils/agentError.js"
import { CHATGPT_STYLE_RULES } from "../utils/responseStyle.js"

// Short documents are read in full (most accurate). Longer ones go
// through proper RAG: chunk -> embed (user's Google key) -> Pinecone
// namespace scoped to this user + upload -> retrieve -> answer.
const FULL_TEXT_LIMIT = 15000
const BROAD_QUERY = /summar|about|overview|explain|tell me|describe|what is (this|in)|contents|key points/i

const cleanupNamespace = async (namespace) => {
    if (!namespace) return
    try {
        const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY })
        await pc.index(process.env.PINECONE_INDEX_NAME).namespace(namespace).deleteAll()
    } catch {}
}

export const pdfRag=async (state)=>{
   let namespace = null
   try {
    await checkAgentLimit(state.userId,"pdf")
      await assertCredits(state.userId, "pdf")
      const userKeys = await getUserKeys(state.userId)
      const buffer=fs.readFileSync(state.file.path)
      const pdf=new PDFParse({
        data:buffer
      })

      const result=await pdf.getText()
      const text=String(result.text || "").trim()

      if (text.length < 50) {
        return {
          ...state,
          aiResponse: "I couldn't extract readable text from this PDF — it may be a scanned image. Please upload a text-based PDF so I can read it."
        }
      }

      const isBroad = BROAD_QUERY.test(state.prompt || "")
      let context = ""
      let sourceNote = ""

      if (text.length <= FULL_TEXT_LIMIT) {
        context = text
        sourceNote = "the full document text"
      } else {
        const splitter=new RecursiveCharacterTextSplitter({
          chunkSize:1200,
          chunkOverlap:200
        })

        const rawDocs=await splitter.createDocuments([text])
        const docs=rawDocs.map((doc, i) => {
          doc.metadata = {
            ...(doc.metadata || {}),
            source: state.file.originalname || "document.pdf",
            chunkIndex: i,
            totalChunks: rawDocs.length,
            userId: state.userId,
            conversationId: state.conversationId
          }
          return doc
        })

        namespace=`pdf-${state.userId}-${Date.now()}`
        const store=await vectorStore(docs, namespace, userKeys)

        const k = isBroad ? 12 : 8
        const relevantDocs=await store.similaritySearch(state.prompt || "Tell me about this document", k)

        context=relevantDocs.map((d, i) => `[Section ${d.metadata?.chunkIndex ?? i}]\n${d.pageContent}`).join("\n\n---\n\n")
        sourceNote=`${relevantDocs.length} most relevant sections out of ${rawDocs.length} total`
      }

      const llm=await getModel("pdf-rag", userKeys)

       const messages=[
        new SystemMessage(`You are CortexAI's PDF assistant. You have read the PDF the user uploaded and are working from ${sourceNote} below.

Document answer rules:
- Answer ONLY from the uploaded PDF content. Never make up information.
- If the answer is not present in the PDF, reply: "I couldn't find this information in the uploaded PDF." and briefly say what the document does cover if relevant.
- Start with a direct answer to the user's question. For broad requests (summarize, explain, tell me about it), identify the document's title, topic, and purpose first, then give a clear structured summary of the main sections and key facts.
- Use headings only when helpful, bullets for key points, and short readable paragraphs. Refer to sections naturally (for example, "in the section about pricing").
- Keep the answer faithful to the document and omit filler.

${CHATGPT_STYLE_RULES}`),

new HumanMessage(`
    Document content:
${context}

---
Question: ${state.prompt || "Tell me about this document"}
    `)
       ]


      const response=await llm.invoke(messages)
      await deductCredits(state.userId,"pdf", "groq")
      return {
        ...state,
        aiResponse:response.content
      }



   } catch (error) {
    console.error("pdfRag agent error:", error?.message || error)
    return toAgentError(state, error, "failed to analyze pdf")
   }finally{
         try {
           if (state.file?.path && fs.existsSync(state.file.path)) {
             fs.unlinkSync(state.file.path)
           }
         } catch {}
         await cleanupNamespace(namespace)
   }


}
