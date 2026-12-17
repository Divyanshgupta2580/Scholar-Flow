import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createConversation, getConversationsByUserId, getDocumentById } from "@/lib/db/queries";
import { z } from "zod";

const createConversationSchema = z.object({
  title: z.string().min(1).max(200),
  documentId: z.string().uuid().optional(),
});

export async function GET() {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const conversations = await getConversationsByUserId(session.userId);

    return NextResponse.json({ conversations });
  } catch (error) {
    console.error("Get conversations error:", error);
    return NextResponse.json({ error: "Failed to fetch conversations" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validation = createConversationSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0].message },
        { status: 400 }
      );
    }

    if (validation.data.documentId) {
      const doc = await getDocumentById(validation.data.documentId);
      if (!doc) {
        return NextResponse.json({ error: "Document not found" }, { status: 404 });
      }
      if (doc.userId !== session.userId) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    const conversation = await createConversation({
      userId: session.userId,
      title: validation.data.title,
      documentId: validation.data.documentId ?? null,
    });

    return NextResponse.json({ conversation });
  } catch (error) {
    console.error("Create conversation error:", error);
    return NextResponse.json({ error: "Failed to create conversation" }, { status: 500 });
  }
}