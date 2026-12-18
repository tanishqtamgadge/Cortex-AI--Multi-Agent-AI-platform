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

// BYOK: every model is built from the requesting user's own keys.
// The server's env keys (GROQ_API_KEY etc.) are intentionally NOT used,
// so public users never consume the owner's quota.
export const getModel = async (agent, userKeys = {}) => {
    switch (agent) {
        case "coding":
            return new ChatOpenRouter({
                apiKey: requireKey(userKeys.openrouter, "OpenRouter"),
                model: "deepseek/deepseek-chat",
                temperature: 0,
                maxTokens: 8192
            });
        case "imageAnalyzer":
            return new ChatGoogleGenerativeAI({
                apiKey: requireKey(userKeys.google, "Google Gemini"),
                model: "gemini-3.5-flash-lite"
            });
        default:
            return new ChatGroq({
                apiKey: requireKey(userKeys.groq, "Groq"),
                model: "openai/gpt-oss-120b"
            });
    }
}
