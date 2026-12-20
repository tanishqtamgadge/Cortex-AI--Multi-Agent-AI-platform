
import api from '../../utils/axios'

async function sendMessage(payload, signal) {
    // Surface the server's real message (e.g. "Not enough credits..." or
    // "Please add your Groq API key in Settings") instead of swallowing it
    // behind a generic failure that made every error look like "not working".
    // `signal` lets the UI Stop button abort the in-flight request.
    const { data } = await api.post("/api/agent/chat", payload, { signal })
    return data
}

export default sendMessage
