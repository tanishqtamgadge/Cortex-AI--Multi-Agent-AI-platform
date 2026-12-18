import { TavilySearch } from "@langchain/tavily";
import { missingKeyError } from "../utils/userKeys.js";

export const getSearchTool = (userKeys = {}) => {
  if (!userKeys.tavily) throw missingKeyError("Tavily");

  return new TavilySearch({
    tavilyApiKey: userKeys.tavily,
    maxResults: 5,
    topic: "general",
    includeImages: true
  });
};
