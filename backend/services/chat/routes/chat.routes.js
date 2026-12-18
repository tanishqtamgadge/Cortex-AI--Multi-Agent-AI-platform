import express from "express"
import { createConversation, deleteConversation, getConversations, getMessages, saveMessage, updateConversation } from "../controllers/chat.controller.js"
import { requireInternalAuth } from "../../../shared/security/internalAuth.js"

const router = express.Router()

// Only the gateway (holding the shared secret) can reach this service.
router.use(requireInternalAuth)

router.get("/create-conversation", createConversation)
router.get("/get-conversations", getConversations)
router.post("/update-conversation", updateConversation)
router.post("/save-message", saveMessage)
router.get("/get-messages/:conversationId", getMessages)
router.delete("/delete-conversation/:id", deleteConversation)

export default router
