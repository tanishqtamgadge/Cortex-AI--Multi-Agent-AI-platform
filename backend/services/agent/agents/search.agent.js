import { checkAgentLimit } from "../config/agentLimit.js"
import { getSearchTool } from "../config/tavily.js"
import { getUserKeys } from "../utils/userKeys.js"
import { deductCredits } from "../utils/deductCredits.js"
export const searchAgent = async (state) => {
    try {
        await checkAgentLimit(state.userId, "search")
        const userKeys = await getUserKeys(state.userId)
        const results = await getSearchTool(userKeys).invoke({
            query: state.prompt
        })
        await deductCredits(state.userId, "search")
        return {
            ...state,
            searchResults: results,
            images: results.images
        }
    } catch (error) {
        console.error("search agent error:", error?.message || error)
        return {
            ...state,
            searchResults: [],
            images: [],
            aiResponse: error?.data?.message || "failed to search"
        }
    }
}