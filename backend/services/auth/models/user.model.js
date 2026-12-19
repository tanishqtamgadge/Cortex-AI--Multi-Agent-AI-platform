import mongoose from "mongoose";

const userSchema=new mongoose.Schema({
    firebaseUid:{
        type:String,
        unique:true
    },
    name:String,
    email:String,
    avatar:String,
    plan:{
        type:String,
        default:"free"
    },
    // BYOK usage allowance: users bring their own free model keys, so this
    // is a generous metering pool (deducted per generation, see COST in the
    // auth controller), not a hard 100-credit cap that blocks the app.
    credits:{
        type:Number,
        default:10000
    },
    totalCredits:{
        type:Number,
        default:10000
    },
    // Credits used per model provider (the user's own API keys), tracked
    // alongside the pooled balance so the profile popup can break usage
    // down by Groq / Google / OpenRouter / Tavily.
    providerUsage:{
        groq:{ type:Number, default:0 },
        google:{ type:Number, default:0 },
        openrouter:{ type:Number, default:0 },
        tavily:{ type:Number, default:0 }
    },
    planExpiresAt:Date

},{
    timestamps:true
})

const User=mongoose.model("User",userSchema)
export default User