import dns from "node:dns/promises"
import net from "node:net"
import axios from "axios"

// Image sourcing for documents/decks, in priority order:
//  1. Tavily image search (if the user saved a Tavily key)
//  2. Unsplash          (if UNSPLASH_ACCESS_KEY is set in env)
//  3. Pexels            (if PEXELS_API_KEY is set in env)
//  4. Openverse         (no key, CC-licensed real photos)
//  5. Wikimedia Commons (no key, real photos)
//  6. Gemini / Pollinations (AI-generated illustration, last resort)
// Returns an image Buffer, or null on any failure — documents must
// never fail just because an image could not be fetched.
const USER_AGENT = "CortexAI/1.0 (+https://github.com/cortexai)"

const isImageBuffer = (buf) => {
    if (!buf || buf.length < 10000) return false
    const jpeg = buf[0] === 0xff && buf[1] === 0xd8
    const png = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47
    const webp = buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP"
    const gif = buf.toString("ascii", 0, 3) === "GIF"
    return jpeg || png || webp || gif
}

const MAX_IMAGE_BYTES = 15 * 1024 * 1024
const MAX_REDIRECTS = 3

const isBlockedIpv4 = (ip) => {
    const parts = ip.split(".").map(Number)
    if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true
    const [a, b, c] = parts
    if (a === 0 || a === 10 || a === 127 || a >= 224) return true
    if (a === 100 && b >= 64 && b <= 127) return true
    if (a === 169 && b === 254) return true
    if (a === 172 && b >= 16 && b <= 31) return true
    if (a === 192 && b === 168) return true
    if (a === 192 && b === 0 && (c === 0 || c === 2)) return true
    if (a === 198 && (b === 18 || b === 19)) return true
    if (a === 198 && b === 51 && c === 100) return true
    if (a === 203 && b === 0 && c === 113) return true
    return false
}

const isBlockedIp = (ip) => {
    if (net.isIPv4(ip)) return isBlockedIpv4(ip)
    if (!net.isIPv6(ip)) return true
    const lower = ip.toLowerCase()
    if (lower === "::" || lower === "::1") return true
    if (lower.startsWith("::ffff:")) {
        const mapped = lower.slice(7)
        if (net.isIPv4(mapped)) return isBlockedIpv4(mapped)
        const hex = mapped.split(":")
        if (hex.length === 2) {
            const hi = parseInt(hex[0], 16)
            const lo = parseInt(hex[1], 16)
            if (Number.isFinite(hi) && Number.isFinite(lo)) {
                return isBlockedIpv4([hi >> 8, hi & 255, lo >> 8, lo & 255].join("."))
            }
        }
        return true
    }
    // Remaining "::"-prefixed forms (unspecified, loopback, IPv4-compatible)
    // are never valid public destinations.
    if (lower.startsWith("::")) return true
    // NAT64 (64:ff9b::/96, 64:ff9b:1::/48), 6to4 (2002::/16), Teredo
    // (2001:0::/32), discard (100::/64) and documentation (2001:db8::/32)
    // ranges are not needed for fetching stock images and can embed or route
    // to IPv4 private space, so reject them.
    if (lower.startsWith("64:ff9b:") || lower.startsWith("2002:") || lower.startsWith("2001:0:") ||
        lower.startsWith("2001:db8:") || lower.startsWith("100::")) return true
    const first = parseInt(lower.split(":")[0] || "0", 16)
    if ((first & 0xfe00) === 0xfc00) return true // fc00::/7 unique local
    if ((first & 0xffc0) === 0xfe80) return true // fe80::/10 link local
    if ((first & 0xff00) === 0xff00) return true // ff00::/8 multicast
    return false
}

// Only allow outbound image downloads to public http(s) hosts. This prevents
// SSRF if a stock-image provider ever returns a URL pointing at localhost,
// private network ranges or cloud metadata endpoints.
const assertPublicUrl = async (raw) => {
    let url
    try {
        url = new URL(raw)
    } catch {
        throw new Error("Invalid image URL")
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") {
        throw new Error("Unsupported image URL protocol")
    }
    if (url.username || url.password) throw new Error("Image URL credentials are not allowed")

    const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase()
    if (!host) throw new Error("Invalid image host")
    if (net.isIP(host)) {
        if (isBlockedIp(host)) throw new Error("Blocked image host address")
        return url
    }
    if (!host.includes(".") || host === "localhost" || /\.(localhost|local|internal)$/.test(host)) {
        throw new Error("Blocked image host")
    }

    let addresses
    try {
        addresses = await dns.lookup(host, { all: true, verbatim: true })
    } catch {
        throw new Error("Unable to resolve image host")
    }
    if (!Array.isArray(addresses) || addresses.length === 0) {
        throw new Error("Unable to resolve image host")
    }
    if (addresses.some((entry) => isBlockedIp(entry.address))) {
        throw new Error("Blocked image host address")
    }
    return url
}

const fetchBytes = async (rawUrl, { timeout = 30000, headers = {} } = {}) => {
    let target = rawUrl
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
        const url = await assertPublicUrl(target)
        const res = await axios.get(url.href, {
            responseType: "arraybuffer",
            timeout,
            maxContentLength: MAX_IMAGE_BYTES,
            maxBodyLength: MAX_IMAGE_BYTES,
            maxRedirects: 0,
            validateStatus: () => true,
            headers: { "User-Agent": USER_AGENT, ...headers }
        })
        if (res.status >= 300 && res.status < 400 && res.headers?.location) {
            if (hop === MAX_REDIRECTS) throw new Error("Too many image redirects")
            target = new URL(res.headers.location, url).href
            continue
        }
        if (res.status < 200 || res.status >= 300) {
            const err = new Error(`Image request failed (${res.status})`)
            err.status = res.status
            const retryAfter = Number(res.headers?.["retry-after"])
            if (Number.isFinite(retryAfter) && retryAfter > 0) err.retryAfterSec = retryAfter
            throw err
        }
        const buf = Buffer.from(res.data)
        return isImageBuffer(buf) ? buf : null
    }
    return null
}

// Short stock-search style query from a descriptive prompt
const toQuery = (prompt, maxWords = 6) =>
    String(prompt || "").split(/\s+/).filter(Boolean).slice(0, maxWords).join(" ")

const fromUnsplash = async (query) => {
    const key = process.env.UNSPLASH_ACCESS_KEY
    if (!key) return null
    const { data } = await axios.get("https://api.unsplash.com/search/photos", {
        params: { query, per_page: 1, orientation: "landscape" },
        headers: { Authorization: `Client-ID ${key}` },
        timeout: 20000
    })
    const url = data?.results?.[0]?.urls?.regular
    return url ? fetchBytes(url) : null
}

const fromPexels = async (query) => {
    const key = process.env.PEXELS_API_KEY
    if (!key) return null
    const { data } = await axios.get("https://api.pexels.com/v1/search", {
        params: { query, per_page: 1, orientation: "landscape" },
        headers: { Authorization: key },
        timeout: 20000
    })
    const url = data?.photos?.[0]?.src?.large
    return url ? fetchBytes(url) : null
}

const fromOpenverse = async (query) => {
    const { data } = await axios.get("https://api.openverse.org/v1/images/", {
        params: { q: query, page_size: 3, license_type: "all", filter_dead: false },
        timeout: 20000
    })
    for (const r of data?.results || []) {
        if (r?.url) {
            try {
                const buf = await fetchBytes(r.url)
                if (buf) return buf
            } catch {}
        }
    }
    return null
}

const fromWikimedia = async (query) => {
    const api = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrnamespace=6&gsrlimit=1&prop=imageinfo&iiprop=url&iiurlwidth=1280&format=json`
    const { data } = await axios.get(api, { timeout: 20000 })
    const pages = data?.query?.pages || {}
    const first = Object.values(pages)[0]
    const url = first?.imageinfo?.[0]?.thumburl || first?.imageinfo?.[0]?.url
    return url ? fetchBytes(url) : null
}


const isJpegOrPng = (buf) => {
    const jpeg = buf?.[0] === 0xff && buf?.[1] === 0xd8
    const png = buf?.[0] === 0x89 && buf?.[1] === 0x50 && buf?.[2] === 0x4e && buf?.[3] === 0x47
    return jpeg || png
}

const fromTavily = async (query, apiKey) => {
    if (!apiKey) return null
    const res = await fetch("https://api.tavily.com/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({
            api_key: apiKey,
            query,
            search_depth: "basic",
            include_images: true,
            include_image_descriptions: true,
            max_results: 5
        })
    })
    if (!res.ok) {
        console.error(`Tavily image search failed (${res.status})`)
        return null
    }
    const data = await res.json().catch(() => ({}))
    const terms = String(query || "").toLowerCase().split(/\W+/).filter((word) => word.length > 2)
    const candidates = (Array.isArray(data?.images) ? data.images : [])
        .map((image) => (typeof image === "string"
            ? { url: image, description: "" }
            : { url: image?.url, description: String(image?.description || "") }))
        .filter((image) => typeof image.url === "string" && /^https?:\/\//i.test(image.url))
        .map((image, index) => {
            const description = image.description.toLowerCase()
            const score = terms.reduce((total, term) => total + (description.includes(term) ? 1 : 0), 0)
            return { ...image, score, index }
        })
        .sort((a, b) => b.score - a.score || a.index - b.index)
        .slice(0, 8)

    for (const candidate of candidates) {
        try {
            const buf = await fetchBytes(candidate.url)
            if (buf && isJpegOrPng(buf)) return buf
        } catch {
            // Try the next image candidate.
        }
    }
    return null
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const fromPollinations = async (prompt) => {
    // Pollinations' free tier allows ~1 image per 45s per network and
    // answers 402/429/503 while limited. Immediate retries always fail
    // inside that window, so back off (honouring Retry-After when given).
    // Keep the prompt short: very long prompts are the ones rejected.
    const safePrompt = String(prompt || "").slice(0, 200)
    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(safePrompt)}`
    const backoff = [0, 5000, 15000, 30000]
    for (let attempt = 0; attempt < backoff.length; attempt++) {
        if (attempt > 0) await sleep(backoff[attempt])
        try {
            const buf = await fetchBytes(url, { timeout: 60000 })
            if (buf) return buf
            console.error(`Pollinations attempt ${attempt + 1}: response was not a valid image`)
        } catch (error) {
            console.error(`Pollinations attempt ${attempt + 1} failed:`, error?.message || error)
            const wait = error?.retryAfterSec ? Math.min(error.retryAfterSec * 1000, 45000) : null
            if (wait && attempt < backoff.length - 1) {
                backoff[attempt + 1] = Math.max(backoff[attempt + 1], wait)
            }
        }
    }
    return null
}

const fromGemini = async (prompt, userKeys = {}) => {
    const key = userKeys.google
    if (!key) return null
    for (const model of ["gemini-2.5-flash-image", "gemini-3.1-flash-image", "gemini-3-pro-image", "gemini-3.1-flash-lite-image"]) {
        try {
            const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                signal: AbortSignal.timeout(60000),
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }],
                    generationConfig: { responseModalities: ["IMAGE"] }
                })
            })
            const data = await res.json().catch(() => ({}))
            const parts = data?.candidates?.[0]?.content?.parts || []
            const img = parts.find(p => p.inlineData?.data)
            if (img) {
                const buf = Buffer.from(img.inlineData.data, "base64")
                if (isImageBuffer(buf)) return buf
            }
            if (!res.ok) {
                console.error(`Gemini image model ${model} failed (${res.status}):`, String(data?.error?.message || "").slice(0, 200))
            }
        } catch (error) {
            console.error(`Gemini image model ${model} error:`, error?.message || error)
        }
    }
    return null
}

// Pure AI generation (used by the Vision agent): Gemini first
// (user's own Google key), Pollinations as automatic fallback, and —
// when both AI sources are quota/rate limited — a real stock photo
// matching the prompt, which beats failing the request outright.
export const generateAiImage = async (prompt, userKeys = {}) => {
    const ai = (await fromGemini(prompt, userKeys)) || (await fromPollinations(prompt))
    if (ai) return ai
    const query = toQuery(prompt)
    console.error(`AI image sources exhausted for "${query}" — falling back to stock photo search`)
    for (const source of [fromUnsplash, fromPexels, fromOpenverse, fromWikimedia]) {
        try {
            const buf = await source(query)
            if (buf) return buf
        } catch (error) {
            console.error(`stock source ${source.name} failed:`, error?.message || error)
        }
    }
    return null
}

export const fetchGeneratedImage = async (prompt, userKeys = {}) => {
    if (!prompt) return null
    const query = toQuery(prompt, 8)

    if (userKeys.tavily) {
        try {
            const buf = await fromTavily(query, userKeys.tavily)
            if (buf) return buf
        } catch (error) {
            console.error("Tavily image source failed:", error?.message || error)
        }
    }

    const sources = [fromUnsplash, fromPexels, fromOpenverse, fromWikimedia]
    for (const source of sources) {
        try {
            const buf = await source(query)
            if (buf) return buf
        } catch (error) {
            console.error(`stock source ${source.name} failed:`, error?.message || error)
        }
    }
    return (await fromGemini(prompt, userKeys)) || fromPollinations(prompt)
}
