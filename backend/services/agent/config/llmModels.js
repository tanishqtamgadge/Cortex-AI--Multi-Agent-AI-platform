import dotenv from "dotenv"
dotenv.config()
import { ChatGroq } from "@langchain/groq"
import { ChatGoogleGenerativeAI } from "@langchain/google-genai"
import { ChatOpenRouter } from "@langchain/openrouter";
import { missingKeyError } from "../utils/userKeys.js";

const requireKey = (value, label) => {
    if (!value) throw missingKeyError(label)
    return value
}

// If the primary model is quota-limited / unavailable / missing, retry
// once on a fallback model with the same user key instead of failing the
// whole generation. Returns a proxy exposing the same .invoke surface.
const withFallback = (primary, makeFallback) => new Proxy(primary, {
    get(target, prop) {
        if (prop !== "invoke") return Reflect.get(target, prop, target)
        return async (input, options) => {
            try {
                return await target.invoke(input, options)
            } catch (error) {
                const status = error?.status ?? error?.response?.status ?? error?.error?.code
                const message = String(error?.message || "")
                const retryable = [429, 404, 500, 502, 503].includes(status) || /quota|rate.?limit|not found|unavailable/i.test(message)
                if (!retryable) throw error
                console.error(`model fallback triggered (status ${status}):`, message.slice(0, 160))
                const fallback = makeFallback()
                if (!fallback) throw error
                return fallback.invoke(input, options)
            }
        }
    }
})

// BYOK: every model is built from the requesting user's own keys.
// The server's env keys (GROQ_API_KEY etc.) are intentionally NOT used,
// so public users never consume the owner's quota.
export const getModel = async (agent, userKeys = {}) => {
    switch (agent) {
        case "coding": {
            const apiKey = requireKey(userKeys.openrouter, "OpenRouter")
            const make = (model) => new ChatOpenRouter({ apiKey, model, temperature: 0, maxTokens: 8192 })
            return withFallback(make("deepseek/deepseek-chat"), () => make("openai/gpt-4o-mini"))
        }
        case "imageAnalyzer": {
            const apiKey = requireKey(userKeys.google, "Google Gemini")
            const make = (model) => new ChatGoogleGenerativeAI({ apiKey, model })
            return withFallback(make("gemini-3.5-flash-lite"), () => make("gemini-2.5-flash-lite"))
        }
        default: {
            const apiKey = requireKey(userKeys.groq, "Groq")
            const make = (model) => new ChatGroq({ apiKey, model })
            return withFallback(make("openai/gpt-oss-120b"), () => make("openai/gpt-oss-20b"))
        }
    }
}
