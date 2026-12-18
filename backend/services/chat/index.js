import "dotenv/config"
import express from "express"
import connectDb from "./config/db.js"
import router from "./routes/chat.routes.js"
import { securityHeaders } from "../../shared/security/headers.js"

const port = process.env.PORT

const app = express()
app.disable("x-powered-by")
app.use(securityHeaders)
app.use(express.json({ limit: "5mb" }))

app.get("/health", (req, res) => {
    res.json({ status: "ok" })
})

app.use("/", router)

app.use((err, req, res, next) => {
    if (err?.type === "entity.parse.failed" || err?.type === "entity.too.large") {
        return res.status(err.status || 400).json({ message: "Invalid request" })
    }
    console.error("chat error:", err?.message || err)
    if (res.headersSent) return next(err)
    return res.status(500).json({ message: "Internal server error" })
})

app.listen(port, process.env.HOST || "127.0.0.1", () => {
    console.log(`chat started at ${port}`)
    connectDb()
})
