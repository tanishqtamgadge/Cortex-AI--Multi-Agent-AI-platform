import crypto from "node:crypto"
import { getAuth } from "firebase-admin/auth"
import { app } from "../config/firebase.js"
import User from "../models/user.model.js"
import CreditLedger from "../models/creditLedger.model.js"
import redis from "../../../shared/redis/redis.js"

const SESSION_TTL = 7 * 24 * 60 * 60
const OBJECT_ID = /^[a-f0-9]{24}$/i
const SESSION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Credits deducted per successful generation, by agent/model used.
// (A search request costs 5 for search + 1 for the chat answer = 6 total.)
const COST = {
    chat: 1,
    search: 5,
    coding: 10,
    pdf: 10,
    ppt: 10,
    vision: 10
}

// Which of the user's own API keys each agent's cost is attributed to, for
// the per-key usage breakdown. Callers may override with an explicit
// provider (the agent service does, per call site).
const PROVIDERS = ["groq", "google", "openrouter", "tavily"]
const PROVIDER_BY_AGENT = {
    chat: "groq",
    search: "tavily",
    coding: "openrouter",
    pdf: "groq",
    ppt: "groq",
    vision: "google"
}

const normalizeProviderUsage = (usage, totalCredits) => {
    const total = Math.max(1, totalCredits || 1)
    const out = {}
    for (const p of PROVIDERS) {
        const used = Math.max(0, Number(usage?.[p]) || 0)
        out[p] = { used, percent: Math.min(100, +((used / total) * 100).toFixed(2)) }
    }
    return out
}

const cookieOptions = () => {
    const configuredSameSite = String(process.env.COOKIE_SAMESITE || "strict").toLowerCase()
    const sameSite = ["strict", "lax", "none"].includes(configuredSameSite)
        ? configuredSameSite
        : "strict"

    return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" ||
        process.env.COOKIE_SECURE === "true" ||
        sameSite === "none",
    sameSite,
    path: "/"
    }
}

const sessionPayload = (user) => JSON.stringify({
    userId: String(user._id),
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    plan: user.plan,
    credits: user.credits,
    totalCredits: user.totalCredits,
    planExpiresAt: user.planExpiresAt
})

const publicUser = (user) => {
    const totalCredits = user.totalCredits ?? 0
    const usedCredits = Math.max(0, totalCredits - (user.credits ?? 0))
    return {
        _id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        plan: user.plan,
        credits: user.credits,
        totalCredits: user.totalCredits,
        usedCredits,
        usedPercent: totalCredits > 0 ? +((usedCredits / totalCredits) * 100).toFixed(2) : 0,
        providerUsage: normalizeProviderUsage(user.providerUsage, totalCredits),
        planExpiresAt: user.planExpiresAt
    }
}

export const login = async (req, res) => {
    try {
        const token = req.body?.token
        if (typeof token !== "string" || !token || token.length > 4096) {
            return res.status(400).json({ message: "Invalid request" })
        }

        let decoded
        try {
            decoded = await getAuth(app).verifyIdToken(token, true)
        } catch {
            return res.status(401).json({ message: "Sign-in failed. Please try again." })
        }

        let user = await User.findOne({ firebaseUid: decoded.uid })
        if (!user) {
            user = await User.create({
                firebaseUid: decoded.uid,
                name: decoded.name,
                email: decoded.email,
                avatar: decoded.picture
            })
        }

        const sessionId = crypto.randomUUID()

        // Rotate: invalidate any session previously issued for this account.
        const previousSessionId = await redis.get(`user-session-${user._id}`)
        if (previousSessionId && SESSION_ID.test(previousSessionId)) {
            await redis.del(`session-${previousSessionId}`)
        }

        await redis.set(`user-session-${user._id}`, sessionId, "EX", SESSION_TTL)
        await redis.set(`session-${sessionId}`, sessionPayload(user), "EX", SESSION_TTL)

        res.cookie("session", sessionId, {
            ...cookieOptions(),
            maxAge: SESSION_TTL * 1000
        })

        return res.status(200).json(publicUser(user))
    } catch (error) {
        console.error("login error:", error?.message || error)
        return res.status(500).json({ message: "Sign-in is temporarily unavailable. Please try again." })
    }
}

export const logOut = async (req, res) => {
    try {
        const sessionId = req.cookies?.session
        if (typeof sessionId === "string" && SESSION_ID.test(sessionId)) {
            const raw = await redis.get(`session-${sessionId}`)
            if (raw) {
                try {
                    const session = JSON.parse(raw)
                    if (session?.userId) {
                        const current = await redis.get(`user-session-${session.userId}`)
                        if (current === sessionId) {
                            await redis.del(`user-session-${session.userId}`)
                        }
                    }
                } catch {}
            }
            await redis.del(`session-${sessionId}`)
        }

        res.clearCookie("session", cookieOptions())
        return res.status(200).json({ message: "logout successfully" })
    } catch (error) {
        console.error("logout error:", error?.message || error)
        return res.status(500).json({ message: "Unable to log out right now. Please try again." })
    }
}

// Internal-only endpoint: lets the agent fail fast (before spending an
// LLM/image call) when the user cannot afford the requested agent.
export const checkCredits = async (req, res) => {
    try {
        const { userId, agent } = req.body || {}
        if (typeof userId !== "string" || !OBJECT_ID.test(userId)) {
            return res.status(400).json({ message: "Invalid user" })
        }
        if (typeof agent !== "string" || !Object.hasOwn(COST, agent)) {
            return res.status(400).json({ message: "Invalid agent" })
        }
        const user = await User.findOne({ _id: userId }, { credits: 1, totalCredits: 1 }).lean()
        if (!user) return res.status(404).json({ message: "User not found" })
        const requiredCredits = COST[agent]
        return res.status(200).json({
            success: true,
            credits: user.credits,
            totalCredits: user.totalCredits,
            usedCredits: Math.max(0, (user.totalCredits ?? 0) - user.credits),
            required: requiredCredits,
            sufficient: user.credits >= requiredCredits
        })
    } catch (error) {
        console.error("checkCredits error:", error?.message || error)
        return res.status(500).json({ message: "Unable to process request" })
    }
}

// Internal-only endpoint: fresh profile (incl. real credit balance) from
// MongoDB, so the sidebar never shows the stale login-time session cache.
export const getUserProfile = async (req, res) => {
    try {
        const { userId } = req.body || {}
        if (typeof userId !== "string" || !OBJECT_ID.test(userId)) {
            return res.status(400).json({ message: "Invalid user" })
        }
        const user = await User.findOne({ _id: userId }).lean()
        if (!user) return res.status(404).json({ message: "User not found" })
        const recentTransactions = await CreditLedger.find({ userId })
            .sort({ createdAt: -1 })
            .limit(10)
            .lean()
            .catch(() => [])
        return res.status(200).json({
            ...publicUser(user),
            recentTransactions: recentTransactions.map((t) => ({
                agent: t.agent,
                provider: t.provider,
                credits: t.credits,
                type: t.type,
                createdAt: t.createdAt
            }))
        })
    } catch (error) {
        console.error("getUserProfile error:", error?.message || error)
        return res.status(500).json({ message: "Unable to process request" })
    }
}

const syncSession = async (user) => {
    try {
        const sessionId = await redis.get(`user-session-${user._id}`)
        if (sessionId && SESSION_ID.test(sessionId)) {
            const sessionKey = `session-${sessionId}`
            const ttl = await redis.ttl(sessionKey)
            if (ttl > 0) await redis.set(sessionKey, sessionPayload(user), "EX", ttl)
        }
    } catch {}
}

const writeLedger = async (entry) => {
    try {
        await CreditLedger.create(entry)
    } catch (error) {
        console.error("credit ledger write failed:", error?.message || error)
    }
}

// Internal-only endpoint: called by the agent service with the shared secret.
export const deductCredits = async (req, res) => {
    try {
        const { userId, agent, provider } = req.body || {}
        if (typeof userId !== "string" || !OBJECT_ID.test(userId)) {
            return res.status(400).json({ message: "Invalid user" })
        }
        if (typeof agent !== "string" || !Object.hasOwn(COST, agent)) {
            return res.status(400).json({ message: "Invalid agent" })
        }
        const providerKey = PROVIDERS.includes(provider) ? provider : PROVIDER_BY_AGENT[agent]

        const requiredCredits = COST[agent]
        const user = await User.findOneAndUpdate(
            { _id: userId, credits: { $gte: requiredCredits } },
            { $inc: { credits: -requiredCredits, [`providerUsage.${providerKey}`]: requiredCredits } },
            { new: true }
        )

        if (!user) {
            const exists = await User.exists({ _id: userId })
            return exists
                ? res.status(400).json({ message: "Not enough credits." })
                : res.status(404).json({ message: "User not found" })
        }

        await syncSession(user)
        await writeLedger({
            userId: String(user._id), agent, provider: providerKey,
            credits: requiredCredits, type: "deduct", balanceAfter: user.credits
        })

        return res.status(200).json({
            success: true,
            credits: user.credits,
            provider: providerKey,
            providerUsage: normalizeProviderUsage(user.providerUsage, user.totalCredits)
        })
    } catch (error) {
        console.error("deductCredits error:", error?.message || error)
        return res.status(500).json({ message: "Unable to process request" })
    }
}

// Internal-only endpoint: undo a deduction when a charged generation
// fails after the charge (e.g. S3 upload fails). Pool and the per-provider
// counter are both restored and the refund is written to the ledger.
export const refundCredits = async (req, res) => {
    try {
        const { userId, agent, provider, reason } = req.body || {}
        if (typeof userId !== "string" || !OBJECT_ID.test(userId)) {
            return res.status(400).json({ message: "Invalid user" })
        }
        if (typeof agent !== "string" || !Object.hasOwn(COST, agent)) {
            return res.status(400).json({ message: "Invalid agent" })
        }
        const providerKey = PROVIDERS.includes(provider) ? provider : PROVIDER_BY_AGENT[agent]
        const amount = COST[agent]
        const user = await User.findOneAndUpdate(
            { _id: userId },
            { $inc: { credits: amount, [`providerUsage.${providerKey}`]: -amount } },
            { new: true }
        )
        if (!user) return res.status(404).json({ message: "User not found" })
        // providerUsage must never go negative after a refund race
        const usage = user.providerUsage?.[providerKey] ?? 0
        if (usage < 0) {
            await User.updateOne({ _id: user._id }, { $set: { [`providerUsage.${providerKey}`]: 0 } })
        }
        await syncSession(user)
        await writeLedger({
            userId: String(user._id), agent, provider: providerKey,
            credits: amount, type: "refund", balanceAfter: user.credits,
            reason: typeof reason === "string" ? reason.slice(0, 200) : undefined
        })
        return res.status(200).json({ success: true, credits: user.credits })
    } catch (error) {
        console.error("refundCredits error:", error?.message || error)
        return res.status(500).json({ message: "Unable to process request" })
    }
}
