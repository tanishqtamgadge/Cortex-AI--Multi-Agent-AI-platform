import express from "express"
import { checkCredits, deductCredits, getUserProfile, login, logOut, refundCredits } from "../controllers/auth.controller.js"
import { requireInternalAuth } from "../../../shared/security/internalAuth.js"

const router = express.Router()

// Every route in this service is internal: only the gateway (carrying the
// shared secret) can reach it, even if the port were accidentally exposed.
router.use(requireInternalAuth)

router.post("/login", login)
router.post("/logout", logOut)
router.post("/deduct-credits", deductCredits)
router.post("/check-credits", checkCredits)
router.post("/user-profile", getUserProfile)
router.post("/refund-credits", refundCredits)

export default router
