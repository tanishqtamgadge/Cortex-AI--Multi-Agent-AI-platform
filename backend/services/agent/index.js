import "dotenv/config"
import express from "express"
import connectDb from "./config/db.js"
import router from "./routes/agent.route.js"
import { securityHeaders } from "../../shared/security/headers.js"

const port = process.env.PORT

const app = express()
app.disable("x-powered-by")
app.use(securityHeaders)
app.use(express.json({ limit: "1mb" }))

app.get("/health", (req, res) => {
    res.json({ status: "ok" })
})

app.use("/", router)

app.use((err, req, res, next) => {
    if (res.headersSent) return next(err)

    if (err?.name === "MulterError") {
        if (err.code === "LIMIT_FILE_SIZE") {
            return res.status(413).json({ message: "File is too large (maximum 10 MB)." })
        }
        return res.status(400).json({ message: "Invalid file upload." })
    }

    if (err?.type === "entity.parse.failed" || err?.type === "entity.too.large") {
        return res.status(err.status || 400).json({ message: "Invalid request" })
    }

    // Known operational errors (rate limits, missing BYOK keys, bad uploads)
    if (err?.status && err?.data) {
        return res.status(err.status).json(err.data)
    }
    if (Number.isInteger(err?.status) && err.status >= 400 && err.status < 500) {
        return res.status(err.status).json({ message: err.message || "Bad request" })
    }

    console.error("agent error:", err?.message || err)
    return res.status(500).json({ message: "Internal server error" })
})

app.listen(port, process.env.HOST || "127.0.0.1", () => {
    console.log(`agent started at ${port}`)
    connectDb()
})
