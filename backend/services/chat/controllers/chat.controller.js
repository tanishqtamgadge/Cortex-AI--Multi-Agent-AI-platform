import Conversation from "../models/coversation.model.js"
import Message from "../models/message.model.js"
import redis from "../../../shared/redis/redis.js"

const OBJECT_ID = /^[a-f0-9]{24}$/i
const MAX_TITLE = 200
const MAX_CONTENT = 200000
const MAX_IMAGES = 20
const MAX_ARTIFACTS = 5
const MAX_FILES = 20
const MAX_FILE_CONTENT = 500000

const isId = (value) => typeof value === "string" && OBJECT_ID.test(value)
const isHttpUrl = (value) => {
    if (typeof value !== "string" || !value || value.length > 4096) return false
    try {
        const url = new URL(value)
        return url.protocol === "https:" || url.protocol === "http:"
    } catch {
        return false
    }
}

// Strip control characters that should never be stored/rendered (keeps tab,
// newline and carriage return).
const cleanText = (value, max) => typeof value === "string"
    ? value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").slice(0, max)
    : ""

const getUserId = (req) => {
    const userId = req.headers["x-user-id"]
    return isId(userId) ? userId : null
}

const sanitizeImages = (images) => {
    if (images === undefined || images === null) return []
    if (!Array.isArray(images)) return null
    const urls = []
    for (const image of images) {
        if (isHttpUrl(image)) urls.push(image.slice(0, 4096))
        if (urls.length >= MAX_IMAGES) break
    }
    return urls
}

const sanitizeArtifacts = (artifacts) => {
    if (artifacts === undefined || artifacts === null) return []
    if (!Array.isArray(artifacts) || artifacts.length > MAX_ARTIFACTS) return null
    const clean = []
    for (const artifact of artifacts) {
        if (!artifact || typeof artifact !== "object" || Array.isArray(artifact)) return null

        const id = typeof artifact.id === "number" && Number.isFinite(artifact.id) ? artifact.id : Date.now()
        const type = cleanText(artifact.type, 32).replace(/[^a-zA-Z0-9 _-]/g, "").trim() || "File"
        const title = cleanText(artifact.title, 300).trim()

        let url = ""
        if (artifact.url !== undefined && artifact.url !== null && artifact.url !== "") {
            if (!isHttpUrl(artifact.url)) return null
            url = artifact.url.slice(0, 4096)
        }

        let files = []
        if (artifact.files !== undefined) {
            if (!Array.isArray(artifact.files) || artifact.files.length > MAX_FILES) return null
            for (const file of artifact.files) {
                if (!file || typeof file !== "object" || Array.isArray(file)) return null
                const name = cleanText(file.name, 120).replace(/[\\/]/g, "_").trim() || "file"
                const content = typeof file.content === "string" ? file.content.slice(0, MAX_FILE_CONTENT) : ""
                files.push({ name, content })
            }
        }

        // Preserve the permanent S3 key so expired signed URLs in old
        // conversations can be re-signed on read instead of dying.
        let fileKey = ""
        if (artifact.fileKey !== undefined && artifact.fileKey !== null && artifact.fileKey !== "") {
            if (typeof artifact.fileKey !== "string" || !/^[A-Za-z0-9._-]+$/.test(artifact.fileKey) || artifact.fileKey.includes("..")) return null
            fileKey = artifact.fileKey.slice(0, 200)
        }

        clean.push({ id, type, title, url, fileKey, files })
    }
    return clean
}

const serverError = (res, error, scope) => {
    console.error(`${scope} error:`, error?.message || error)
    return res.status(500).json({ message: "Internal server error" })
}

export const createConversation = async (req, res) => {
    try {
        const userId = getUserId(req)
        if (!userId) return res.status(401).json({ message: "Unauthorized" })

        const conversation = await Conversation.create({ userId })
        return res.status(200).json(conversation)
    } catch (error) {
        return serverError(res, error, "createConversation")
    }
}

export const getConversations = async (req, res) => {
    try {
        const userId = getUserId(req)
        if (!userId) return res.status(401).json({ message: "Unauthorized" })

        const conversations = await Conversation.find({ userId }).sort({ updatedAt: -1 })
        return res.status(200).json(conversations)
    } catch (error) {
        return serverError(res, error, "getConversations")
    }
}

export const updateConversation = async (req, res) => {
    try {
        const userId = getUserId(req)
        if (!userId) return res.status(401).json({ message: "Unauthorized" })

        const { id } = req.body || {}
        if (!isId(id)) return res.status(400).json({ message: "Invalid conversation." })

        const title = cleanText(req.body?.title, 2000).replace(/\s+/g, " ").trim().slice(0, MAX_TITLE)
        if (!title) return res.status(400).json({ message: "Title is required." })

        const conversation = await Conversation.findOneAndUpdate(
            { _id: id, userId },
            { $set: { title } },
            { new: true }
        )
        if (!conversation) return res.status(404).json({ message: "Conversation not found" })

        return res.status(200).json(conversation)
    } catch (error) {
        return serverError(res, error, "updateConversation")
    }
}

// Used by the agent service (through the gateway-injected internal identity)
// as well as internally; ownership is always verified before writing.
export const saveMessage = async (req, res) => {
    try {
        const userId = getUserId(req)
        if (!userId) return res.status(401).json({ message: "Unauthorized" })

        const { conversationId, role, content } = req.body || {}
        if (!isId(conversationId)) return res.status(400).json({ message: "Invalid conversation." })
        if (role !== "user" && role !== "assistant") return res.status(400).json({ message: "Invalid role." })
        if (typeof content !== "string" || content.length > MAX_CONTENT) {
            return res.status(400).json({ message: "Invalid message content." })
        }

        const images = sanitizeImages(req.body?.images)
        const artifacts = sanitizeArtifacts(req.body?.artifacts)
        if (images === null || artifacts === null) {
            return res.status(400).json({ message: "Invalid attachments." })
        }

        const owns = await Conversation.exists({ _id: conversationId, userId })
        if (!owns) return res.status(404).json({ message: "Conversation not found" })

        const message = await Message.create({
            conversationId,
            role,
            content,
            images,
            artifacts
        })
        return res.status(200).json(message)
    } catch (error) {
        return serverError(res, error, "saveMessage")
    }
}

export const getMessages = async (req, res) => {
    try {
        const userId = getUserId(req)
        if (!userId) return res.status(401).json({ message: "Unauthorized" })

        const { conversationId } = req.params
        if (!isId(conversationId)) return res.status(400).json({ message: "Invalid conversation." })

        const owns = await Conversation.exists({ _id: conversationId, userId })
        if (!owns) return res.status(404).json({ message: "Conversation not found" })

        const messages = await Message.find({ conversationId }).sort({ createdAt: 1 })
        return res.status(200).json(messages)
    } catch (error) {
        return serverError(res, error, "getMessages")
    }
}

export const deleteConversation = async (req, res) => {
    try {
        const userId = getUserId(req)
        if (!userId) return res.status(401).json({ message: "Unauthorized" })

        const { id } = req.params
        if (!isId(id)) return res.status(400).json({ message: "Invalid conversation." })

        const conversation = await Conversation.findOneAndDelete({ _id: id, userId })
        if (!conversation) return res.status(404).json({ message: "Conversation not found" })

        const { deletedCount } = await Message.deleteMany({ conversationId: id })

        await redis.del(`messages-${userId}-${id}`, `messages-${id}`).catch(() => {})

        return res.status(200).json({ success: true, deletedMessages: deletedCount })
    } catch (error) {
        return serverError(res, error, "deleteConversation")
    }
}
