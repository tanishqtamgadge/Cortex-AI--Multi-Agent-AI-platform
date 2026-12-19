// /api/me must show the REAL credit balance, not the login-time session
// cache. Ask the auth service (internal, shared secret) for the fresh
// MongoDB profile; fall back to the session payload only if it is down.
export const getCurrentUser = async (req, res) => {
    const sessionUser = req.user
    try {
        const base = String(process.env.AUTH_SERVICE || "").replace(/\/+$/, "")
        if (base && sessionUser?.userId) {
            const response = await fetch(`${base}/user-profile`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-internal-key": process.env.INTERNAL_API_KEY || ""
                },
                body: JSON.stringify({ userId: sessionUser.userId }),
                signal: AbortSignal.timeout(10000)
            })
            if (response.ok) {
                const fresh = await response.json()
                return res.status(200).json({ ...sessionUser, ...fresh })
            }
            console.error("getCurrentUser: auth profile lookup failed with", response.status)
        }
    } catch (error) {
        console.error("getCurrentUser: auth profile lookup error:", error?.message || error)
    }
    return res.status(200).json(sessionUser)
}
