import axios from "axios"

// Fail fast, before any LLM/image spend, when the user cannot afford this
// agent. Without this a 0-credit user burned a full generation and only
// then failed at deductCredits — with the real reason hidden in the UI.
export const assertCredits = async (userId, agent) => {
    try {
        const response = await axios.post(
            `${process.env.AUTH_SERVICE}/check-credits`,
            { userId, agent },
            {
                headers: { "x-internal-key": process.env.INTERNAL_API_KEY || "" },
                timeout: 10000
            }
        )
        if (!response.data?.sufficient) {
            const error = new Error(
                response.data?.success === false
                    ? (response.data?.message || "Unable to check credits")
                    : `Not enough credits. This feature needs ${response.data?.required ?? "?"} credits and you have ${response.data?.credits ?? 0} left of ${response.data?.totalCredits ?? "your allowance"}. Credits are deducted per generation using your own model keys (chat 1, search 5, coding/PDF/PPT/image 10).`
            )
            error.status = 400
            error.data = { success: false, message: error.message }
            throw error
        }
        return response.data
    } catch (error) {
        if (error?.status && error?.data) throw error
        console.error("assertCredits error:", error?.response?.status || error?.message || error)
        const wrapped = new Error(error?.response?.data?.message || "Unable to check credits")
        wrapped.status = error?.response?.status || 503
        wrapped.data = { success: false, message: wrapped.message }
        throw wrapped
    }
}

// provider = which of the user's own API keys this generation used
// ("groq" | "google" | "openrouter" | "tavily"), for the per-key usage
// breakdown in the credits popup. Auth falls back to a per-agent default.
// Best-effort undo of a deduction (e.g. upload failed after charging).
// Never throws into the caller — the original delivery error matters more.
export const refundCredits = async (userId, agent, provider, reason) => {
    try {
        const response = await axios.post(
            `${process.env.AUTH_SERVICE}/refund-credits`,
            { userId, agent, provider, reason: reason ? String(reason).slice(0, 120) : "delivery failed after deduction" },
            { headers: { "x-internal-key": process.env.INTERNAL_API_KEY || "" }, timeout: 10000 }
        )
        return Boolean(response.data?.success)
    } catch (error) {
        console.error("refundCredits error:", error?.response?.status || error?.message || error)
        return false
    }
}

export const deductCredits = async (userId, agent, provider) => {
    try {
        const response = await axios.post(
            `${process.env.AUTH_SERVICE}/deduct-credits`,
            provider ? { userId, agent, provider } : { userId, agent },
            {
                headers: { "x-internal-key": process.env.INTERNAL_API_KEY || "" },
                timeout: 10000
            }
        )
        if (!response.data?.success) {
            const error = new Error(response.data?.message || "Unable to deduct credits")
            error.status = response.status || 502
            error.data = { success: false, message: error.message }
            throw error
        }
        return response.data
    } catch (error) {
        console.error("deductCredits error:", error?.response?.status || error?.message || error)
        if (error?.status && error?.data) throw error

        const wrapped = new Error(
            error?.response?.data?.message || "Unable to process credits"
        )
        wrapped.status = error?.response?.status || 503
        wrapped.data = { success: false, message: wrapped.message }
        throw wrapped
    }
}
