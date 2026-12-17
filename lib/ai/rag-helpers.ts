import { MAX_CHUNKS_PER_QUERY } from "@/lib/constants";

export interface RetrievedChunk {
  content: string;
  documentId: string;
  documentTitle: string;
  pageNumber?: number;
  chunkId: string;
  similarity: number;
}

/**
 * Splits a multi-part academic question into focused sub-queries (plus the original query)
 * without making extra LLM calls, improving vector recall across distinct topics/pages.
 */
export function decomposeRetrievalQueries(query: string): string[] {
  const normalized = query.trim().replace(/\s+/g, " ");
  if (!normalized) return [];

  const queries = [normalized];
  const seen = new Set<string>([normalized.toLowerCase()]);

  const parts = normalized
    .split(
      /(?:\?\s+|;\s+|,\s+and\s+|\s+and\s+(?=(?:what|how|why|when|where|which|who|explain|describe|compare|list|calculate)\b))/i
    )
    .map((part) => part.trim().replace(/^[,\s]+|[?,\s]+$/g, ""))
    .filter((part) => part.length >= 12 && part.split(/\s+/).length >= 3);

  if (parts.length <= 1) {
    return queries;
  }

  for (const part of parts) {
    const key = part.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      queries.push(part);
      if (queries.length >= 4) break;
    }
  }

  return queries;
}

const STOP_WORDS = new Set([
  "about",
  "above",
  "according",
  "across",
  "after",
  "also",
  "among",
  "another",
  "answer",
  "been",
  "before",
  "being",
  "between",
  "both",
  "could",
  "describe",
  "does",
  "document",
  "documents",
  "each",
  "explain",
  "from",
  "have",
  "here",
  "into",
  "just",
  "many",
  "more",
  "most",
  "much",
  "only",
  "other",
  "page",
  "pages",
  "said",
  "says",
  "should",
  "some",
  "such",
  "than",
  "that",
  "their",
  "them",
  "then",
  "there",
  "these",
  "they",
  "this",
  "those",
  "through",
  "total",
  "under",
  "using",
  "very",
  "what",
  "when",
  "where",
  "which",
  "while",
  "with",
  "would",
  "your",
]);

/**
 * Extracts distinctive content keywords (>= 4 chars, non-stopword) for hybrid lexical fallback.
 */
export function extractQueryKeywords(query: string): string[] {
  const words = query
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
  return Array.from(new Set(words)).slice(0, 6);
}

export function mergeRetrievedChunks(
  chunkLists: RetrievedChunk[][],
  limit: number = MAX_CHUNKS_PER_QUERY
): RetrievedChunk[] {
  const bestById = new Map<string, RetrievedChunk>();

  for (const list of chunkLists) {
    for (const chunk of list) {
      const existing = bestById.get(chunk.chunkId);
      if (!existing || chunk.similarity > existing.similarity) {
        bestById.set(chunk.chunkId, chunk);
      }
    }
  }

  return Array.from(bestById.values())
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, limit);
}
