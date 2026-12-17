import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { getFlashcardById, recordFlashcardReview } from "@/lib/db/queries";

const uuidSchema = z.string().uuid("Invalid flashcard ID");

const reviewSchema = z.object({
  rating: z.enum(["again", "hard", "good", "easy"]),
  idempotencyKey: z.string().trim().min(4).max(64).optional(),
});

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
    if (!uuidSchema.safeParse(id).success) {
      return NextResponse.json({ error: "Invalid flashcard ID" }, { status: 400 });
    }

    const existing = await getFlashcardById(id);
    if (!existing) {
      return NextResponse.json({ error: "Flashcard not found" }, { status: 404 });
    }
    if (existing.userId !== session.userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const validation = reviewSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0].message },
        { status: 400 }
      );
    }

    const result = await recordFlashcardReview({
      userId: session.userId,
      flashcardId: id,
      rating: validation.data.rating,
      idempotencyKey: validation.data.idempotencyKey,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Flashcard review error:", error);
    return NextResponse.json({ error: "Failed to save review" }, { status: 500 });
  }
}
