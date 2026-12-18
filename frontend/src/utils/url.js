const HTTP_PROTOCOLS = new Set(["http:", "https:"])
const LINK_PROTOCOLS = new Set(["http:", "https:", "mailto:"])

export const safeHttpUrl = (value, maxLength = 4096) => {
    if (typeof value !== "string" || !value || value.length > maxLength) return ""
    try {
        const url = new URL(value)
        return HTTP_PROTOCOLS.has(url.protocol) ? url.href : ""
    } catch {
        return ""
    }
}

export const safeLinkUrl = (value, maxLength = 4096) => {
    if (typeof value !== "string" || !value || value.length > maxLength) return ""
    try {
        const url = new URL(value)
        return LINK_PROTOCOLS.has(url.protocol) ? url.href : ""
    } catch {
        return ""
    }
}

// Only HTTPS URLs are allowed for embedded PDF previews/downloads.
export const safePdfUrl = (value) => {
    const url = safeHttpUrl(value)
    return url.startsWith("https://") ? url : ""
}
