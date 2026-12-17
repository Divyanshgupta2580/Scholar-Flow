import "server-only";

import {
  and,
  asc,
  count,
  cosineDistance,
  desc,
  eq,
  getTableColumns,
  ilike,
  isNotNull,
  lt,
  or,
  sql,
} from "drizzle-orm";
import { getDb } from "./utils";
import {
  conversation,
  document,
  documentChunk,
  flashcard,
  flashcardReview,
  message,
  quiz,
  quizAttempt,
  quizQuestion,
  studyActivity,
  summary,
  user,
  type Conversation,
  type Document,
  type DocumentChunk,
  type Flashcard,
  type FlashcardReview,
  type Message,
  type Quiz,
  type QuizAttempt,
  type QuizQuestion,
  type StudyActivity,
  type Summary,
  type User,
} from "./schema";
import { calculateNextReview, type ReviewRating } from "@/lib/spaced-repetition";
import { generateHashedPassword, generateUUID } from "./utils";

export async function getUserByEmail(email: string): Promise<User | null> {
  const db = getDb();
  try {
    const [foundUser] = await db.select().from(user).where(eq(user.email, email)).limit(1);
    return foundUser ?? null;
  } catch (error) {
    console.error("Error getting user by email:", error);
    return null;
  }
}

export async function getUserById(id: string): Promise<User | null> {
  const db = getDb();
  try {
    const [foundUser] = await db.select().from(user).where(eq(user.id, id)).limit(1);
    return foundUser ?? null;
  } catch (error) {
    console.error("Error getting user by id:", error);
    return null;
  }
}

export async function createUser(email: string, password: string, name?: string): Promise<User> {
  const db = getDb();
  const hashedPassword = await generateHashedPassword(password);

  try {
    const [newUser] = await db
      .insert(user)
      .values({ email, password: hashedPassword, name: name ?? null })
      .returning();
    return newUser;
  } catch (error) {
    console.error("Error creating user:", error);
    throw new Error("Failed to create user");
  }
}

export async function verifyPassword(email: string, password: string): Promise<User | null> {
  const { compare } = await import("bcrypt-ts");

  try {
    const foundUser = await getUserByEmail(email);
    if (!foundUser || !foundUser.password) {
      await compare(password, await generateHashedPassword("dummy"));
      return null;
    }

    const passwordsMatch = await compare(password, foundUser.password);
    if (!passwordsMatch) {
      return null;
    }

    return foundUser;
  } catch (error) {
    console.error("Error verifying password:", error);
    return null;
  }
}

export async function updateUserProfile(
  userId: string,
  data: { name?: string | null }
): Promise<User | null> {
  const db = getDb();
  try {
    const [updated] = await db
      .update(user)
      .set({ name: data.name ?? null, updatedAt: new Date() })
      .where(eq(user.id, userId))
      .returning();
    return updated ?? null;
  } catch (error) {
    console.error("Error updating user profile:", error);
    return null;
  }
}

export async function updateUserPassword(
  userId: string,
  hashedPassword: string
): Promise<boolean> {
  const db = getDb();
  try {
    const updated = await db
      .update(user)
      .set({ password: hashedPassword, updatedAt: new Date() })
      .where(eq(user.id, userId))
      .returning({ id: user.id });
    return updated.length > 0;
  } catch (error) {
    console.error("Error updating user password:", error);
    return false;
  }
}

export async function deleteUserAccount(userId: string): Promise<boolean> {
  const db = getDb();
  try {
    const deleted = await db
      .delete(user)
      .where(eq(user.id, userId))
      .returning({ id: user.id });
    return deleted.length > 0;
  } catch (error) {
    console.error("Error deleting user account:", error);
    return false;
  }
}

export async function getDocumentsByUserId(userId: string): Promise<Document[]> {
  const db = getDb();
  try {
    return await db
      .select()
      .from(document)
      .where(eq(document.userId, userId))
      .orderBy(desc(document.createdAt));
  } catch (error) {
    console.error("Error getting documents:", error);
    return [];
  }
}

export async function getDocumentById(id: string): Promise<Document | null> {
  const db = getDb();
  try {
    const [doc] = await db.select().from(document).where(eq(document.id, id)).limit(1);
    return doc ?? null;
  } catch (error) {
    console.error("Error getting document:", error);
    return null;
  }
}

export async function createDocument(
  data: Omit<Document, "id" | "createdAt" | "updatedAt">
): Promise<Document> {
  const db = getDb();
  try {
    const [newDoc] = await db.insert(document).values(data).returning();
    return newDoc;
  } catch (error) {
    console.error("Error creating document:", error);
    throw new Error("Failed to create document");
  }
}

export async function updateDocument(
  id: string,
  data: Partial<Omit<Document, "id" | "createdAt" | "userId">>
): Promise<Document | null> {
  const db = getDb();
  try {
    const [updated] = await db
      .update(document)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(document.id, id))
      .returning();
    return updated ?? null;
  } catch (error) {
    console.error("Error updating document:", error);
    return null;
  }
}

export async function deleteDocument(id: string, userId: string): Promise<boolean> {
  const db = getDb();
  try {
    const deleted = await db
      .delete(document)
      .where(and(eq(document.id, id), eq(document.userId, userId)))
      .returning({ id: document.id });
    return deleted.length > 0;
  } catch (error) {
    console.error("Error deleting document:", error);
    return false;
  }
}

export async function createDocumentChunks(
  chunks: Array<Omit<DocumentChunk, "id" | "createdAt">>
): Promise<DocumentChunk[]> {
  const db = getDb();
  try {
    return await db.insert(documentChunk).values(chunks).returning();
  } catch (error) {
    console.error("Error creating document chunks:", error);
    throw new Error("Failed to create document chunks");
  }
}

export async function getDocumentChunksByDocumentId(documentId: string): Promise<DocumentChunk[]> {
  const db = getDb();
  try {
    return await db
      .select()
      .from(documentChunk)
      .where(eq(documentChunk.documentId, documentId))
      .orderBy(asc(documentChunk.pageNumber));
  } catch (error) {
    console.error("Error getting document chunks:", error);
    return [];
  }
}

export async function searchSimilarChunks(
  embedding: number[],
  userId: string,
  options: { limit?: number; threshold?: number; documentId?: string } = {}
): Promise<Array<DocumentChunk & { similarity: number; documentTitle: string }>> {
  const db = getDb();
  const { limit = 10, threshold = 0.7, documentId } = options;

  try {
    const distance = cosineDistance(documentChunk.embedding, embedding);
    const conditions = [
      eq(document.userId, userId),
      isNotNull(documentChunk.embedding),
      lt(distance, 1 - threshold),
    ];

    if (documentId) {
      conditions.push(eq(documentChunk.documentId, documentId));
    }

    const chunks = await db
      .select({
        ...getTableColumns(documentChunk),
        documentTitle: document.title,
        similarity: sql<number>`1 - (${distance})`,
      })
      .from(documentChunk)
      .innerJoin(document, eq(documentChunk.documentId, document.id))
      .where(and(...conditions))
      .orderBy(distance)
      .limit(limit);

    return chunks;
  } catch (error) {
    console.error("Error searching similar chunks:", error);
    return [];
  }
}

export async function searchChunksByKeywords(
  keywords: string[],
  embedding: number[],
  userId: string,
  options: { limit?: number; minSimilarity?: number; documentId?: string } = {}
): Promise<Array<DocumentChunk & { similarity: number; documentTitle: string }>> {
  if (keywords.length === 0) return [];
  const db = getDb();
  const { limit = 4, minSimilarity = 0.52, documentId } = options;

  try {
    const distance = cosineDistance(documentChunk.embedding, embedding);
    const keywordFilters = keywords.map((kw) => ilike(documentChunk.content, `%${kw}%`));
    const conditions = [
      eq(document.userId, userId),
      isNotNull(documentChunk.embedding),
      lt(distance, 1 - minSimilarity),
      or(...keywordFilters),
    ];

    if (documentId) {
      conditions.push(eq(documentChunk.documentId, documentId));
    }

    const chunks = await db
      .select({
        ...getTableColumns(documentChunk),
        documentTitle: document.title,
        similarity: sql<number>`1 - (${distance})`,
      })
      .from(documentChunk)
      .innerJoin(document, eq(documentChunk.documentId, document.id))
      .where(and(...conditions))
      .orderBy(distance)
      .limit(limit);

    return chunks;
  } catch (error) {
    console.error("Error searching chunks by keywords:", error);
    return [];
  }
}

export async function createConversation(
  data: Omit<Conversation, "id" | "createdAt" | "updatedAt">
): Promise<Conversation> {
  const db = getDb();
  try {
    const [newConv] = await db.insert(conversation).values(data).returning();
    return newConv;
  } catch (error) {
    console.error("Error creating conversation:", error);
    throw new Error("Failed to create conversation");
  }
}

export async function getConversationsByUserId(userId: string): Promise<Conversation[]> {
  const db = getDb();
  try {
    return await db
      .select()
      .from(conversation)
      .where(eq(conversation.userId, userId))
      .orderBy(desc(conversation.updatedAt));
  } catch (error) {
    console.error("Error getting conversations:", error);
    return [];
  }
}

export async function getConversationById(id: string): Promise<Conversation | null> {
  const db = getDb();
  try {
    const [conv] = await db.select().from(conversation).where(eq(conversation.id, id)).limit(1);
    return conv ?? null;
  } catch (error) {
    console.error("Error getting conversation:", error);
    return null;
  }
}

export async function updateConversation(
  id: string,
  data: Partial<Omit<Conversation, "id" | "createdAt" | "userId">>
): Promise<Conversation | null> {
  const db = getDb();
  try {
    const [updated] = await db
      .update(conversation)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(conversation.id, id))
      .returning();
    return updated ?? null;
  } catch (error) {
    console.error("Error updating conversation:", error);
    return null;
  }
}

export async function deleteConversation(id: string, userId: string): Promise<boolean> {
  const db = getDb();
  try {
    const deleted = await db
      .delete(conversation)
      .where(and(eq(conversation.id, id), eq(conversation.userId, userId)))
      .returning({ id: conversation.id });
    return deleted.length > 0;
  } catch (error) {
    console.error("Error deleting conversation:", error);
    return false;
  }
}

export async function saveMessages(messages: Array<Omit<Message, "id" | "createdAt">>): Promise<Message[]> {
  const db = getDb();
  try {
    return await db.insert(message).values(messages).returning();
  } catch (error) {
    console.error("Error saving messages:", error);
    throw new Error("Failed to save messages");
  }
}

export async function getMessagesByConversationId(conversationId: string): Promise<Message[]> {
  const db = getDb();
  try {
    return await db
      .select()
      .from(message)
      .where(eq(message.chatId, conversationId))
      .orderBy(asc(message.createdAt));
  } catch (error) {
    console.error("Error getting messages:", error);
    return [];
  }
}

export async function createQuiz(
  data: Omit<Quiz, "id" | "createdAt" | "updatedAt">
): Promise<Quiz> {
  const db = getDb();
  try {
    const [newQuiz] = await db.insert(quiz).values(data).returning();
    return newQuiz;
  } catch (error) {
    console.error("Error creating quiz:", error);
    throw new Error("Failed to create quiz");
  }
}

export async function getQuizById(id: string): Promise<Quiz | null> {
  const db = getDb();
  try {
    const [q] = await db.select().from(quiz).where(eq(quiz.id, id)).limit(1);
    return q ?? null;
  } catch (error) {
    console.error("Error getting quiz:", error);
    return null;
  }
}

export async function getQuizzesByUserId(userId: string): Promise<Quiz[]> {
  const db = getDb();
  try {
    return await db
      .select()
      .from(quiz)
      .where(eq(quiz.userId, userId))
      .orderBy(desc(quiz.createdAt));
  } catch (error) {
    console.error("Error getting quizzes:", error);
    return [];
  }
}

export async function getQuizzesByDocumentId(documentId: string): Promise<Quiz[]> {
  const db = getDb();
  try {
    return await db
      .select()
      .from(quiz)
      .where(eq(quiz.documentId, documentId))
      .orderBy(desc(quiz.createdAt));
  } catch (error) {
    console.error("Error getting quizzes by document:", error);
    return [];
  }
}

export async function createQuizQuestions(
  questions: Array<Omit<QuizQuestion, "id" | "createdAt">>
): Promise<QuizQuestion[]> {
  const db = getDb();
  try {
    return await db.insert(quizQuestion).values(questions).returning();
  } catch (error) {
    console.error("Error creating quiz questions:", error);
    throw new Error("Failed to create quiz questions");
  }
}

export async function getQuizQuestionsByQuizId(quizId: string): Promise<QuizQuestion[]> {
  const db = getDb();
  try {
    return await db
      .select()
      .from(quizQuestion)
      .where(eq(quizQuestion.quizId, quizId))
      .orderBy(asc(quizQuestion.createdAt));
  } catch (error) {
    console.error("Error getting quiz questions:", error);
    return [];
  }
}

export async function createQuizAttempt(
  data: Omit<QuizAttempt, "id" | "createdAt">
): Promise<QuizAttempt> {
  const db = getDb();
  try {
    const [attempt] = await db.insert(quizAttempt).values(data).returning();
    return attempt;
  } catch (error) {
    console.error("Error creating quiz attempt:", error);
    throw new Error("Failed to create quiz attempt");
  }
}

export async function updateQuizAttempt(
  id: string,
  data: Partial<Omit<QuizAttempt, "id" | "createdAt" | "userId" | "quizId" | "startedAt">>
): Promise<QuizAttempt | null> {
  const db = getDb();
  try {
    const [updated] = await db
      .update(quizAttempt)
      .set(data)
      .where(eq(quizAttempt.id, id))
      .returning();
    return updated ?? null;
  } catch (error) {
    console.error("Error updating quiz attempt:", error);
    return null;
  }
}

export async function getQuizAttemptsByUserId(userId: string): Promise<QuizAttempt[]> {
  const db = getDb();
  try {
    return await db
      .select()
      .from(quizAttempt)
      .where(eq(quizAttempt.userId, userId))
      .orderBy(desc(quizAttempt.createdAt));
  } catch (error) {
    console.error("Error getting quiz attempts:", error);
    return [];
  }
}

export async function getQuizAttemptById(id: string): Promise<QuizAttempt | null> {
  const db = getDb();
  try {
    const [attempt] = await db.select().from(quizAttempt).where(eq(quizAttempt.id, id)).limit(1);
    return attempt ?? null;
  } catch (error) {
    console.error("Error getting quiz attempt:", error);
    return null;
  }
}

export async function createSummary(
  data: Omit<Summary, "id" | "createdAt" | "updatedAt">
): Promise<Summary> {
  const db = getDb();
  try {
    const [newSummary] = await db.insert(summary).values(data).returning();
    return newSummary;
  } catch (error) {
    console.error("Error creating summary:", error);
    throw new Error("Failed to create summary");
  }
}

export async function getSummariesByUserId(userId: string): Promise<Summary[]> {
  const db = getDb();
  try {
    return await db
      .select()
      .from(summary)
      .where(eq(summary.userId, userId))
      .orderBy(desc(summary.createdAt));
  } catch (error) {
    console.error("Error getting summaries:", error);
    return [];
  }
}

export async function getSummariesByDocumentId(documentId: string): Promise<Summary[]> {
  const db = getDb();
  try {
    return await db
      .select()
      .from(summary)
      .where(eq(summary.documentId, documentId))
      .orderBy(desc(summary.createdAt));
  } catch (error) {
    console.error("Error getting summaries by document:", error);
    return [];
  }
}

export async function getSummaryById(id: string): Promise<Summary | null> {
  const db = getDb();
  try {
    const [s] = await db.select().from(summary).where(eq(summary.id, id)).limit(1);
    return s ?? null;
  } catch (error) {
    console.error("Error getting summary:", error);
    return null;
  }
}

export async function deleteQuiz(id: string, userId: string): Promise<boolean> {
  const db = getDb();
  try {
    const deleted = await db
      .delete(quiz)
      .where(and(eq(quiz.id, id), eq(quiz.userId, userId)))
      .returning({ id: quiz.id });
    return deleted.length > 0;
  } catch (error) {
    console.error("Error deleting quiz:", error);
    return false;
  }
}

export async function deleteSummary(id: string, userId: string): Promise<boolean> {
  const db = getDb();
  try {
    const deleted = await db
      .delete(summary)
      .where(and(eq(summary.id, id), eq(summary.userId, userId)))
      .returning({ id: summary.id });
    return deleted.length > 0;
  } catch (error) {
    console.error("Error deleting summary:", error);
    return false;
  }
}

export async function getDashboardStats(userId: string): Promise<{
  totalDocuments: number;
  recentDocuments: Document[];
  recentConversations: Conversation[];
  recentQuizzes: Quiz[];
}> {
  const db = getDb();
  try {
    const [totalDocs, recentDocs, recentConvs, recentQuizzes] = await Promise.all([
      db.select({ count: count() }).from(document).where(eq(document.userId, userId)),
      db
        .select()
        .from(document)
        .where(eq(document.userId, userId))
        .orderBy(desc(document.createdAt))
        .limit(5),
      db
        .select()
        .from(conversation)
        .where(eq(conversation.userId, userId))
        .orderBy(desc(conversation.updatedAt))
        .limit(5),
      db
        .select()
        .from(quiz)
        .where(eq(quiz.userId, userId))
        .orderBy(desc(quiz.createdAt))
        .limit(5),
    ]);

    return {
      totalDocuments: totalDocs[0]?.count ?? 0,
      recentDocuments: recentDocs,
      recentConversations: recentConvs,
      recentQuizzes: recentQuizzes,
    };
  } catch (error) {
    console.error("Error getting dashboard stats:", error);
    return {
      totalDocuments: 0,
      recentDocuments: [],
      recentConversations: [],
      recentQuizzes: [],
    };
  }
}

export async function createFlashcards(
  cards: Array<
    Omit<
      Flashcard,
      | "id"
      | "reviewCount"
      | "easeFactor"
      | "intervalDays"
      | "lastReviewedAt"
      | "nextReviewAt"
      | "createdAt"
      | "updatedAt"
    >
  >
): Promise<Flashcard[]> {
  if (cards.length === 0) return [];
  const db = getDb();
  try {
    return await db.insert(flashcard).values(cards).returning();
  } catch (error) {
    console.error("Error creating flashcards:", error);
    throw new Error("Failed to create flashcards");
  }
}

export async function getFlashcardsByUserId(userId: string): Promise<
  Array<Flashcard & { documentTitle: string | null }>
> {
  const db = getDb();
  try {
    const rows = await db
      .select({
        ...getTableColumns(flashcard),
        documentTitle: document.title,
      })
      .from(flashcard)
      .leftJoin(document, eq(flashcard.documentId, document.id))
      .where(eq(flashcard.userId, userId))
      .orderBy(asc(flashcard.nextReviewAt), desc(flashcard.createdAt));

    return rows;
  } catch (error) {
    console.error("Error getting flashcards:", error);
    return [];
  }
}

export async function getFlashcardById(id: string): Promise<Flashcard | null> {
  const db = getDb();
  try {
    const [card] = await db
      .select()
      .from(flashcard)
      .where(eq(flashcard.id, id))
      .limit(1);
    return card ?? null;
  } catch (error) {
    console.error("Error getting flashcard:", error);
    return null;
  }
}

export async function updateFlashcardById(
  id: string,
  userId: string,
  data: Partial<
    Pick<Flashcard, "question" | "answer" | "explanation" | "subject" | "topic" | "difficulty">
  >
): Promise<Flashcard | null> {
  const db = getDb();
  try {
    const [updated] = await db
      .update(flashcard)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(flashcard.id, id), eq(flashcard.userId, userId)))
      .returning();
    return updated ?? null;
  } catch (error) {
    console.error("Error updating flashcard:", error);
    return null;
  }
}

export async function deleteFlashcardById(id: string, userId: string): Promise<boolean> {
  const db = getDb();
  try {
    const deleted = await db
      .delete(flashcard)
      .where(and(eq(flashcard.id, id), eq(flashcard.userId, userId)))
      .returning({ id: flashcard.id });
    return deleted.length > 0;
  } catch (error) {
    console.error("Error deleting flashcard:", error);
    return false;
  }
}

export async function recordFlashcardReview(params: {
  userId: string;
  flashcardId: string;
  rating: ReviewRating;
  idempotencyKey?: string;
}): Promise<{
  flashcard: Flashcard;
  review: FlashcardReview;
  deduplicated: boolean;
}> {
  const db = getDb();

  return await db.transaction(async (tx) => {
    if (params.idempotencyKey) {
      const [existingReview] = await tx
        .select()
        .from(flashcardReview)
        .where(
          and(
            eq(flashcardReview.userId, params.userId),
            eq(flashcardReview.idempotencyKey, params.idempotencyKey)
          )
        )
        .limit(1);

      if (existingReview) {
        const [currentCard] = await tx
          .select()
          .from(flashcard)
          .where(and(eq(flashcard.id, params.flashcardId), eq(flashcard.userId, params.userId)))
          .limit(1);
        if (!currentCard) {
          throw new Error("Flashcard not found");
        }
        return { flashcard: currentCard, review: existingReview, deduplicated: true };
      }
    }

    const [currentCard] = await tx
      .select()
      .from(flashcard)
      .where(and(eq(flashcard.id, params.flashcardId), eq(flashcard.userId, params.userId)))
      .limit(1);

    if (!currentCard) {
      throw new Error("Flashcard not found");
    }

    const now = new Date();
    const next = calculateNextReview(
      {
        reviewCount: currentCard.reviewCount,
        easeFactor: currentCard.easeFactor,
        intervalDays: currentCard.intervalDays,
      },
      params.rating,
      now
    );

    const [updatedCard] = await tx
      .update(flashcard)
      .set({
        reviewCount: next.reviewCount,
        easeFactor: next.easeFactor,
        intervalDays: next.intervalDays,
        lastReviewedAt: now,
        nextReviewAt: next.nextReviewAt,
        updatedAt: now,
      })
      .where(and(eq(flashcard.id, params.flashcardId), eq(flashcard.userId, params.userId)))
      .returning();

    const [createdReview] = await tx
      .insert(flashcardReview)
      .values({
        userId: params.userId,
        flashcardId: params.flashcardId,
        rating: params.rating,
        previousIntervalDays: currentCard.intervalDays,
        newIntervalDays: next.intervalDays,
        previousEaseFactor: currentCard.easeFactor,
        newEaseFactor: next.easeFactor,
        idempotencyKey: params.idempotencyKey ?? null,
        reviewedAt: now,
      })
      .returning();

    return { flashcard: updatedCard, review: createdReview, deduplicated: false };
  });
}

export async function recordStudyActivity(data: {
  userId: string;
  activityType: StudyActivity["activityType"];
  documentId?: string | null;
  subject?: string | null;
  topic?: string | null;
  durationSeconds?: number;
  itemsCount?: number;
  sourceEventId?: string | null;
}): Promise<StudyActivity | null> {
  const db = getDb();
  try {
    if (data.sourceEventId) {
      const [existing] = await db
        .select()
        .from(studyActivity)
        .where(
          and(
            eq(studyActivity.userId, data.userId),
            eq(studyActivity.activityType, data.activityType),
            eq(studyActivity.sourceEventId, data.sourceEventId)
          )
        )
        .limit(1);
      if (existing) return existing;
    }

    const [created] = await db
      .insert(studyActivity)
      .values({
        userId: data.userId,
        activityType: data.activityType,
        documentId: data.documentId ?? null,
        subject: data.subject ?? null,
        topic: data.topic ?? null,
        durationSeconds: data.durationSeconds ?? 0,
        itemsCount: data.itemsCount ?? 0,
        sourceEventId: data.sourceEventId ?? null,
      })
      .returning();

    return created;
  } catch (error) {
    console.error("Error recording study activity:", error);
    return null;
  }
}

export async function getAnalyticsRawData(userId: string) {
  const db = getDb();
  const [cards, reviews, attempts, activities, summaries] = await Promise.all([
    db.select().from(flashcard).where(eq(flashcard.userId, userId)),
    db.select().from(flashcardReview).where(eq(flashcardReview.userId, userId)),
    db
      .select({
        id: quizAttempt.id,
        quizId: quizAttempt.quizId,
        quizTitle: quiz.title,
        documentId: quiz.documentId,
        documentTitle: document.title,
        subject: document.subject,
        score: quizAttempt.score,
        totalQuestions: quiz.questionCount,
        completedAt: quizAttempt.completedAt,
        createdAt: quizAttempt.createdAt,
      })
      .from(quizAttempt)
      .innerJoin(quiz, eq(quizAttempt.quizId, quiz.id))
      .innerJoin(document, eq(quiz.documentId, document.id))
      .where(eq(quizAttempt.userId, userId)),
    db.select().from(studyActivity).where(eq(studyActivity.userId, userId)),
    db
      .select({
        id: summary.id,
        documentId: summary.documentId,
        subject: document.subject,
        createdAt: summary.createdAt,
      })
      .from(summary)
      .innerJoin(document, eq(summary.documentId, document.id))
      .where(eq(summary.userId, userId)),
  ]);

  return { cards, reviews, attempts, activities, summaries };
}