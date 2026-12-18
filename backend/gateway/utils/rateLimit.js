import redis from "../../shared/redis/redis.js"

// Fixed-window rate limiter backed by the shared Redis instance.
export const rateLimit = ({ windowSec, max, prefix, key }) => async (req, res, next) => {
    try {
        const id = String(key(req) || req.ip || "unknown")
        const redisKey = `${prefix}:${id}`
        const count = await redis.incr(redisKey)
        if (count === 1) {
            await redis.expire(redisKey, windowSec)
        }
        if (count > max) {
            const ttl = await redis.ttl(redisKey)
            res.setHeader("Retry-After", String(Math.max(1, ttl)))
            return res.status(429).json({ message: "Too many requests. Please try again later." })
        }
        return next()
    } catch (error) {
        console.error("rateLimit error:", error?.message || error)
        return res.status(503).json({ message: "Service temporarily unavailable" })
    }
}
