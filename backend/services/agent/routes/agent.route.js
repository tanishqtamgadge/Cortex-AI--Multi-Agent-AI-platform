import express from "express"
import { agent } from "../controllers/agent.controller.js"
import { getApiKeyStatus, updateApiKeys } from "../controllers/settings.controller.js"
import upload from "../config/multer.js"
import { requireInternalAuth } from "../../../shared/security/internalAuth.js"

const router = express.Router()

// Only the gateway (holding the shared secret) can reach this service.
router.use(requireInternalAuth)

router.post("/chat", upload.single("file"), agent)
router.get("/settings/api-keys", getApiKeyStatus)
router.put("/settings/api-keys", updateApiKeys)

export default router
