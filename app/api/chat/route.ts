import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createConversation, getConversationById, saveMessages, getMessagesByConversationId } from "@/lib/db/queries";
import { getDocumentById, getDocumentChunksByDocumentId } from "@/lib/db/queries";
import { generateRAGResponse, retrieveRelevantChunks, buildRAGContext } from "@/lib/ai/rag";
import { createUIMessageStream, createUIMessageStreamResponse } from "ai";
import { z } from "zod";

const chatSchema = z.object({
  message: z.string().min(1).max(4000),
  conversationId: z.string().uuid().optional(),
  documentId: z.string().uuid().optional(),
});

export async function POST(request: Request) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validation = chatSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0].message },
        { status: 400 }
      );
    }

    const { message, conversationId, documentId } = validation.data;

    let conversation;
    let messages: Array<{ role: "user" | "assistant" | "system"; content: string }> = [];

    if (conversationId) {
      conversation = await getConversationById(conversationId);
      if (!conversation || conversation.userId !== session.userId) {
        return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
      }
      const dbMessages = await getMessagesByConversationId(conversationId);
      messages = dbMessages.map((m) => ({
        role: m.role as "user" | "assistant" | "system",
        content: m.content,
      }));
    } else {
      conversation = await createConversation({
        userId: session.userId,
        title: message.slice(0, 50) + (message.length > 50 ? "..." : ""),
        documentId: documentId ?? null,
      });
    }

    messages.push({ role: "user", content: message });

    await saveMessages([
      {
        chatId: conversation.id,
        content: message,
        role: "user",
        sources: null,
      },
    ]);

    let documentTitle = "";
    if (documentId || conversation.documentId) {
      const doc = await getDocumentById(documentId ?? conversation.documentId!);
      if (doc) {
        documentTitle = doc.title;
      }
    }

    let chunks: Array<{ content: string; pageNumber?: number }> = [];
    if (documentId || conversation.documentId) {
      const docChunks = await getDocumentChunksByDocumentId(documentId ?? conversation.documentId!);
      chunks = docChunks.map((c) => ({
        content: c.content,
        pageNumber: c.pageNumber ?? undefined,
      }));
    }

    const stream = createUIMessageStream({
      execute: async ({ writer: dataStream }) => {
        const scopedDocId = documentId ?? conversation.documentId ?? undefined;
        const retrievedChunks = await retrieveRelevantChunks(
          message,
          session.userId,
          scopedDocId
        );

        const chunksWithTitles = retrievedChunks.map((chunk) => ({
          ...chunk,
          documentTitle: documentTitle || chunk.documentTitle || "Unknown Document",
        }));

        const context = buildRAGContext(chunksWithTitles);

        const systemMessage = `You are ScholarFlow, an academic knowledge assistant. You help students understand their uploaded documents.

When users ask questions about their documents:
1. Use the provided context from their documents to answer
2. Provide accurate, grounded answers based on the retrieved content
3. Always cite your sources with document titles and page numbers when available
4. If information is not found in the documents, clearly state that
5. Be concise but thorough in your explanations

Context from user's documents:
${context}

Format your responses with clear citations like [Source 1: Document Title (Page 3)] after relevant statements.`;

        const result = await generateRAGResponse(
          [
            { role: "system", content: systemMessage },
            ...messages.slice(-10),
          ],
          session.userId,
          scopedDocId
        );

        const textId = crypto.randomUUID();
        dataStream.write({ type: "text-start", id: textId });

        let fullResponse = "";
        for await (const chunk of result.textStream) {
          fullResponse += chunk;
          dataStream.write({ type: "text-delta", id: textId, delta: chunk });
        }

        dataStream.write({ type: "text-end", id: textId });

        const formattedSources = retrievedChunks.map((c) => ({
          documentId: c.documentId,
          documentTitle: documentTitle || c.documentTitle || "Document",
          pageNumber: c.pageNumber,
          chunkId: c.chunkId,
          similarity: c.similarity,
        }));

        if (formattedSources.length > 0) {
          dataStream.write({
            type: "data-sources",
            data: formattedSources,
          });
        }

        await saveMessages([
          {
            chatId: conversation.id,
            content: fullResponse,
            role: "assistant",
            sources: formattedSources.length > 0 ? formattedSources : null,
          },
        ]);

        if (!conversationId) {
          dataStream.write({
            type: "data-conversation-id",
            data: conversation.id,
          });
        }
      },
      generateId: () => crypto.randomUUID(),
    });

    return createUIMessageStreamResponse({ stream });
  } catch (error) {
    console.error("Chat error:", error);
    return NextResponse.json({ error: "Chat failed" }, { status: 500 });
  }
}