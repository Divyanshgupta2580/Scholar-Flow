import { customProvider, gateway } from "ai";
import { isTestEnvironment } from "@/lib/constants";

export function getLanguageModel(modelId?: string) {
  return gateway.languageModel(modelId ?? "moonshotai/kimi-k2.5");
}

export function getEmbeddingModel() {
  return gateway.textEmbeddingModel("openai/text-embedding-3-small");
}