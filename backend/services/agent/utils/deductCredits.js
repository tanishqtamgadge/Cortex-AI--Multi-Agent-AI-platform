import axios from "axios"

export const deductCredits = async (userId, agent) => {
    try {
        const { data } = await axios.post(
            `${process.env.AUTH_SERVICE}/deduct-credits`,
            { userId, agent },
            {
                headers: { "x-internal-key": process.env.INTERNAL_API_KEY || "" },
                timeout: 10000
            }
        )
        return data
    } catch (error) {
        console.error("deductCredits error:", error?.response?.status || error?.message || error)
        return null
    }
}
