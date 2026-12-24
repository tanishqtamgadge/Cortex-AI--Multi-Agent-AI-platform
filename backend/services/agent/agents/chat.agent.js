import { AIMessage, HumanMessage, SystemMessage } from "@langchain/core/messages"
import { getModel } from "../config/llmModels.js"
import { getMemory } from "../config/memory.js"
import { assertCredits, deductCredits } from "../utils/deductCredits.js"
import { checkAgentLimit } from "../config/agentLimit.js"
import { getUserKeys } from "../utils/userKeys.js"
import { toAgentError } from "../utils/agentError.js"
import { CHATGPT_STYLE_RULES } from "../utils/responseStyle.js"

const parseSearchResults = (raw) => {
    if (!raw) return { results: [], answer: "" }
    let data = raw
    if (typeof raw === "string") {
        try {
            data = JSON.parse(raw)
        } catch {
            return { results: [], answer: raw }
        }
    }
    if (Array.isArray(data)) return { results: data, answer: "" }
    return {
        results: Array.isArray(data?.results) ? data.results : [],
        answer: typeof data?.answer === "string" ? data.answer : ""
    }
}

const buildSearchContext = (raw) => {
    const { results, answer } = parseSearchResults(raw)
    const sources = []

    for (const item of results) {
        if (!item || typeof item.url !== "string" || !/^https?:\/\//i.test(item.url)) continue
        if (sources.some((source) => source.url === item.url)) continue
        const content = String(item.content || "").replace(/\s+/g, " ").trim().slice(0, 900)
        let title = String(item.title || "").replace(/\s+/g, " ").trim()
        if (!title) {
            try {
                title = new URL(item.url).hostname.replace(/^www\./, "")
            } catch {
                continue
            }
        }
        sources.push({ title, url: item.url, content })
        if (sources.length >= 6) break
    }

    const quickAnswer = answer.replace(/\s+/g, " ").trim().slice(0, 1200)
    if (!sources.length && !quickAnswer) return ""

    const lines = []
    if (quickAnswer) lines.push(`Search overview: ${quickAnswer}`)
    if (sources.length) {
        lines.push(
            "Web sources:\n" +
            sources.map((source, index) =>
                `[${index + 1}] ${source.title}\nURL: ${source.url}\n${source.content ? `Content: ${source.content}` : ""}`
            ).join("\n\n")
        )
    }

    return `
Web search results for this question:

${lines.join("\n\n")}

Search answer rules:
- Answer the user's question directly using the sources above, synthesizing the information in your own words instead of copying snippets.
- Treat the web sources as current evidence; only use them for factual claims about current events and do not rely on outdated assumptions.
- Cite claims taken from a source inline as a Markdown link using its number and URL, for example [1](https://example.com). Put the citation right after the sentence it supports.
- End with a "## Sources" section. List only the sources you actually cited as a numbered Markdown list: "1. [Source title](URL)".
- If the sources do not contain enough information to answer, say so clearly, then give the best helpful response possible without making anything up.
- Do not mention that search results were provided, and do not mention any tools.
`
}

export const chatAgent = async (state) => {
    try {
        await checkAgentLimit(state.userId, "chat")
        await assertCredits(state.userId, "chat")

        const userKeys = await getUserKeys(state.userId)
        const llm = await getModel("chat", userKeys)
        const history = await getMemory(state.conversationId, state.userId)
        const searchContext = buildSearchContext(state.searchResults)

        const systemPrompt = `You are CortexAI, a helpful, accurate AI assistant known for clear and complete answers.

${CHATGPT_STYLE_RULES}
${searchContext}`

        const messages = [new SystemMessage(systemPrompt)]

        history.forEach((msg) => {
            if (msg.role === "user" && msg.content) {
                messages.push(new HumanMessage(msg.content))
            }
            if (msg.role === "assistant" && msg.content) {
                messages.push(new AIMessage(msg.content))
            }
        })

        messages.push(new HumanMessage(state.prompt))

        const response = await llm.invoke(messages)
        await deductCredits(state.userId, "chat", "groq")

        return {
            ...state,
            aiResponse: response.content,
            errorStatus: null
        }
    } catch (error) {
        console.error("chat agent error:", error?.message || error)
        return toAgentError(state, error, "failed to generate chat")
    }
}
