import express from "express"
import { agent } from "../controllers/agent.controller.js"
import { getApiKeyStatus, testApiKey, updateApiKeys } from "../controllers/settings.controller.js"
import { getFileUrl } from "../controllers/file.controller.js"
import upload from "../config/multer.js"
import { requireInternalAuth } from "../../../shared/security/internalAuth.js"

const router = express.Router()

// Only the gateway (holding the shared secret) can reach this service.
router.use(requireInternalAuth)

router.post("/chat", upload.single("file"), agent)
router.get("/settings/api-keys", getApiKeyStatus)
router.put("/settings/api-keys", updateApiKeys)
router.post("/settings/api-keys/test", testApiKey)
router.get("/file-url", getFileUrl)

export default router
