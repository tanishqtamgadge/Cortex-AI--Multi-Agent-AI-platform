import proxy from "express-http-proxy"

const STRIPPED_HEADERS = new Set(["x-user-id", "x-internal-key", "cookie", "authorization"])

// Forward requests to an internal service. Always strips client-supplied
// identity headers, cookies and authorization, then attaches the shared
// internal secret plus the verified session user id. Internal services never
// trust raw client headers.
export const serviceProxy = (serviceUrl) => {
    if (!serviceUrl) {
        throw new Error("Service URL is not configured")
    }
    return proxy(serviceUrl, {
        proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
            const headers = { ...(proxyReqOpts.headers || {}) }
            for (const name of Object.keys(headers)) {
                if (STRIPPED_HEADERS.has(name.toLowerCase())) {
                    delete headers[name]
                }
            }
            headers["x-internal-key"] = process.env.INTERNAL_API_KEY || ""
            if (srcReq.user?.userId) {
                headers["x-user-id"] = String(srcReq.user.userId)
            }
            proxyReqOpts.headers = headers
            return proxyReqOpts
        },
        proxyErrorHandler: (err, res, next) => {
            console.error("proxy error:", err?.message || err)
            if (res.headersSent) return next(err)
            return res.status(502).json({ message: "Service temporarily unavailable" })
        }
    })
}

export const proxyWithHeader = serviceProxy
