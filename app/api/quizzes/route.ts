import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  getDocumentById,
  getDocumentChunksByDocumentId,
  createQuiz,
  createQuizQuestions,
  getQuizzesByUserId,
  getQuizAttemptsByUserId,
} from "@/lib/db/queries";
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

    const [quizzes, attempts] = await Promise.all([
      getQuizzesByUserId(session.userId),
      getQuizAttemptsByUserId(session.userId),
    ]);

    const quizQuestionCountMap = new Map(
      quizzes.map((q) => [q.id, q.questionCount])
    );

    const attemptsByQuiz = new Map<
      string,
      Array<{
        id: string;
        score: number | null;
        totalQuestions: number;
        percentage: number;
        completedAt: Date | null;
      }>
    >();

    for (const attempt of attempts) {
      if (!attempt.quizId) continue;
      const totalQuestions =
        quizQuestionCountMap.get(attempt.quizId) ??
        (Array.isArray(attempt.answers) ? attempt.answers.length : 0);
      const pct =
        totalQuestions > 0 && attempt.score !== null
          ? Math.round((attempt.score / totalQuestions) * 100)
          : 0;
      const list = attemptsByQuiz.get(attempt.quizId) ?? [];
      list.push({
        id: attempt.id,
        score: attempt.score,
        totalQuestions,
        percentage: pct,
        completedAt: attempt.completedAt,
      });
      attemptsByQuiz.set(attempt.quizId, list);
    }

    const enrichedQuizzes = quizzes.map((quiz) => {
      const quizAttempts = (attemptsByQuiz.get(quiz.id) ?? []).sort((a, b) => {
        const ta = a.completedAt ? new Date(a.completedAt).getTime() : 0;
        const tb = b.completedAt ? new Date(b.completedAt).getTime() : 0;
        return tb - ta;
      });
      const bestPercentage =
        quizAttempts.length > 0
          ? Math.max(...quizAttempts.map((a) => a.percentage))
          : null;
      const latestPercentage =
        quizAttempts.length > 0 ? quizAttempts[0].percentage : null;

      return {
        ...quiz,
        attemptCount: quizAttempts.length,
        bestPercentage,
        latestPercentage,
        attempts: quizAttempts.slice(0, 5),
      };
    });

    return NextResponse.json({ quizzes: enrichedQuizzes });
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