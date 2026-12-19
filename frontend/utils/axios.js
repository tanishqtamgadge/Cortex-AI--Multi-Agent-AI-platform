import axios from "axios";

const configuredServerUrl = import.meta.env.VITE_SERVER_URL?.trim()

if (!configuredServerUrl && import.meta.env.PROD) {
    throw new Error("VITE_SERVER_URL must be configured for production builds")
}

const api=axios.create({
    baseURL:(configuredServerUrl || "http://localhost:8000").replace(/\/+$/, ""),
    withCredentials:true
})

export default api

