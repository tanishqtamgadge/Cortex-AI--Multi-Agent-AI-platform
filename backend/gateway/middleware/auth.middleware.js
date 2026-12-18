import redis from "../../shared/redis/redis.js"

const SESSION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const OBJECT_ID = /^[a-f0-9]{24}$/i

const protect = async (req, res, next) => {
    try {
        const sessionId = req.cookies?.session
        if (typeof sessionId !== "string" || !SESSION_ID.test(sessionId)) {
            return res.status(401).json({ message: "Unauthorized" })
        }

        const raw = await redis.get(`session-${sessionId}`)
        if (!raw) {
            return res.status(401).json({ message: "Session expired. Please sign in again." })
        }

        let session = null
        try {
            session = JSON.parse(raw)
        } catch {
            session = null
        }

        if (!session || typeof session.userId !== "string" || !OBJECT_ID.test(session.userId)) {
            await redis.del(`session-${sessionId}`).catch(() => {})
            return res.status(401).json({ message: "Unauthorized" })
        }

        req.user = session
        return next()
    } catch (error) {
        console.error("protect error:", error?.message || error)
        return res.status(503).json({ message: "Service temporarily unavailable" })
    }
}

export default protect
