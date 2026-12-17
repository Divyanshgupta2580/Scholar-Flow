import { stepCountIs, streamText, tool, embed } from "ai";
import {
  EMBEDDING_PROVIDER_OPTIONS,
  getLanguageModel,
  getEmbeddingModel,
} from "./providers";
import { searchSimilarChunks } from "@/lib/db/queries";
import { SIMILARITY_THRESHOLD, MAX_CHUNKS_PER_QUERY } from "@/lib/constants";
import { z } from "zod";

export interface RetrievedChunk {
  content: string;
  documentId: string;
  documentTitle: string;
  pageNumber?: number;
  chunkId: string;
  similarity: number;
}

export async function retrieveRelevantChunks(
  query: string,
  userId: string,
  documentId?: string
): Promise<RetrievedChunk[]> {
  const embeddingModel = getEmbeddingModel();
  const { embedding } = await embed({
    model: embeddingModel,
    value: query,
    providerOptions: EMBEDDING_PROVIDER_OPTIONS,
  });

  const chunks = await searchSimilarChunks(embedding, userId, {
    limit: MAX_CHUNKS_PER_QUERY,
    threshold: SIMILARITY_THRESHOLD,
    documentId,
  });

  return chunks.map((chunk) => ({
    content: chunk.content,
    documentId: chunk.documentId,
    documentTitle: chunk.documentTitle || "",
    pageNumber: chunk.pageNumber ?? undefined,
    chunkId: chunk.id,
    similarity: chunk.similarity,
  }));
}

export function buildRAGContext(chunks: RetrievedChunk[]): string {
  if (chunks.length === 0) {
    return "No relevant documents found for this query.";
  }

  return chunks
    .map((chunk, index) => {
      const pageRef = chunk.pageNumber ? ` (Page ${chunk.pageNumber})` : "";
      return `[Source ${index + 1}: ${chunk.documentTitle}${pageRef}]\n${chunk.content}`;
    })
    .join("\n\n---\n\n");
}

export const searchKnowledgeBase = (userId: string) =>
  tool({
    description:
      "Search the user's uploaded documents for relevant information to answer questions. Use this when the user asks about content from their documents.",
    inputSchema: z.object({
      query: z.string().describe("The search query to find relevant document chunks"),
    }),
    execute: async ({ query }) => {
      const chunks = await retrieveRelevantChunks(query, userId);
      return {
        chunks: chunks.map((c) => ({
          content: c.content,
          documentId: c.documentId,
          documentTitle: c.documentTitle,
          pageNumber: c.pageNumber,
          chunkId: c.chunkId,
          similarity: c.similarity,
        })),
      };
    },
  });

export async function generateRAGResponse(
  messages: Array<{ role: "user" | "assistant" | "system"; content: string }>,
  userId: string,
  documentId?: string,
  systemOverride?: string
) {
  const model = getLanguageModel();

  const chatMessages = messages
    .filter((m): m is { role: "user" | "assistant"; content: string } =>
      m.role === "user" || m.role === "assistant"
    )
    .map((m) => ({
      role: m.role,
      content: m.content,
    }));

  const defaultSystem = `You are ScholarFlow, an academic knowledge assistant. You help students understand their uploaded documents.

When users ask questions about their documents:
1. Use the searchKnowledgeBase tool to find relevant information
2. Provide accurate, grounded answers based on the retrieved content
3. Always cite your sources with document titles and page numbers when available
4. If information is not found in the documents, clearly state that
5. Be concise but thorough in your explanations

Format your responses with clear citations like [Source 1: Document Title (Page 3)] after relevant statements.`;

  const result = streamText({
    model,
    messages: chatMessages,
    tools: {
      searchKnowledgeBase: searchKnowledgeBase(userId),
    },
    system: systemOverride ?? defaultSystem,
    stopWhen: stepCountIs(5),
  });

  return result;
}