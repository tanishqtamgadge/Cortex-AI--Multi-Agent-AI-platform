import mongoose from "mongoose";

const userApiKeySchema = new mongoose.Schema({
    userId: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    groqKey: String,
    googleKey: String,
    openrouterKey: String,
    tavilyKey: String
}, {
    timestamps: true
})

const UserApiKey = mongoose.model("UserApiKey", userApiKeySchema)
export default UserApiKey
