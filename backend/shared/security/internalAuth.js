import crypto from "node:crypto"

const safeEqual = (a, b) => {
    const left = Buffer.from(String(a ?? ""), "utf8")
    const right = Buffer.from(String(b ?? ""), "utf8")
    if (!left.length || left.length !== right.length) return false
    return crypto.timingSafeEqual(left, right)
}

// Internal services trust two headers injected by the gateway:
//   x-internal-key : shared secret proving the call came through the gateway
//   x-user-id      : authenticated user id taken from the Redis session
// Requests without the secret are rejected, so hitting an internal service
// port directly can never impersonate a user.
export const requireInternalAuth = (req, res, next) => {
    const expected = process.env.INTERNAL_API_KEY
    if (!expected) {
        return res.status(503).json({ message: "Service temporarily unavailable" })
    }
    if (!safeEqual(req.headers["x-internal-key"], expected)) {
        return res.status(401).json({ message: "Unauthorized" })
    }
    return next()
}
