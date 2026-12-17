import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDocumentById, getDocumentChunksByDocumentId, createSummary, getSummariesByUserId } from "@/lib/db/queries";
import { generateSummaryFromChunks } from "@/lib/ai/summarization";
import { isRateLimitError } from "@/lib/ai/providers";
import { z } from "zod";

export const maxDuration = 60;

const createSummarySchema = z.object({
  documentId: z.string().uuid(),
  type: z.enum(["complete", "chapter", "concepts", "definitions", "revision"]),
  chapterTitle: z.string().optional(),
});

export async function GET() {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const summaries = await getSummariesByUserId(session.userId);

    return NextResponse.json({ summaries });
  } catch (error) {
    console.error("Get summaries error:", error);
    return NextResponse.json({ error: "Failed to fetch summaries" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validation = createSummarySchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0].message },
        { status: 400 }
      );
    }

    const { documentId, type, chapterTitle } = validation.data;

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

    const content = await generateSummaryFromChunks(
      chunks.map((c) => ({ content: c.content, pageNumber: c.pageNumber ?? undefined })),
      { documentId, documentTitle: document.title, type, chapterTitle }
    );

    const summary = await createSummary({
      userId: session.userId,
      documentId,
      type,
      title: `${document.title} - ${type.charAt(0).toUpperCase() + type.slice(1)} Summary`,
      content,
    });

    return NextResponse.json({ summary });
  } catch (error) {
    console.error("Create summary error:", error);
    if (isRateLimitError(error)) {
      return NextResponse.json(
        { error: "Free AI rate limit reached. Please wait a moment and try again." },
        { status: 429 }
      );
    }
    return NextResponse.json({ error: "Failed to create summary" }, { status: 500 });
  }
}