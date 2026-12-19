import axios from "axios"

export const deductCredits = async (userId, agent) => {
    try {
        const response = await axios.post(
            `${process.env.AUTH_SERVICE}/deduct-credits`,
            { userId, agent },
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
