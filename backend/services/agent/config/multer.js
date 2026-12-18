import crypto from "node:crypto"
import fs from "node:fs"
import path from "node:path"
import multer from "multer"

const uploadDir = path.resolve("./temp/uploads")
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true })
}

// Allowlist of upload types. The extension is derived from the validated
// mimetype, never from the client-supplied filename, and the stored name is
// a random UUID, so path traversal / overwrites are impossible.
const MIME_EXT = {
    "application/pdf": ".pdf",
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif"
}

const storage = multer.diskStorage({
    destination(req, file, cb) {
        cb(null, uploadDir)
    },
    filename(req, file, cb) {
        cb(null, `${crypto.randomUUID()}${MIME_EXT[file.mimetype]}`)
    }
})

const fileFilter = (req, file, cb) => {
    if (Object.hasOwn(MIME_EXT, file.mimetype)) {
        return cb(null, true)
    }
    const error = new Error("Only PDF and image files (JPEG, PNG, WebP, GIF) are allowed.")
    error.status = 400
    error.data = { success: false, message: error.message }
    return cb(error)
}

export default multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024,
        files: 1,
        fields: 10,
        fieldSize: 100 * 1024
    }
})
