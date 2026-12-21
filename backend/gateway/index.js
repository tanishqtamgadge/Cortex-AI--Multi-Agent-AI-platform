import "dotenv/config"
import express from "express"
import cors from "cors"
import cookieParser from "cookie-parser"
import morgan from "morgan"
import { getCurrentUser } from "./controllers/user.controller.js"
import protect from "./middleware/auth.middleware.js"
import { serviceProxy } from "./utils/proxyWithHeader.js"
import { rateLimit } from "./utils/rateLimit.js"
import { securityHeaders } from "../shared/security/headers.js"

const port = process.env.PORT
const frontendUrl = process.env.FRONTEND_URL

const app = express()
app.disable("x-powered-by")
if (process.env.TRUST_PROXY === "true") {
    // Only enable behind a trusted reverse proxy; otherwise X-Forwarded-For
    // would be spoofable and defeat IP rate limiting.
    app.set("trust proxy", 1)
}

app.use(securityHeaders)
app.use(cors({
    origin: (origin, callback) => {
        if (!origin) return callback(null, true)
        return callback(null, Boolean(frontendUrl) && origin === frontendUrl)
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
    maxAge: 600
}))
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"))
app.use(cookieParser())

app.get("/health", (req, res) => {
    res.json({ status: "ok" })
})

// Never cache API responses, and reject cross-site state-changing calls
// (defense in depth on top of SameSite=Strict session cookies).
app.use("/api", (req, res, next) => {
    res.setHeader("Cache-Control", "no-store")
    if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next()
    const origin = req.headers.origin
    if (origin && origin !== frontendUrl) {
        return res.status(403).json({ message: "Forbidden" })
    }
    return next()
})

const authProxy = serviceProxy(process.env.AUTH_SERVICE)
const chatProxy = serviceProxy(process.env.CHAT_SERVICE)
const agentProxy = serviceProxy(process.env.AGENT_SERVICE)

const loginLimit = rateLimit({ windowSec: 10 * 60, max: 30, prefix: "rl:login", key: (req) => req.ip })
const authLimit = rateLimit({ windowSec: 60, max: 120, prefix: "rl:auth", key: (req) => req.ip })
const userLimit = rateLimit({ windowSec: 60, max: 120, prefix: "rl:user", key: (req) => req.user?.userId })

const loginGuard = (req, res, next) => {
    if (req.method === "POST" && req.path === "/login") return loginLimit(req, res, next)
    return authLimit(req, res, next)
}

const onlyAllowed = (check) => (req, res, next) => (
    check(req) ? next() : res.status(404).json({ message: "Not found" })
)

// Public auth surface: only login + logout. Internal routes such as
// /deduct-credits are never reachable from the internet.
const AUTH_ALLOWED = (req) =>
    (req.method === "POST" && req.path === "/login") ||
    (req.method === "POST" && req.path === "/logout")

// Public chat surface: everything the app uses except the internal
// save-message route.
const CHAT_LIST = /^\/(create-conversation|get-conversations)$/
const CHAT_MESSAGES = /^\/get-messages\/[a-f0-9]{24}$/i
const CHAT_DELETE = /^\/delete-conversation\/[a-f0-9]{24}$/i
const CHAT_ALLOWED = (req) =>
    (req.method === "GET" && CHAT_LIST.test(req.path)) ||
    (req.method === "POST" && req.path === "/update-conversation") ||
    (req.method === "GET" && CHAT_MESSAGES.test(req.path)) ||
    (req.method === "DELETE" && CHAT_DELETE.test(req.path))

const AGENT_ALLOWED = (req) =>
    (req.method === "POST" && req.path === "/chat") ||
    (req.method === "POST" && req.path === "/transcribe") ||
    ((req.method === "GET" || req.method === "PUT") && req.path === "/settings/api-keys") ||
    (req.method === "POST" && req.path === "/settings/api-keys/test") ||
    (req.method === "GET" && req.path === "/file-url")

app.use("/api/auth", loginGuard, onlyAllowed(AUTH_ALLOWED), authProxy)
app.use("/api/chat", protect, userLimit, onlyAllowed(CHAT_ALLOWED), chatProxy)
app.use("/api/agent", protect, userLimit, onlyAllowed(AGENT_ALLOWED), agentProxy)
app.get("/api/me", protect, userLimit, getCurrentUser)

app.get("/", (req, res) => {
    res.json({ status: "ok" })
})

app.use((err, req, res, next) => {
    console.error("gateway error:", err?.message || err)
    if (res.headersSent) return next(err)
    return res.status(500).json({ message: "Internal server error" })
})

app.listen(port, () => {
    console.log(`gateway started at ${port}`)
})
