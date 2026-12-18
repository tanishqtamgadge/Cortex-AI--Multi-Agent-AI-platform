import axios from "axios"

const OBJECT_ID = /^[a-f0-9]{24}$/i

export const getMessages = async (conversationId, userId) => {
    if (typeof conversationId !== "string" || !OBJECT_ID.test(conversationId)) return []
    if (typeof userId !== "string" || !OBJECT_ID.test(userId)) return []

    try {
        const { data } = await axios.get(`${process.env.CHAT_SERVICE}/get-messages/${conversationId}`, {
            headers: {
                "x-internal-key": process.env.INTERNAL_API_KEY || "",
                "x-user-id": userId
            },
            timeout: 10000
        })
        return Array.isArray(data) ? data : []
    } catch (error) {
        if (error?.response?.status !== 404) {
            console.error("getMessages error:", error?.message || error)
        }
        return []
    }
}
