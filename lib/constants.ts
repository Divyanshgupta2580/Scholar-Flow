export const isTestEnvironment = process.env.NODE_ENV === "test";
export const isProductionEnvironment = process.env.NODE_ENV === "production";

export const DUMMY_PASSWORD = "dummy_password_for_timing_attacks";

export const EMBEDDING_DIMENSIONS = 1536;
export const EMBEDDING_MODEL = "openai/text-embedding-3-small";
export const DEFAULT_CHAT_MODEL = "moonshotai/kimi-k2.5";

export const CHUNK_SIZE = 1000;
export const CHUNK_OVERLAP = 200;
export const MAX_CHUNKS_PER_QUERY = 10;
export const SIMILARITY_THRESHOLD = 0.7;

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
export const ALLOWED_MIME_TYPES = ["application/pdf"];