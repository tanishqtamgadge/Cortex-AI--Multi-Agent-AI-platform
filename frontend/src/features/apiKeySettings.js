import api from "../../utils/axios"

export const getApiKeyStatus = async () => {
    try {
        const { data } = await api.get("/api/agent/settings/api-keys")
        return data
    } catch (error) {
        return null
    }
}

export const testApiKey = async (provider, key) => {
    try {
        const { data } = await api.post("/api/agent/settings/api-keys/test", { provider, key: key || "" })
        return data
    } catch (error) {
        return { ok: false, message: error?.response?.data?.message || "Could not test this key right now." }
    }
}

export const updateApiKeys = async (payload) => {
    try {
        const { data } = await api.put("/api/agent/settings/api-keys", payload)
        return data
    } catch (error) {
        return null
    }
}
