import fs from "node:fs/promises"
import axios from "axios"
import { graph } from "../graph/graph.js"
import { addMessage } from "../config/memory.js"
import { detectUploadedMime } from "../utils/fileValidation.js"

const ALLOWED_AGENTS = new Set(["auto", "chat", "search", "coding", "pdf", "ppt", "vision"])
const OBJECT_ID = /^[a-f0-9]{24}$/i
const MAX_PROMPT = 20000

const internalHeaders = (userId) => ({
    "x-internal-key": process.env.INTERNAL_API_KEY || "",
    "x-user-id": userId
})

const removeFile = async (file) => {
    if (file?.path) {
        await fs.rm(file.path, { force: true }).catch(() => {})
    }
}

const postChat = (path, payload, userId) => axios.post(`${process.env.CHAT_SERVICE}${path}`, payload, {
    headers: internalHeaders(userId),
    timeout: 15000,
    maxBodyLength: 5 * 1024 * 1024,
    maxContentLength: 5 * 1024 * 1024,
    validateStatus: () => true
})

const sanitizeName = (name) => String(name || "file")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/^.*[\\/]/, "")
    .trim()
    .slice(0, 120) || "file"

export const agent = async (req, res, next) => {
    const file = req.file
    try {
        const userId = req.headers["x-user-id"]
        if (typeof userId !== "string" || !OBJECT_ID.test(userId)) {
            await removeFile(file)
            return res.status(401).json({ message: "Unauthorized" })
        }

        const prompt = typeof req.body?.prompt === "string" ? req.body.prompt.trim() : ""
        const conversationId = req.body?.conversationId
        const requestedAgent = typeof req.body?.agent === "string" && req.body.agent.trim()
            ? req.body.agent.trim().toLowerCase()
            : "auto"

        if (!prompt || prompt.length > MAX_PROMPT) {
            await removeFile(file)
            return res.status(400).json({ message: `Prompt must be between 1 and ${MAX_PROMPT} characters.` })
        }
        if (typeof conversationId !== "string" || !OBJECT_ID.test(conversationId)) {
            await removeFile(file)
            return res.status(400).json({ message: "Invalid conversation." })
        }
        if (!ALLOWED_AGENTS.has(requestedAgent)) {
            await removeFile(file)
            return res.status(400).json({ message: "Unsupported agent." })
        }

        if (file) {
            let detected = null
            try {
                detected = await detectUploadedMime(file.path)
            } catch {
                detected = null
            }
            if (!detected || detected !== file.mimetype) {
                await removeFile(file)
                return res.status(400).json({ message: "Unsupported or invalid file." })
            }
            file.mimetype = detected
            file.originalname = sanitizeName(file.originalname)
        }

        // Saving the first message also verifies that the conversation exists
        // and belongs to this user (the chat service returns 404 otherwise).
        const savedUserMessage = await postChat("/save-message", {
            conversationId,
            role: "user",
            content: prompt
        }, userId)

        if (savedUserMessage.status === 404) {
            await removeFile(file)
            return res.status(404).json({ message: "Conversation not found" })
        }
        if (savedUserMessage.status !== 200) {
            await removeFile(file)
            return res.status(502).json({ message: "Unable to save message" })
        }

        let result
        try {
            result = await graph.invoke({
                prompt,
                conversationId,
                agent: requestedAgent,
                userId,
                file
            })
        } finally {
            await removeFile(file)
        }

        if (Number.isInteger(result?.errorStatus)) {
            return res.status(result.errorStatus).json({
                message: result.aiResponse || "Agent request failed"
            })
        }

        await addMessage(conversationId, userId, "user", prompt).catch(() => {})
        await addMessage(conversationId, userId, "assistant", result?.aiResponse).catch(() => {})

        const savedAssistantMessage = await postChat("/save-message", {
            conversationId,
            role: "assistant",
            content: typeof result?.aiResponse === "string" ? result.aiResponse : "",
            images: Array.isArray(result?.images) ? result.images : [],
            artifacts: Array.isArray(result?.artifacts) ? result.artifacts : []
        }, userId)
        if (savedAssistantMessage.status !== 200) {
            console.error("Failed to save assistant message:", savedAssistantMessage.status)
        }

        return res.status(200).json({
            answer: result?.aiResponse,
            images: result?.images,
            artifacts: result?.artifacts
        })
    } catch (error) {
        await removeFile(file)
        return next(error)
    }
}
