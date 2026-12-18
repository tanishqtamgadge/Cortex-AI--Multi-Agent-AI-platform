import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import dotenv from "dotenv"
import { missingKeyError } from "../utils/userKeys.js";
dotenv.config()

// Pinecone index "cortexai" is 1024-dim; gemini-embedding-001 natively
// outputs 3072. Truncate (Matryoshka) to 1024 and renormalize to match.
const DIMENSION = 1024;
const truncate = (values) => {
  const truncated = values.slice(0, DIMENSION);
  const norm = Math.sqrt(truncated.reduce((sum, v) => sum + v * v, 0));
  return norm ? truncated.map(v => v / norm) : truncated;
};

export const getEmbeddings = (userKeys = {}) => {
  if (!userKeys.google) throw missingKeyError("Google Gemini");

  const baseEmbeddings = new GoogleGenerativeAIEmbeddings({
    model: "gemini-embedding-001",
    apiKey: userKeys.google
  });

  return {
    embedQuery: async (text) => truncate(await baseEmbeddings.embedQuery(text)),
    embedDocuments: async (texts) =>
      (await baseEmbeddings.embedDocuments(texts)).map(truncate),
  };
};
