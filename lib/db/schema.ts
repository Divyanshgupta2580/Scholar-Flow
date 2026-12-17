import type { InferSelectModel } from "drizzle-orm";
import {
  boolean,
  doublePrecision,
  foreignKey,
  index,
  integer,
  json,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
  vector,
} from "drizzle-orm/pg-core";

export const user = pgTable("User", {
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  email: varchar("email", { length: 256 }).notNull().unique(),
  emailVerified: boolean("emailVerified").notNull().default(false),
  id: uuid("id").primaryKey().notNull().defaultRandom(),
  image: text("image"),
  name: text("name"),
  password: varchar("password", { length: 256 }),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
});

export type User = InferSelectModel<typeof user>;

export const document = pgTable("Document", {
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  fileName: text("fileName").notNull(),
  fileSize: integer("fileSize").notNull(),
  id: uuid("id").primaryKey().notNull().defaultRandom(),
  pageCount: integer("pageCount").notNull().default(0),
  processingStatus: varchar("processingStatus", { enum: ["pending", "processing", "completed", "failed"] })
    .notNull()
    .default("pending"),
  subject: varchar("subject", { length: 100 }),
  title: text("title").notNull(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  userId: uuid("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
}, (table) => ({
  userIdIdx: index("document_user_id_idx").on(table.userId),
  subjectIdx: index("document_subject_idx").on(table.subject),
}));

export type Document = InferSelectModel<typeof document>;

export const documentChunk = pgTable("DocumentChunk", {
  content: text("content").notNull(),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  documentId: uuid("documentId")
    .notNull()
    .references(() => document.id, { onDelete: "cascade" }),
  embedding: vector("embedding", { dimensions: 1536 }),
  id: uuid("id").primaryKey().notNull().defaultRandom(),
  metadata: json("metadata").$type<{
    pageNumber?: number;
    startChar?: number;
    endChar?: number;
  }>(),
  pageNumber: integer("pageNumber"),
}, (table) => ({
  documentIdIdx: index("document_chunk_document_id_idx").on(table.documentId),
  embeddingIdx: index("document_chunk_embedding_idx").using("hnsw", table.embedding.op("vector_cosine_ops")),
}));

export type DocumentChunk = InferSelectModel<typeof documentChunk>;

export const conversation = pgTable("Conversation", {
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  documentId: uuid("documentId").references(() => document.id, { onDelete: "set null" }),
  id: uuid("id").primaryKey().notNull().defaultRandom(),
  title: text("title").notNull(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  userId: uuid("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
}, (table) => ({
  userIdIdx: index("conversation_user_id_idx").on(table.userId),
  documentIdIdx: index("conversation_document_id_idx").on(table.documentId),
}));

export type Conversation = InferSelectModel<typeof conversation>;

export const message = pgTable("Message", {
  chatId: uuid("chatId")
    .notNull()
    .references(() => conversation.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  id: uuid("id").primaryKey().notNull().defaultRandom(),
  role: varchar("role", { enum: ["user", "assistant", "system"] }).notNull(),
  sources: json("sources").$type<Array<{
    documentId: string;
    documentTitle: string;
    pageNumber?: number;
    chunkId: string;
    similarity: number;
  }>>(),
}, (table) => ({
  chatIdIdx: index("message_chat_id_idx").on(table.chatId),
}));

export type Message = InferSelectModel<typeof message>;

export const quiz = pgTable("Quiz", {
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  difficulty: varchar("difficulty", { enum: ["easy", "medium", "hard"] }).notNull().default("medium"),
  documentId: uuid("documentId")
    .notNull()
    .references(() => document.id, { onDelete: "cascade" }),
  id: uuid("id").primaryKey().notNull().defaultRandom(),
  questionCount: integer("questionCount").notNull(),
  title: text("title").notNull(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  userId: uuid("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
}, (table) => ({
  userIdIdx: index("quiz_user_id_idx").on(table.userId),
  documentIdIdx: index("quiz_document_id_idx").on(table.documentId),
}));

export type Quiz = InferSelectModel<typeof quiz>;

export const quizQuestion = pgTable("QuizQuestion", {
  correctAnswer: integer("correctAnswer").notNull(),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  explanation: text("explanation"),
  id: uuid("id").primaryKey().notNull().defaultRandom(),
  options: json("options").$type<string[]>().notNull(),
  question: text("question").notNull(),
  quizId: uuid("quizId")
    .notNull()
    .references(() => quiz.id, { onDelete: "cascade" }),
}, (table) => ({
  quizIdIdx: index("quiz_question_quiz_id_idx").on(table.quizId),
}));

export type QuizQuestion = InferSelectModel<typeof quizQuestion>;

export const quizAttempt = pgTable("QuizAttempt", {
  answers: json("answers").$type<number[]>().notNull(),
  completedAt: timestamp("completedAt"),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  id: uuid("id").primaryKey().notNull().defaultRandom(),
  quizId: uuid("quizId")
    .notNull()
    .references(() => quiz.id, { onDelete: "cascade" }),
  score: integer("score"),
  startedAt: timestamp("startedAt").notNull().defaultNow(),
  userId: uuid("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
}, (table) => ({
  userIdIdx: index("quiz_attempt_user_id_idx").on(table.userId),
  quizIdIdx: index("quiz_attempt_quiz_id_idx").on(table.quizId),
}));

export type QuizAttempt = InferSelectModel<typeof quizAttempt>;

export const summary = pgTable("Summary", {
  content: text("content").notNull(),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  documentId: uuid("documentId")
    .notNull()
    .references(() => document.id, { onDelete: "cascade" }),
  id: uuid("id").primaryKey().notNull().defaultRandom(),
  type: varchar("type", { enum: ["complete", "chapter", "concepts", "definitions", "revision"] }).notNull(),
  title: text("title").notNull(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  userId: uuid("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
}, (table) => ({
  userIdIdx: index("summary_user_id_idx").on(table.userId),
  documentIdIdx: index("summary_document_id_idx").on(table.documentId),
}));

export type Summary = InferSelectModel<typeof summary>;

export const flashcard = pgTable(
  "Flashcard",
  {
    id: uuid("id").primaryKey().notNull().defaultRandom(),
    userId: uuid("userId")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    documentId: uuid("documentId").references(() => document.id, {
      onDelete: "set null",
    }),
    subject: varchar("subject", { length: 100 }),
    topic: varchar("topic", { length: 160 }),
    question: text("question").notNull(),
    answer: text("answer").notNull(),
    explanation: text("explanation"),
    difficulty: varchar("difficulty", { enum: ["easy", "medium", "hard"] })
      .notNull()
      .default("medium"),
    pageNumber: integer("pageNumber"),
    reviewCount: integer("reviewCount").notNull().default(0),
    easeFactor: doublePrecision("easeFactor").notNull().default(2.5),
    intervalDays: integer("intervalDays").notNull().default(0),
    lastReviewedAt: timestamp("lastReviewedAt"),
    nextReviewAt: timestamp("nextReviewAt").notNull().defaultNow(),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  },
  (table) => ({
    userIdIdx: index("flashcard_user_id_idx").on(table.userId),
    documentIdIdx: index("flashcard_document_id_idx").on(table.documentId),
    subjectIdx: index("flashcard_subject_idx").on(table.subject),
    dueIdx: index("flashcard_user_next_review_idx").on(table.userId, table.nextReviewAt),
  })
);

export type Flashcard = InferSelectModel<typeof flashcard>;

export const flashcardReview = pgTable(
  "FlashcardReview",
  {
    id: uuid("id").primaryKey().notNull().defaultRandom(),
    userId: uuid("userId")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    flashcardId: uuid("flashcardId")
      .notNull()
      .references(() => flashcard.id, { onDelete: "cascade" }),
    rating: varchar("rating", { enum: ["again", "hard", "good", "easy"] }).notNull(),
    previousIntervalDays: integer("previousIntervalDays").notNull(),
    newIntervalDays: integer("newIntervalDays").notNull(),
    previousEaseFactor: doublePrecision("previousEaseFactor").notNull(),
    newEaseFactor: doublePrecision("newEaseFactor").notNull(),
    idempotencyKey: varchar("idempotencyKey", { length: 64 }),
    reviewedAt: timestamp("reviewedAt").notNull().defaultNow(),
  },
  (table) => ({
    userIdIdx: index("flashcard_review_user_id_idx").on(table.userId),
    flashcardIdIdx: index("flashcard_review_flashcard_id_idx").on(table.flashcardId),
    reviewedAtIdx: index("flashcard_review_user_reviewed_at_idx").on(
      table.userId,
      table.reviewedAt
    ),
    idempotencyIdx: uniqueIndex("flashcard_review_user_idempotency_idx").on(
      table.userId,
      table.idempotencyKey
    ),
  })
);

export type FlashcardReview = InferSelectModel<typeof flashcardReview>;

export const studyActivity = pgTable(
  "StudyActivity",
  {
    id: uuid("id").primaryKey().notNull().defaultRandom(),
    userId: uuid("userId")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    activityType: varchar("activityType", {
      enum: ["flashcard_session", "quiz_completed", "summary_generated", "document_studied"],
    }).notNull(),
    documentId: uuid("documentId").references(() => document.id, {
      onDelete: "set null",
    }),
    subject: varchar("subject", { length: 100 }),
    topic: varchar("topic", { length: 160 }),
    durationSeconds: integer("durationSeconds").notNull().default(0),
    itemsCount: integer("itemsCount").notNull().default(0),
    sourceEventId: varchar("sourceEventId", { length: 64 }),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
  },
  (table) => ({
    userIdIdx: index("study_activity_user_id_idx").on(table.userId),
    createdAtIdx: index("study_activity_user_created_at_idx").on(
      table.userId,
      table.createdAt
    ),
    sourceEventIdx: uniqueIndex("study_activity_user_type_source_idx").on(
      table.userId,
      table.activityType,
      table.sourceEventId
    ),
  })
);

export type StudyActivity = InferSelectModel<typeof studyActivity>;