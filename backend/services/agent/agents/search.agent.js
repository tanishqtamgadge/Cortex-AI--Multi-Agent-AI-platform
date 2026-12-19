import { checkAgentLimit } from "../config/agentLimit.js"
import { getSearchTool } from "../config/tavily.js"
import { getUserKeys } from "../utils/userKeys.js"
import { assertCredits, deductCredits } from "../utils/deductCredits.js"
import { toAgentError } from "../utils/agentError.js"
export const searchAgent = async (state) => {
    try {
        await checkAgentLimit(state.userId, "search")
        await assertCredits(state.userId, "search")
        const userKeys = await getUserKeys(state.userId)
        const results = await getSearchTool(userKeys).invoke({
            query: state.prompt
        })
        await deductCredits(state.userId, "search", "tavily")
        return {
            ...state,
            searchResults: results,
            images: results.images
        }
    } catch (error) {
        console.error("search agent error:", error?.message || error)
        return {
            ...toAgentError(state, error, "failed to search"),
            searchResults: [],
            images: []
        }
    }
}
