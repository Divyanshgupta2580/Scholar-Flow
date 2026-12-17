import { generateObject } from "ai";
import { z } from "zod";
import { getLanguageModel } from "./providers";

export type FlashcardDifficulty = "easy" | "medium" | "hard";

export interface GeneratedFlashcardInput {
  question: string;
  answer: string;
  explanation: string | null;
  topic: string | null;
  pageNumber: number | null;
  difficulty: FlashcardDifficulty;
}

export interface FlashcardGenerationOptions {
  documentTitle: string;
  subject?: string | null;
  count: number;
  difficulty: FlashcardDifficulty;
}

const FLASHCARD_RESPONSE_SCHEMA = z.object({
  flashcards: z.array(
    z.object({
      question: z.string().min(5).describe("Clear, self-contained academic question"),
      answer: z.string().min(2).describe("Accurate, concise answer grounded in the document"),
      explanation: z
        .string()
        .optional()
        .describe("Optional brief context or explanation from the source"),
      topic: z.string().optional().describe("Short topic or concept name"),
      pageNumber: z
        .number()
        .int()
        .positive()
        .nullable()
        .optional()
        .describe("Page number only if explicitly present in a [Page N] marker"),
    })
  ),
});

const DIFFICULTY_GUIDANCE: Record<FlashcardDifficulty, string> = {
  easy: "Focus on core terminology, foundational definitions, and direct facts.",
  medium: "Focus on conceptual understanding, cause-and-effect, and applied relationships.",
  hard: "Focus on synthesis, edge cases, comparisons, and deeper analytical mechanisms.",
};

export function sanitizeAndDeduplicateFlashcards(
  rawCards: Array<{
    question: string;
    answer: string;
    explanation?: string;
    topic?: string;
    pageNumber?: number | null;
  }>,
  validPages: Set<number>,
  difficulty: FlashcardDifficulty,
  limit: number
): GeneratedFlashcardInput[] {
  const seenQuestions = new Set<string>();
  const cleaned: GeneratedFlashcardInput[] = [];

  for (const card of rawCards) {
    const question = card.question.trim();
    const answer = card.answer.trim();
    if (question.length < 5 || answer.length < 2) continue;

    const normalized = question.toLowerCase().replace(/\s+/g, " ");
    if (seenQuestions.has(normalized)) continue;
    seenQuestions.add(normalized);

    const pageNum =
      typeof card.pageNumber === "number" && validPages.has(card.pageNumber)
        ? card.pageNumber
        : null;

    cleaned.push({
      question,
      answer,
      explanation: card.explanation?.trim() || null,
      topic: card.topic?.trim() || null,
      pageNumber: pageNum,
      difficulty,
    });

    if (cleaned.length >= limit) break;
  }

  return cleaned;
}

export async function generateFlashcardsFromChunks(
  chunks: Array<{ content: string; pageNumber?: number | null }>,
  options: FlashcardGenerationOptions
): Promise<GeneratedFlashcardInput[]> {
  const usableChunks = chunks.filter((c) => c.content.trim().length > 20);
  if (usableChunks.length === 0) {
    throw new Error("Document does not contain enough usable text to generate flashcards.");
  }

  const validPages = new Set<number>();
  const maxContextChars = 24000;
  let accumulated = "";

  for (const chunk of usableChunks) {
    if (typeof chunk.pageNumber === "number" && chunk.pageNumber > 0) {
      validPages.add(chunk.pageNumber);
    }
    const prefix = chunk.pageNumber ? `[Page ${chunk.pageNumber}] ` : "";
    const block = `${prefix}${chunk.content.trim()}\n\n`;
    if (accumulated.length + block.length > maxContextChars) break;
    accumulated += block;
  }

  const model = getLanguageModel();

  const prompt = `Generate ${options.count} high-quality study flashcards from the following document excerpts.

Document: "${options.documentTitle}"
${options.subject ? `Subject: ${options.subject}` : ""}
Difficulty: ${options.difficulty}
Guidance: ${DIFFICULTY_GUIDANCE[options.difficulty]}

Strict Rules:
- Base EVERY question and answer strictly on the provided document excerpts.
- Do NOT fabricate facts, external knowledge, or page numbers.
- Set pageNumber ONLY to an integer N that appears in a [Page N] marker for that excerpt, otherwise null.
- Avoid duplicate or ambiguous questions.
- Keep answers clear, accurate, and concise for active-recall study.

Document excerpts:
${accumulated}`;

  const result = await generateObject({
    model,
    schema: FLASHCARD_RESPONSE_SCHEMA,
    prompt,
    system:
      "You are ScholarFlow, an academic study assistant. Generate accurate, unambiguous flashcards strictly grounded in the provided source excerpts.",
    temperature: 0.3,
  });

  const validated = sanitizeAndDeduplicateFlashcards(
    result.object.flashcards,
    validPages,
    options.difficulty,
    options.count
  );

  if (validated.length === 0) {
    throw new Error("AI did not return valid flashcards from this document.");
  }

  return validated;
}
