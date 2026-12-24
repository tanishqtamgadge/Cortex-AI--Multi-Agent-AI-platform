import crypto from "node:crypto"
import { getModel } from "../config/llmModels.js"
import { uploadToS3 } from "../utils/uploadToS3.js"
import { generateAiImage } from "../utils/fetchImage.js"
import { getFromS3 } from "../utils/getFromS3.js"
import { assertCredits, deductCredits } from "../utils/deductCredits.js"
import { checkAgentLimit } from "../config/agentLimit.js"
import { getUserKeys } from "../utils/userKeys.js"
import { toAgentError } from "../utils/agentError.js"
export const visionAgent=async (state) => {

    try {
        await checkAgentLimit(state.userId,"image")
         await assertCredits(state.userId, "vision")
         const userKeys=await getUserKeys(state.userId)
         const llm=await getModel("image", userKeys)
    const res=await llm.invoke(`
        You are an elite AI image prompt engineer.

Convert the user request into a highly detailed image generation prompt.

Requirements:

- Cinematic lighting
- Professional composition
- Ultra realistic
- High detail
- Beautiful color palette
- Sharp focus
- 8K quality
- Photorealistic
- Depth of field
- Professional photography
- Stunning visuals

Return only the image prompt.

User Request:
${state.prompt}

        `)

const prompt=res.content.trim()

// AI generation: Gemini image model with the user's own Google key
// first, Pollinations as automatic fallback.
const buffer = await generateAiImage(prompt, userKeys)
if (!buffer) throw new Error("Image generation failed")

const isPng = buffer[0] === 0x89 && buffer[1] === 0x50
const isWebp = buffer.toString("ascii", 0, 4) === "RIFF"
const ext = isPng ? "png" : isWebp ? "webp" : "jpg"
const mime = isPng ? "image/png" : isWebp ? "image/webp" : "image/jpeg"
const filename=`image-${crypto.randomUUID()}.${ext}`

await uploadToS3(filename,buffer,mime)

// Charge only once the image is actually delivered (uploaded).
await deductCredits(state.userId,"vision", "google")

const altText = String(state.prompt || "Generated image")
    .replace(/[\r\n]+/g, " ")
    .replace(/[\[\]\\]/g, "")
    .trim()
    .slice(0, 180) || "Generated image"

    return {
        ...state,
        aiResponse: `![${altText}](cortex-file://${filename})`
    }
    } catch (error) {
       console.error("vision agent error:", error?.message || error)
       return toAgentError(state, error, "failed to generate image")
    }
   


}
