import { google } from "@ai-sdk/google";
import {
  DEFAULT_CHAT_MODEL,
  EMBEDDING_DIMENSIONS,
  EMBEDDING_MODEL,
} from "@/lib/constants";

export const EMBEDDING_PROVIDER_OPTIONS = {
  google: {
    outputDimensionality: EMBEDDING_DIMENSIONS,
  },
};

export function getLanguageModel(modelId?: string) {
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim()) {
    throw new Error("GOOGLE_GENERATIVE_AI_API_KEY environment variable is not configured");
  }
  return google(modelId ?? DEFAULT_CHAT_MODEL);
}

export function getEmbeddingModel() {
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim()) {
    throw new Error("GOOGLE_GENERATIVE_AI_API_KEY environment variable is not configured");
  }
  return google.embedding(EMBEDDING_MODEL);
}

export function isRateLimitError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { statusCode?: number; message?: string };
  return (
    err.statusCode === 429 ||
    Boolean(err.message && /429|rate limit|quota|resource_exhausted/i.test(err.message))
  );
}
