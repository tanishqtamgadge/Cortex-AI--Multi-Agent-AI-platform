import { getFromS3 } from "../utils/getFromS3.js"

// Generated files are stored by S3 key, never by signed URL (those expire).
// This endpoint mints a fresh signed URL on demand so old conversations
// keep working. Keys are always server-generated `pdf|ppt|image-<uuid>.<ext>`.
const FILE_KEY = /^(pdf|ppt|image)-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|pptx|jpg|jpeg|png|webp)$/i
const OBJECT_ID = /^[a-f0-9]{24}$/i

export const getFileUrl = async (req, res) => {
    try {
        const userId = req.headers["x-user-id"]
        if (typeof userId !== "string" || !OBJECT_ID.test(userId)) {
            return res.status(401).json({ message: "Unauthorized" })
        }
        const key = String(req.query?.key || "")
        if (!FILE_KEY.test(key)) {
            return res.status(400).json({ message: "Invalid file key." })
        }
        const url = await getFromS3(key, 24 * 60 * 60)
        res.setHeader("Cache-Control", "no-store")
        return res.status(200).json({ url, key })
    } catch (error) {
        console.error("getFileUrl error:", error?.message || error)
        return res.status(500).json({ message: "Could not create file link." })
    }
}
