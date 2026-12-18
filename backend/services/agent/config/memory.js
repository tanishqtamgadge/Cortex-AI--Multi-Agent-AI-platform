import redis from "../../../shared/redis/redis.js"
import { getMessages } from "../utils/getMessages.js"

const cacheKey = (conversationId, userId) => `messages-${userId}-${conversationId}`

export const getMemory = async (conversationId, userId) => {
    const key = cacheKey(conversationId, userId)
    const cached = await redis.get(key)
    if (cached) {
        try {
            const parsed = JSON.parse(cached)
            if (Array.isArray(parsed)) return parsed
        } catch {}
    }

    const messages = await getMessages(conversationId, userId)
    await redis.set(key, JSON.stringify(messages), "EX", 24 * 60 * 60)
    return messages
}

export const addMessage = async (conversationId, userId, role, content) => {
    const key = cacheKey(conversationId, userId)
    const rawMessages = await redis.get(key)
    let messages = []
    if (rawMessages) {
        try {
            const parsed = JSON.parse(rawMessages)
            if (Array.isArray(parsed)) messages = parsed
        } catch {}
    }

    messages.push({ role, content })
    if (messages.length > 20) {
        messages.shift()
    }

    await redis.set(key, JSON.stringify(messages))
}
