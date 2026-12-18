import { getModel } from "../config/llmModels.js"
import { getUserKeys } from "../utils/userKeys.js"

const AGENTS = ["chat", "search", "coding", "pdf", "ppt", "vision"]

export const router = async (state) => {

  // An uploaded file always wins: if the user attached a PDF or an
  // image, read/analyze THAT file instead of generating something new.
  if(state.file){
if(state.file.mimetype==="application/pdf"){
    return {
      ...state,
      agent:"pdfRag"
    }
  }

    if(state.file.mimetype.startsWith("image/")){
    return {
      ...state,
      agent:"imageAnalyzer"
    }
  }
  }

  if (state.agent && state.agent !== "auto") {
    return {
      ...state,
      agent: state.agent
    }
  }

  try {
  const userKeys = await getUserKeys(state.userId)
  const llm = await getModel("router", userKeys)
  const prompt = `You are an agent router.

Available agents:

- chat
- search
- coding
- pdf
- ppt
- vision 

Rules:

chat:
General conversation,
explanations,
learning,
questions.

search:
Current events,
latest information,
news,
recent developments,
internet lookup.

coding:
Generate code,
debug code,
build projects,
architecture,
API design.

pdf:
Questions about generate PDFs
or document context.

ppt:
Questions about generate ppts
or ppt context.

vision:
  Generate image,
  create image

Return ONLY one word:

chat
search
coding
pdf
ppt
vision

User Query:
 ${state.prompt}
`

  const response = await llm.invoke(prompt)
  const routed = String(response.content).trim().toLowerCase()

  return {
    ...state,
    agent: AGENTS.includes(routed) ? routed : "chat"
  }
  } catch (error) {
    // No Groq key yet (BYOK) — let the chat agent surface the
    // "add your Groq API key in Settings" message instead of crashing.
    return {
      ...state,
      agent: "chat"
    }
  }
}
