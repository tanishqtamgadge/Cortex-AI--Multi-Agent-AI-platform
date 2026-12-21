
import api from '../../utils/axios'

// Cloud speech-to-text via the backend (/api/agent/transcribe), which
// uses the user's own saved Groq API key. Throws when no key is saved
// or the provider fails — callers fall back to the on-device Whisper
// model in that case. Returns the transcribed text (may be empty for
// silence).
async function transcribeAudio(blob) {
    const type = blob.type || "audio/webm"
    const cleanType = type.includes("mp4")
        ? "audio/mp4"
        : type.includes("ogg")
          ? "audio/ogg"
          : "audio/webm"
    const extension = cleanType.split("/")[1]

    const formData = new FormData()
    formData.append("audio", new Blob([blob], { type: cleanType }), `voice.${extension}`)

    const { data } = await api.post("/api/agent/transcribe", formData, { timeout: 60000 })
    return data?.text || ""
}

export default transcribeAudio
