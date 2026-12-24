import { HumanMessage, SystemMessage } from "@langchain/core/messages"
import { getModel } from "../config/llmModels.js"
import fs from "fs/promises"
import { assertCredits, deductCredits } from "../utils/deductCredits.js"
import { checkAgentLimit } from "../config/agentLimit.js"
import { getUserKeys } from "../utils/userKeys.js"
import { toAgentError } from "../utils/agentError.js"
import { CHATGPT_STYLE_RULES } from "../utils/responseStyle.js"

export const imageAnalyzer = async (state) => {
    await checkAgentLimit(state.userId, "image")
    try {
        await assertCredits(state.userId, "vision")
        const userKeys = await getUserKeys(state.userId)
        const llm = await getModel("imageAnalyzer", userKeys)

        const imageBuffer = await fs.readFile(state.file.path)
        const base64Image = imageBuffer.toString("base64")

        const messages = [
            new SystemMessage(`You are CortexAI's vision assistant. Analyze the uploaded image carefully and answer the user's request.

Vision rules:
- Follow the user's actual request (describe, identify, extract text, explain a chart/table, answer a question, etc.).
- Start with a concise direct answer or summary, then add only the detail that is genuinely useful.
- If text exists in the image, transcribe it accurately and preserve its structure (lists, columns, labels, code).
- If a chart, graph, diagram, or table exists, explain what it shows and call out important values, trends, and relationships.
- Describe only what is visible or reasonably inferable. If something is unclear or unreadable, say so instead of guessing.
- Use Markdown headings and bullets only when they make the answer easier to scan.

${CHATGPT_STYLE_RULES}`),
            new HumanMessage({
                content: [
                    {
                        type: "text",
                        text: state.prompt || "Describe this image in detail."
                    },
                    {
                        type: "image_url",
                        image_url: {
                            url: `data:${state.file.mimetype};base64,${base64Image}`
                        }
                    }
                ]
            })
        ]

        const response = await llm.invoke(messages)
        await deductCredits(state.userId, "vision", "google")
        return {
            ...state,
            aiResponse: response.content
        }
    } catch (error) {
        console.error("imageAnalyzer agent error:", error?.message || error)
        return toAgentError(state, error, "failed to analyze image")
    } finally {
        await fs.rm(state.file.path, { force: true }).catch(() => {})
    }
}
