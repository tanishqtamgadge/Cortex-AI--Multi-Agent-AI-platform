import fs from "node:fs/promises"

const matchMagic = (buf) => {
    if (buf.length >= 5 && buf.subarray(0, 5).toString("ascii") === "%PDF-") {
        return "application/pdf"
    }
    if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
        return "image/jpeg"
    }
    if (buf.length >= 8 &&
        buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
        buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a) {
        return "image/png"
    }
    if (buf.length >= 12 &&
        buf.subarray(0, 4).toString("ascii") === "RIFF" &&
        buf.subarray(8, 12).toString("ascii") === "WEBP") {
        return "image/webp"
    }
    if (buf.length >= 6) {
        const gif = buf.subarray(0, 6).toString("ascii")
        if (gif === "GIF87a" || gif === "GIF89a") return "image/gif"
    }
    return null
}

// Reads the first bytes of an uploaded file and returns the real MIME type
// based on magic bytes, or null if the file is not an allowed type.
export const detectUploadedMime = async (filePath) => {
    const handle = await fs.open(filePath, "r")
    try {
        const buf = Buffer.alloc(16)
        const { bytesRead } = await handle.read(buf, 0, buf.length, 0)
        return matchMagic(buf.subarray(0, bytesRead))
    } finally {
        await handle.close()
    }
}
