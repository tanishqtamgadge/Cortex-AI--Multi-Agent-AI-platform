import multer from "multer"

// Voice uploads are transcribed in memory and never written to disk.
// Only audio container types that MediaRecorder produces (and that the
// transcription providers accept) are allowed.
const AUDIO_EXT = {
    "audio/webm": "webm",
    "audio/mp4": "mp4",
    "audio/x-m4a": "m4a",
    "audio/m4a": "m4a",
    "audio/ogg": "ogg",
    "audio/mpeg": "mp3",
    "audio/mp3": "mp3",
    "audio/wav": "wav",
    "audio/x-wav": "wav",
    "audio/aac": "aac",
    "audio/flac": "flac"
}

const fileFilter = (req, file, cb) => {
    const mimeType = (file.mimetype || "").split(";")[0].trim().toLowerCase()
    if (Object.hasOwn(AUDIO_EXT, mimeType)) {
        file.extension = AUDIO_EXT[mimeType]
        return cb(null, true)
    }
    const error = new Error("Only audio recordings are allowed.")
    error.status = 400
    error.data = { success: false, message: error.message }
    return cb(error)
}

export const audioExtensionFor = (mimetype) =>
    AUDIO_EXT[(mimetype || "").split(";")[0].trim().toLowerCase()] || "webm"

export default multer({
    storage: multer.memoryStorage(),
    fileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024,
        files: 1,
        fields: 5,
        fieldSize: 100 * 1024
    }
})
