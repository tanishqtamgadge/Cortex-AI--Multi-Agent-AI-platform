import UserApiKey from "../models/userApiKey.model.js"
import { decrypt } from "./crypto.js"

export const missingKeyError = (label) => {
    const error = new Error(`Please add your ${label} API key in Settings to use this feature.`)
    error.status = 400
    error.data = { success: false, message: error.message }
    return error
}

export const getUserKeys = async (userId) => {
    if (!userId) return {}

    const doc = await UserApiKey.findOne({ userId }).lean()
    if (!doc) return {}

    return {
        groq: decrypt(doc.groqKey),
        google: decrypt(doc.googleKey),
        openrouter: decrypt(doc.openrouterKey),
        tavily: decrypt(doc.tavilyKey)
    }
}
