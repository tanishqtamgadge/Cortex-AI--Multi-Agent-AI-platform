import fs from "node:fs"
import { cert, initializeApp } from "firebase-admin"

// Service-account credentials must never live inside the source tree.
// Provide them either as JSON in FIREBASE_SERVICE_ACCOUNT or as a file path
// outside the app (FIREBASE_SERVICE_ACCOUNT_PATH / GOOGLE_APPLICATION_CREDENTIALS).
const loadCredential = () => {
    const inline = process.env.FIREBASE_SERVICE_ACCOUNT
    if (inline) {
        try {
            return cert(JSON.parse(inline))
        } catch {
            throw new Error("FIREBASE_SERVICE_ACCOUNT is not valid JSON")
        }
    }

    const filePath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH || process.env.GOOGLE_APPLICATION_CREDENTIALS
    if (filePath) {
        try {
            return cert(JSON.parse(fs.readFileSync(filePath, "utf8")))
        } catch {
            throw new Error("Firebase service account file could not be loaded")
        }
    }

    throw new Error("Firebase credentials are not configured")
}

export const app = initializeApp({
    credential: loadCredential()
})
