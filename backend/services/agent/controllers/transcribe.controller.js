import { getUserKeys } from "../utils/userKeys.js"
import { audioExtensionFor } from "../config/multerAudio.js"

const OBJECT_ID = /^[a-f0-9]{24}$/i

const getUserId = (req) => {
    const userId = req.headers["x-user-id"]
    return typeof userId === "string" && OBJECT_ID.test(userId) ? userId : null
}

// Speech-to-text via the user's own Groq API key (free tier,
// whisper-large-v3-turbo). Deliberately does NOT deduct Cortex credits:
// it spends the provider's own free quota, and the frontend falls back
// to the free on-device Whisper model whenever no Groq key is saved or
// the provider call fails.
export const transcribeAudio = async (req, res) => {
    try {
        const userId = getUserId(req)
        if (!userId) return res.status(401).json({ message: "Unauthorized" })

        if (!req.file?.buffer?.length) {
            return res.status(400).json({ success: false, message: "No audio recording provided." })
        }

        const { groq } = await getUserKeys(userId)
        if (!groq) {
            return res.status(400).json({
                success: false,
                code: "NO_GROQ_KEY",
                message: "Add your Groq API key in API Keys settings for cloud voice transcription."
            })
        }

        const mimeType = (req.file.mimetype || "audio/webm").split(";")[0].trim().toLowerCase()
        const form = new FormData()
        form.append("file", new Blob([req.file.buffer], { type: mimeType }), `voice.${audioExtensionFor(mimeType)}`)
        form.append("model", "whisper-large-v3-turbo")

        const response = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
            method: "POST",
            headers: { Authorization: `Bearer ${groq}` },
            body: form,
            signal: AbortSignal.timeout(60000)
        })

        if (!response.ok) {
            console.error("Groq transcription failed with status", response.status)
            return res.status(502).json({
                success: false,
                message: "Voice transcription provider failed. Please try again."
            })
        }

        const data = await response.json()
        return res.status(200).json({ text: (data?.text || "").trim() })
    } catch (error) {
        console.error("transcribeAudio error:", error?.name, error?.message || error)
        return res.status(502).json({
            success: false,
            message: "Voice transcription is unavailable right now. Please try again."
        })
    }
}
