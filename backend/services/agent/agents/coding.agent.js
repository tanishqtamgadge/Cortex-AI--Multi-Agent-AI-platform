import { HumanMessage, SystemMessage } from "@langchain/core/messages"
import { checkAgentLimit } from "../config/agentLimit.js"
import { getModel } from "../config/llmModels.js"
import { assertCredits, deductCredits } from "../utils/deductCredits.js"
import { parseJsonLoose } from "../utils/parseJson.js"
import { getUserKeys } from "../utils/userKeys.js"
import { toAgentError } from "../utils/agentError.js"
import { CHATGPT_STYLE_RULES } from "../utils/responseStyle.js"

const cleanText = (value, maxLength = 400) => {
    if (typeof value !== "string") return ""
    return value.replace(/\s+/g, " ").trim().slice(0, maxLength)
}

const buildProjectSummary = (data, prompt) => {
    const title = cleanText(data.title, 90) || cleanText(prompt, 90) || "your project"
    const summary = cleanText(data.summary || data.description, 500)
    const features = Array.isArray(data.features)
        ? data.features.map((feature) => cleanText(feature, 180)).filter(Boolean).slice(0, 6)
        : []
    const files = Array.isArray(data.files)
        ? data.files.map((file) => cleanText(file?.name, 80)).filter(Boolean)
        : []

    const parts = [`I've created **${title}** based on your request.`]
    if (summary) parts.push(summary)
    if (features.length) {
        parts.push("### What's included\n" + features.map((feature) => "- " + feature).join("\n"))
    }
    if (files.length) {
        parts.push("### Files\n" + files.map((name) => "- `" + name + "`").join("\n"))
    }
    parts.push("Open the project panel below to preview the app and inspect or copy the code.")
    return parts.join("\n\n")
}

export const codingAgent = async (state) => {
    try {
        await checkAgentLimit(state.userId, "coding")
        await assertCredits(state.userId, "coding")
        const userKeys = await getUserKeys(state.userId)
        const intentLlm = await getModel("intent", userKeys)
        const llm = await getModel("coding", userKeys)

        const intentRes = await intentLlm.invoke(`
You are an intent classifier.

Return ONLY one of these values:

CODE_GENERATION
CODE_REVIEW
CODE_EXPLANATION
DEBUGGING
OPTIMIZATION
CONVERSION
DOCUMENTATION

User Request:
${state.prompt}
`)
        const intent = String(intentRes.content).trim().toUpperCase()

        if (intent === "CODE_GENERATION") {
            const prompt = `
You are CortexAI's coding agent. Build the complete project the user asked for, with a polished, modern, production-quality result.

Default stack:
- HTML
- CSS
- JavaScript

Use React, Next.js, Vue, or another stack ONLY if the user explicitly asks for it.

Quality requirements:
- Responsive on mobile, tablet, and desktop.
- Strong visual hierarchy, clean typography, consistent spacing, and modern colors.
- Accessible semantics, keyboard-friendly controls, and readable contrast.
- CSS variables, Flexbox/Grid, smooth scrolling, and tasteful hover/focus states.
- Real working interactions; no dead buttons or fake loading states that do nothing.
- Single page unless the user asks for a larger app.
- Use real Unsplash image URLs when images are needed. Never use placeholder image services.

Return ONLY valid JSON in exactly this schema:

{
  "title": "Short project name",
  "summary": "2-3 sentence overview of what you built and how it works",
  "features": ["Concise user-facing feature", "Another feature"],
  "files": [
    {
      "name": "index.html",
      "content": "..."
    },
    {
      "name": "style.css",
      "content": "..."
    },
    {
      "name": "script.js",
      "content": "..."
    }
  ]
}

Rules:
- Output must start with { and end with }.
- No markdown fences, no commentary, no extra text.
- Code inside JSON strings must be valid and complete.
- Describe the actual delivered project in title, summary, and features.

User Request:
${state.prompt}
`
            const res = await llm.invoke(prompt)
            const data = parseJsonLoose(res.content)
            const files = Array.isArray(data.files)
                ? data.files.filter((file) => file && typeof file.name === "string" && typeof file.content === "string")
                : []
            if (!files.length) throw new Error("Code generation did not return any project files")

            await deductCredits(state.userId, "coding", "openrouter")

            return {
                ...state,
                aiResponse: buildProjectSummary({ ...data, files }, state.prompt),
                artifacts: [
                    {
                        id: Date.now(),
                        type: "Project",
                        files,
                        title: cleanText(data.title, 90) || state.prompt
                    }
                ]
            }
        }

        const messages = [
            new SystemMessage(`You are CortexAI's expert coding assistant. Help with the user's coding request accurately and completely.

Coding response rules:
- Follow the user's intent (${intent}): explain, review, debug, optimize, convert, or document the code as requested.
- Start with a direct answer: for debugging, name the root cause first; for review, lead with the most important issue; for explanation, give the core idea first.
- For debugging, explain why the bug happens and provide corrected code.
- For review or optimization, focus on meaningful improvements, tradeoffs, and corrected snippets instead of generic advice.
- Include complete, runnable code in fenced code blocks with language tags whenever code is needed.
- Never invent APIs, files, or behavior. If something depends on missing context, say exactly what is needed.

${CHATGPT_STYLE_RULES}`),
            new HumanMessage(state.prompt)
        ]

        const res = await llm.invoke(messages)
        const data = typeof res.content === "string" ? res.content : JSON.stringify(res.content)
        await deductCredits(state.userId, "coding", "openrouter")

        return {
            ...state,
            aiResponse: data,
            artifacts: []
        }
    } catch (error) {
        console.error("coding agent error:", error?.message || error)
        return {
            ...toAgentError(state, error, "failed to generate code"),
            artifacts: []
        }
    }
}
