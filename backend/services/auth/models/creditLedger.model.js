import mongoose from "mongoose";

// One row per credit movement (deduct on successful generation, refund
// when a charged generation subsequently fails to deliver, e.g. S3 upload).
const creditLedgerSchema = new mongoose.Schema({
    userId: { type: String, required: true, index: true },
    agent: { type: String, required: true },
    provider: { type: String, required: true },
    credits: { type: Number, required: true },
    type: { type: String, enum: ["deduct", "refund"], required: true },
    balanceAfter: { type: Number },
    reason: String
}, { timestamps: true })

creditLedgerSchema.index({ userId: -1, createdAt: -1 })

const CreditLedger = mongoose.model("CreditLedger", creditLedgerSchema)
export default CreditLedger
