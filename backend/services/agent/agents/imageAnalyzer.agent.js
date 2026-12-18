
import { HumanMessage, SystemMessage } from "@langchain/core/messages"
import { getModel } from "../config/llmModels.js"
import fs from "fs/promises"
import { deductCredits } from "../utils/deductCredits.js"
import { checkAgentLimit } from "../config/agentLimit.js"
import { getUserKeys } from "../utils/userKeys.js"
export const imageAnalyzer =async (state) => {
     await checkAgentLimit(state.userId,"image")
    try {
        const userKeys = await getUserKeys(state.userId)
        const llm = await getModel("imageAnalyzer", userKeys)

        const imageBuffer = await fs.readFile(state.file.path)
        const base64Image = imageBuffer.toString("base64")

        const messages = [
            new SystemMessage(
                `You are CortexAI image analyzer Agent.

Rules:

- Analyze only the uploaded image.
- Answer the user's question accurately.
- If text exists in the image, extract it.
- If charts or tables exist, explain them.
- If something is unclear, say so.
- Use Markdown when helpful.
- Start with a one-line summary, then use headings and bullet points for the details.
- Do not hallucinate.
`
            ),
            new HumanMessage(
                {
                    content: [
                        {
                            type: "text",
                            text: state.prompt || "analyze the image"
                        },
                        {
                            type:"image_url",
                            "image_url":{
                                url:`data:${state.file.mimetype};base64,${base64Image}`
                            }
                        }
                    ]
                }

            )
        ]

const response=await llm.invoke(messages)
 await deductCredits(state.userId,"vision")
return {
    ...state,
    aiResponse:response.content
}

    } catch (error) {
       console.error("imageAnalyzer agent error:", error?.message || error)
         return {
            ...state,
            aiResponse:error?.data?.message || "failed to analyze image"
        
}
    }
    finally{
      await fs.rm(state.file.path, { force: true }).catch(() => {})
    }
}