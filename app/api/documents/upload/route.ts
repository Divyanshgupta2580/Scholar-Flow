import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  createDocument,
  createDocumentChunks,
  deleteDocument,
  updateDocument,
} from "@/lib/db/queries";
import {
  InvalidPdfError,
  processDocumentForRAG,
  validateFile,
} from "@/lib/ai/document-processing";
import { isRateLimitError } from "@/lib/ai/providers";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    const validation = await validateFile(file);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const subject = (formData.get("subject") as string | null)?.trim() || null;

    const { document: docData, chunks } = await processDocumentForRAG(file);

    if (chunks.length === 0) {
      return NextResponse.json(
        { error: "No extractable text found in PDF. Please upload a text-based PDF." },
        { status: 400 }
      );
    }

    const document = await createDocument({
      userId: session.userId,
      title: docData.title,
      fileName: docData.fileName,
      fileSize: docData.fileSize,
      pageCount: docData.pageCount,
      subject,
      processingStatus: "processing",
    });

    const chunksWithDocId = chunks.map((chunk) => ({
      ...chunk,
      documentId: document.id,
    }));

    try {
      await createDocumentChunks(chunksWithDocId);
      await updateDocument(document.id, { processingStatus: "completed" });
    } catch (persistError) {
      await deleteDocument(document.id, session.userId).catch(() => {});
      throw persistError;
    }

    return NextResponse.json({
      document: {
        id: document.id,
        title: document.title,
        fileName: document.fileName,
        fileSize: document.fileSize,
        pageCount: document.pageCount,
        subject: document.subject,
        processingStatus: "completed",
        createdAt: document.createdAt,
      },
    });
  } catch (error) {
    console.error("Document upload error:", error);
    if (error instanceof InvalidPdfError) {
      return NextResponse.json({ error: error.message }, { status: 422 });
    }
    if (isRateLimitError(error)) {
      return NextResponse.json(
        { error: "Free AI rate limit reached. Please wait a moment and try again." },
        { status: 429 }
      );
    }
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}