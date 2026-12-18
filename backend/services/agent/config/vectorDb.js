import { Pinecone } from "@pinecone-database/pinecone";
import { PineconeStore } from "@langchain/pinecone";
import { getEmbeddings } from "./embeddings.js";
import dotenv from "dotenv"
dotenv.config()

let pineconeIndex;

const getIndex = () => {
    if (!pineconeIndex) {
        const pc = new Pinecone({
            apiKey: process.env.PINECONE_API_KEY
        });
        pineconeIndex = pc.index(process.env.PINECONE_INDEX_NAME);
    }
    return pineconeIndex;
}

export const vectorStore = async (docs, collectionName, userKeys) => {
    return await PineconeStore.fromDocuments(docs, getEmbeddings(userKeys), {
        pineconeIndex: getIndex(),
        namespace: collectionName
    });
}
