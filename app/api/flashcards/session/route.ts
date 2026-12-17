import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { recordStudyActivity } from "@/lib/db/queries";

const sessionSchema = z.object({
  sourceEventId: z.string().trim().min(4).max(64),
  itemsCount: z.number().int().min(1).max(500),
  durationSeconds: z.number().int().min(0).max(86400).optional(),
  subject: z.string().trim().max(100).optional(),
  documentId: z.string().uuid().optional(),
});

export async function POST(request: Request) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validation = sessionSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0].message },
        { status: 400 }
      );
    }

    const activity = await recordStudyActivity({
      userId: session.userId,
      activityType: "flashcard_session",
      sourceEventId: validation.data.sourceEventId,
      itemsCount: validation.data.itemsCount,
      durationSeconds: validation.data.durationSeconds ?? 0,
      subject: validation.data.subject ?? null,
      documentId: validation.data.documentId ?? null,
    });

    return NextResponse.json({ activity });
  } catch (error) {
    console.error("Record flashcard session error:", error);
    return NextResponse.json({ error: "Failed to record study session" }, { status: 500 });
  }
}
