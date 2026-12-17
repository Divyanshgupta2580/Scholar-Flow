import { generateObject } from "ai";
import { getLanguageModel } from "./providers";
import { z } from "zod";

export type Difficulty = "easy" | "medium" | "hard";

export interface QuizQuestionInput {
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  difficulty: Difficulty;
}

export interface QuizGenerationOptions {
  documentId: string;
  documentTitle: string;
  documentContent: string;
  questionCount: number;
  difficulty: Difficulty;
}

const DIFFICULTY_PROMPTS: Record<Difficulty, string> = {
  easy: "Create straightforward questions testing basic recall and understanding. Questions should have clear, unambiguous answers.",
  medium: "Create questions testing comprehension and application. Require students to connect ideas or apply concepts.",
  hard: "Create challenging questions testing analysis, synthesis, and evaluation. Require deep understanding and critical thinking.",
};

const QUIZ_SCHEMA = z.object({
  questions: z.array(
    z.object({
      question: z.string().describe("The question text"),
      options: z.array(z.string()).length(4).describe("Four answer options"),
      correctAnswer: z.number().int().min(0).max(3).describe("Index of correct answer (0-3)"),
      explanation: z.string().describe("Brief explanation of why the answer is correct"),
      difficulty: z.enum(["easy", "medium", "hard"]).describe("Question difficulty"),
    })
  ),
});

export async function generateQuiz(options: QuizGenerationOptions): Promise<QuizQuestionInput[]> {
  const model = getLanguageModel();

  const difficultyGuidance = DIFFICULTY_PROMPTS[options.difficulty];

  const prompt = `Generate ${options.questionCount} multiple-choice questions from the following document content.

Document: "${options.documentTitle}"
Difficulty: ${options.difficulty}
${difficultyGuidance}

Requirements:
- Each question must have exactly 4 options
- Only one option is correct
- Questions must be answerable from the document content
- Provide a brief explanation for each correct answer
- Vary question types (recall, comprehension, application)
- Ensure questions are relevant and academically appropriate

Document content:
${options.documentContent}`;

  const result = await generateObject({
    model,
    schema: QUIZ_SCHEMA,
    prompt,
    system: `You are ScholarFlow, an academic assistant creating educational quizzes.
Your quizzes should:
- Be grounded ONLY in the provided document content
- Test understanding, not trickery
- Have clear, unambiguous questions and answers
- Include helpful explanations
- Match the requested difficulty level
- Be appropriate for university-level study`,
    temperature: 0.4,
  });

  return result.object.questions;
}

export async function generateQuizFromChunks(
  chunks: Array<{ content: string; pageNumber?: number }>,
  options: Omit<QuizGenerationOptions, "documentContent">
): Promise<QuizQuestionInput[]> {
  const content = chunks
    .map((chunk) => {
      const pageRef = chunk.pageNumber ? `[Page ${chunk.pageNumber}]` : "";
      return `${pageRef} ${chunk.content}`;
    })
    .join("\n\n");

  return generateQuiz({ ...options, documentContent: content });
}