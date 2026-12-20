
import api from '../../utils/axios'

// Generated files are referenced by their S3 key (e.g. "pdf-<uuid>.pdf"),
// never by signed URL — signed URLs expire. Mint a fresh one on demand;
// cache promises per key for the page session.
const cache = new Map()

export const FILE_TOKEN_PREFIX = "cortex-file://"

export const fileToken = (key) => `${FILE_TOKEN_PREFIX}${key}`

export const getSignedFileUrl = (key) => {
    if (!key) return Promise.resolve("")
    if (!cache.has(key)) {
        cache.set(key, api.get("/api/agent/file-url", { params: { key } })
            .then(({ data }) => data?.url || "")
            .catch(() => {
                cache.delete(key)
                return ""
            }))
    }
    return cache.get(key)
}
