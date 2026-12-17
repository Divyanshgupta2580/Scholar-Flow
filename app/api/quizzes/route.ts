import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDocumentById, getDocumentChunksByDocumentId, createQuiz, createQuizQuestions, getQuizzesByUserId, getQuizById } from "@/lib/db/queries";
import { generateQuizFromChunks } from "@/lib/ai/quiz-generation";
import { isRateLimitError } from "@/lib/ai/providers";
import { z } from "zod";

export const maxDuration = 60;

const createQuizSchema = z.object({
  documentId: z.string().uuid(),
  questionCount: z.number().int().min(1).max(20),
  difficulty: z.enum(["easy", "medium", "hard"]),
});

export async function GET() {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const quizzes = await getQuizzesByUserId(session.userId);

    return NextResponse.json({ quizzes });
  } catch (error) {
    console.error("Get quizzes error:", error);
    return NextResponse.json({ error: "Failed to fetch quizzes" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validation = createQuizSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0].message },
        { status: 400 }
      );
    }

    const { documentId, questionCount, difficulty } = validation.data;

    const document = await getDocumentById(documentId);
    if (!document) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    if (document.userId !== session.userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const chunks = await getDocumentChunksByDocumentId(documentId);

    if (chunks.length === 0) {
      return NextResponse.json(
        { error: "Document has no extracted text content" },
        { status: 400 }
      );
    }

    const questions = await generateQuizFromChunks(
      chunks.map((c) => ({ content: c.content, pageNumber: c.pageNumber ?? undefined })),
      { documentId, documentTitle: document.title, questionCount, difficulty }
    );

    const quiz = await createQuiz({
      userId: session.userId,
      documentId,
      title: `${document.title} - ${difficulty.charAt(0).toUpperCase() + difficulty.slice(1)} Quiz`,
      questionCount,
      difficulty,
    });

    const quizQuestions = await createQuizQuestions(
      questions.map((q) => ({
        quizId: quiz.id,
        question: q.question,
        options: q.options,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        difficulty: q.difficulty,
      }))
    );

    return NextResponse.json({
      quiz: {
        ...quiz,
        questions: quizQuestions,
      },
    });
  } catch (error) {
    console.error("Create quiz error:", error);
    if (isRateLimitError(error)) {
      return NextResponse.json(
        { error: "Free AI rate limit reached. Please wait a moment and try again." },
        { status: 429 }
      );
    }
    return NextResponse.json({ error: "Failed to create quiz" }, { status: 500 });
  }
}