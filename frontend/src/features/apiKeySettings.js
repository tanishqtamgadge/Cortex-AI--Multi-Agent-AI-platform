import api from "../../utils/axios"

export const getApiKeyStatus = async () => {
    try {
        const { data } = await api.get("/api/agent/settings/api-keys")
        return data
    } catch (error) {
        return null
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
