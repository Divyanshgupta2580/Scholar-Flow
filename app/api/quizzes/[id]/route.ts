import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  getQuizById,
  getQuizQuestionsByQuizId,
  createQuizAttempt,
  deleteQuiz,
} from "@/lib/db/queries";
import { z } from "zod";

const submitAttemptSchema = z.object({
  answers: z.array(z.number().int().min(0).max(3)).min(1),
});

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const quiz = await getQuizById(id);

    if (!quiz) {
      return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
    }

    if (quiz.userId !== session.userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const questions = await getQuizQuestionsByQuizId(id);

    return NextResponse.json({ quiz, questions });
  } catch (error) {
    console.error("Get quiz error:", error);
    return NextResponse.json({ error: "Failed to load quiz" }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const quiz = await getQuizById(id);

    if (!quiz) {
      return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
    }

    if (quiz.userId !== session.userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const validation = submitAttemptSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0].message },
        { status: 400 }
      );
    }

    const questions = await getQuizQuestionsByQuizId(id);
    if (questions.length === 0) {
      return NextResponse.json({ error: "Quiz has no questions" }, { status: 400 });
    }

    const { answers } = validation.data;
    if (answers.length !== questions.length) {
      return NextResponse.json(
        { error: "Answer count does not match question count" },
        { status: 400 }
      );
    }

    let score = 0;
    for (let i = 0; i < questions.length; i++) {
      if (answers[i] === questions[i].correctAnswer) {
        score++;
      }
    }

    const totalQuestions = questions.length;
    const percentage = Math.round((score / totalQuestions) * 100);

    const attempt = await createQuizAttempt({
      userId: session.userId,
      quizId: id,
      answers,
      score,
      startedAt: new Date(),
      completedAt: new Date(),
    });

    return NextResponse.json({
      attempt: {
        ...attempt,
        totalQuestions,
        percentage,
      },
    });
  } catch (error) {
    console.error("Submit quiz error:", error);
    return NextResponse.json({ error: "Failed to submit quiz" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const quiz = await getQuizById(id);

    if (!quiz) {
      return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
    }

    if (quiz.userId !== session.userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const success = await deleteQuiz(id, session.userId);
    if (!success) {
      return NextResponse.json({ error: "Failed to delete quiz" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete quiz error:", error);
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}
