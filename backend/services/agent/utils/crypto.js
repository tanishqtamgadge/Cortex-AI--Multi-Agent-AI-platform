import crypto from "crypto";

const getMasterKey = () => {
    const key = Buffer.from(process.env.KEY_ENCRYPTION_KEY || "", "hex");
    if (key.length !== 32) {
        throw new Error("KEY_ENCRYPTION_KEY must be a 32-byte hex string (64 characters)");
    }
    return key;
}

export const encrypt = (plain) => {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", getMasterKey(), iv);
    const enc = Buffer.concat([cipher.update(String(plain), "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();
    return [iv.toString("hex"), tag.toString("hex"), enc.toString("hex")].join(":");
}

export const decrypt = (stored) => {
    if (!stored) return null;
    const [ivHex, tagHex, dataHex] = String(stored).split(":");
    const decipher = crypto.createDecipheriv("aes-256-gcm", getMasterKey(), Buffer.from(ivHex, "hex"));
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    return Buffer.concat([decipher.update(Buffer.from(dataHex, "hex")), decipher.final()]).toString("utf8");
}
