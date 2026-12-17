import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import {
  createFlashcards,
  getDocumentById,
  getDocumentChunksByDocumentId,
  getFlashcardsByUserId,
} from "@/lib/db/queries";
import { generateFlashcardsFromChunks } from "@/lib/ai/flashcard-generation";
import { isRateLimitError } from "@/lib/ai/providers";
import { isCardDueNow, isCardDueToday } from "@/lib/spaced-repetition";

export const maxDuration = 60;

const createManualSchema = z.object({
  mode: z.literal("manual").optional(),
  question: z.string().trim().min(3, "Question must be at least 3 characters").max(2000),
  answer: z.string().trim().min(1, "Answer is required").max(2000),
  explanation: z.string().trim().max(2000).nullable().optional(),
  subject: z.string().trim().max(100).nullable().optional(),
  topic: z.string().trim().max(160).nullable().optional(),
  difficulty: z.enum(["easy", "medium", "hard"]).default("medium"),
  documentId: z.string().uuid().optional(),
  pageNumber: z.number().int().positive().optional(),
});

const generateCardsSchema = z.object({
  mode: z.literal("generate"),
  documentId: z.string().uuid("Valid document ID is required"),
  count: z.number().int().min(1).max(20).default(8),
  difficulty: z.enum(["easy", "medium", "hard"]).default("medium"),
  subject: z.string().trim().max(100).optional(),
});

export async function GET(request: Request) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const bucket = searchParams.get("bucket") || "all";
    const search = (searchParams.get("search") || "").trim().toLowerCase();
    const subject = searchParams.get("subject") || "";
    const documentId = searchParams.get("documentId") || "";
    const difficulty = searchParams.get("difficulty") || "";

    const allCards = await getFlashcardsByUserId(session.userId);
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const counts = {
      all: allCards.length,
      study_now: allCards.filter((c) => isCardDueNow(c.nextReviewAt, now)).length,
      due_today: allCards.filter((c) => isCardDueToday(c.nextReviewAt, now)).length,
      upcoming: allCards.filter((c) => !isCardDueToday(c.nextReviewAt, now)).length,
      recent: allCards.filter((c) => new Date(c.createdAt).getTime() >= sevenDaysAgo.getTime()).length,
    };

    const filtered = allCards.filter((card) => {
      if (bucket === "study_now" && !isCardDueNow(card.nextReviewAt, now)) return false;
      if (bucket === "due_today" && !isCardDueToday(card.nextReviewAt, now)) return false;
      if (bucket === "upcoming" && isCardDueToday(card.nextReviewAt, now)) return false;
      if (bucket === "recent" && new Date(card.createdAt).getTime() < sevenDaysAgo.getTime()) {
        return false;
      }

      if (subject && card.subject !== subject) return false;
      if (documentId && card.documentId !== documentId) return false;
      if (difficulty && card.difficulty !== difficulty) return false;

      if (search) {
        const haystack = [card.question, card.answer, card.topic, card.subject, card.documentTitle]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(search)) return false;
      }

      return true;
    });

    if (bucket === "recent") {
      filtered.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }

    return NextResponse.json({ flashcards: filtered, counts });
  } catch (error) {
    console.error("Get flashcards error:", error);
    return NextResponse.json({ error: "Failed to load flashcards" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();

    if (body?.mode === "generate") {
      const validation = generateCardsSchema.safeParse(body);
      if (!validation.success) {
        return NextResponse.json(
          { error: validation.error.issues[0].message },
          { status: 400 }
        );
      }

      const { documentId, count, difficulty, subject } = validation.data;
      const doc = await getDocumentById(documentId);

      if (!doc) {
        return NextResponse.json({ error: "Document not found" }, { status: 404 });
      }
      if (doc.userId !== session.userId) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      const chunks = await getDocumentChunksByDocumentId(documentId);
      if (chunks.length === 0) {
        return NextResponse.json(
          { error: "Document does not have enough extracted text to generate flashcards." },
          { status: 400 }
        );
      }

      const resolvedSubject = subject || doc.subject || null;
      const generated = await generateFlashcardsFromChunks(
        chunks.map((c) => ({ content: c.content, pageNumber: c.pageNumber })),
        {
          documentTitle: doc.title,
          subject: resolvedSubject,
          count,
          difficulty,
        }
      );

      const created = await createFlashcards(
        generated.map((g) => ({
          userId: session.userId,
          documentId: doc.id,
          subject: resolvedSubject,
          topic: g.topic,
          question: g.question,
          answer: g.answer,
          explanation: g.explanation,
          difficulty: g.difficulty,
          pageNumber: g.pageNumber,
        }))
      );

      return NextResponse.json({ flashcards: created }, { status: 201 });
    }

    const validation = createManualSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0].message },
        { status: 400 }
      );
    }

    const data = validation.data;
    if (data.documentId) {
      const doc = await getDocumentById(data.documentId);
      if (!doc || doc.userId !== session.userId) {
        return NextResponse.json({ error: "Document not found" }, { status: 404 });
      }
    }

    const [created] = await createFlashcards([
      {
        userId: session.userId,
        documentId: data.documentId ?? null,
        subject: data.subject || null,
        topic: data.topic || null,
        question: data.question,
        answer: data.answer,
        explanation: data.explanation || null,
        difficulty: data.difficulty,
        pageNumber: data.pageNumber ?? null,
      },
    ]);

    return NextResponse.json({ flashcard: created }, { status: 201 });
  } catch (error) {
    console.error("Create flashcards error:", error);
    if (isRateLimitError(error)) {
      return NextResponse.json(
        { error: "Free AI rate limit reached. Please wait a moment and try again." },
        { status: 429 }
      );
    }
    const message = error instanceof Error ? error.message : "Failed to create flashcards";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
