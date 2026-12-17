import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import {
  deleteFlashcardById,
  getFlashcardById,
  updateFlashcardById,
} from "@/lib/db/queries";

const uuidSchema = z.string().uuid("Invalid flashcard ID");

const updateFlashcardSchema = z.object({
  question: z.string().trim().min(3).max(2000).optional(),
  answer: z.string().trim().min(1).max(2000).optional(),
  explanation: z.string().trim().max(2000).nullable().optional(),
  subject: z.string().trim().max(100).nullable().optional(),
  topic: z.string().trim().max(160).nullable().optional(),
  difficulty: z.enum(["easy", "medium", "hard"]).optional(),
});

export async function PATCH(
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
    const validation = updateFlashcardSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0].message },
        { status: 400 }
      );
    }

    const updated = await updateFlashcardById(id, session.userId, validation.data);
    if (!updated) {
      return NextResponse.json({ error: "Failed to update flashcard" }, { status: 500 });
    }

    return NextResponse.json({ flashcard: updated });
  } catch (error) {
    console.error("Update flashcard error:", error);
    return NextResponse.json({ error: "Failed to update flashcard" }, { status: 500 });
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

    const deleted = await deleteFlashcardById(id, session.userId);
    if (!deleted) {
      return NextResponse.json({ error: "Failed to delete flashcard" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete flashcard error:", error);
    return NextResponse.json({ error: "Failed to delete flashcard" }, { status: 500 });
  }
}
