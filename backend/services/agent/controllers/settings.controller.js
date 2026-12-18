import UserApiKey from "../models/userApiKey.model.js"
import { encrypt, decrypt } from "../utils/crypto.js"

const FIELDS = {
    groq: "groqKey",
    google: "googleKey",
    openrouter: "openrouterKey",
    tavily: "tavilyKey"
}

const OBJECT_ID = /^[a-f0-9]{24}$/i
const KEY_PATTERN = /^[\x21-\x7E]{8,512}$/

const getUserId = (req) => {
    const userId = req.headers["x-user-id"]
    return typeof userId === "string" && OBJECT_ID.test(userId) ? userId : null
}

const safeDecrypt = (value) => {
    if (!value) return null
    try {
        return decrypt(value)
    } catch {
        console.error("Failed to decrypt a stored API key")
        return null
    }
}

const toStatus = (doc) => {
    const status = {}
    for (const [field, dbField] of Object.entries(FIELDS)) {
        const plain = safeDecrypt(doc?.[dbField])
        status[field] = plain ? { set: true, last4: plain.slice(-4) } : { set: false }
    }
    return status
}

const serverError = (res, error, scope) => {
    console.error(`${scope} error:`, error?.message || error)
    return res.status(500).json({ message: "Internal server error" })
}

export const getApiKeyStatus = async (req, res) => {
    try {
        const userId = getUserId(req)
        if (!userId) return res.status(401).json({ message: "Unauthorized" })

        const doc = await UserApiKey.findOne({ userId }).lean()
        return res.status(200).json(toStatus(doc))
    } catch (error) {
        return serverError(res, error, "getApiKeyStatus")
    }
}

export const updateApiKeys = async (req, res) => {
    try {
        const userId = getUserId(req)
        if (!userId) return res.status(401).json({ message: "Unauthorized" })

        const body = req.body
        if (!body || typeof body !== "object" || Array.isArray(body)) {
            return res.status(400).json({ message: "Invalid request" })
        }

        const updates = {}
        for (const [field, dbField] of Object.entries(FIELDS)) {
            const raw = body[field]
            if (raw === undefined) continue
            if (typeof raw !== "string") {
                return res.status(400).json({ message: "API keys must be strings." })
            }
            const value = raw.trim()
            if (value === "") {
                updates[dbField] = null
            } else if (!KEY_PATTERN.test(value)) {
                return res.status(400).json({ message: `Invalid ${field} API key format.` })
            } else {
                updates[dbField] = encrypt(value)
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ message: "No API keys provided." })
        }

        const doc = await UserApiKey.findOneAndUpdate(
            { userId },
            { $set: updates, $setOnInsert: { userId } },
            { upsert: true, new: true }
        ).lean()

        return res.status(200).json({ success: true, keys: toStatus(doc) })
    } catch (error) {
        return serverError(res, error, "updateApiKeys")
    }
}
