CREATE TABLE "Conversation" (
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"documentId" uuid,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"userId" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "Document" (
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"fileName" text NOT NULL,
	"fileSize" integer NOT NULL,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pageCount" integer DEFAULT 0 NOT NULL,
	"processingStatus" varchar DEFAULT 'pending' NOT NULL,
	"subject" varchar(100),
	"title" text NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"userId" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "DocumentChunk" (
	"content" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"documentId" uuid NOT NULL,
	"embedding" vector(1536),
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"metadata" json,
	"pageNumber" integer
);
--> statement-breakpoint
CREATE TABLE "Flashcard" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"userId" uuid NOT NULL,
	"documentId" uuid,
	"subject" varchar(100),
	"topic" varchar(160),
	"question" text NOT NULL,
	"answer" text NOT NULL,
	"explanation" text,
	"difficulty" varchar DEFAULT 'medium' NOT NULL,
	"pageNumber" integer,
	"reviewCount" integer DEFAULT 0 NOT NULL,
	"easeFactor" double precision DEFAULT 2.5 NOT NULL,
	"intervalDays" integer DEFAULT 0 NOT NULL,
	"lastReviewedAt" timestamp,
	"nextReviewAt" timestamp DEFAULT now() NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "FlashcardReview" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"userId" uuid NOT NULL,
	"flashcardId" uuid NOT NULL,
	"rating" varchar NOT NULL,
	"previousIntervalDays" integer NOT NULL,
	"newIntervalDays" integer NOT NULL,
	"previousEaseFactor" double precision NOT NULL,
	"newEaseFactor" double precision NOT NULL,
	"idempotencyKey" varchar(64),
	"reviewedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "Message" (
	"chatId" uuid NOT NULL,
	"content" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"role" varchar NOT NULL,
	"sources" json
);
--> statement-breakpoint
CREATE TABLE "Quiz" (
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"difficulty" varchar DEFAULT 'medium' NOT NULL,
	"documentId" uuid NOT NULL,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"questionCount" integer NOT NULL,
	"title" text NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"userId" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "QuizAttempt" (
	"answers" json NOT NULL,
	"completedAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"quizId" uuid NOT NULL,
	"score" integer,
	"startedAt" timestamp DEFAULT now() NOT NULL,
	"userId" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "QuizQuestion" (
	"correctAnswer" integer NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"explanation" text,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"options" json NOT NULL,
	"question" text NOT NULL,
	"quizId" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "StudyActivity" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"userId" uuid NOT NULL,
	"activityType" varchar NOT NULL,
	"documentId" uuid,
	"subject" varchar(100),
	"topic" varchar(160),
	"durationSeconds" integer DEFAULT 0 NOT NULL,
	"itemsCount" integer DEFAULT 0 NOT NULL,
	"sourceEventId" varchar(64),
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "Summary" (
	"content" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"documentId" uuid NOT NULL,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" varchar NOT NULL,
	"title" text NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"userId" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "User" (
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"email" varchar(256) NOT NULL,
	"emailVerified" boolean DEFAULT false NOT NULL,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"image" text,
	"name" text,
	"password" varchar(256),
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "User_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_documentId_Document_id_fk" FOREIGN KEY ("documentId") REFERENCES "public"."Document"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_userId_User_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "Document" ADD CONSTRAINT "Document_userId_User_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "DocumentChunk" ADD CONSTRAINT "DocumentChunk_documentId_Document_id_fk" FOREIGN KEY ("documentId") REFERENCES "public"."Document"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "Flashcard" ADD CONSTRAINT "Flashcard_userId_User_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "Flashcard" ADD CONSTRAINT "Flashcard_documentId_Document_id_fk" FOREIGN KEY ("documentId") REFERENCES "public"."Document"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "FlashcardReview" ADD CONSTRAINT "FlashcardReview_userId_User_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "FlashcardReview" ADD CONSTRAINT "FlashcardReview_flashcardId_Flashcard_id_fk" FOREIGN KEY ("flashcardId") REFERENCES "public"."Flashcard"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "Message" ADD CONSTRAINT "Message_chatId_Conversation_id_fk" FOREIGN KEY ("chatId") REFERENCES "public"."Conversation"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "Quiz" ADD CONSTRAINT "Quiz_documentId_Document_id_fk" FOREIGN KEY ("documentId") REFERENCES "public"."Document"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "Quiz" ADD CONSTRAINT "Quiz_userId_User_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "QuizAttempt" ADD CONSTRAINT "QuizAttempt_quizId_Quiz_id_fk" FOREIGN KEY ("quizId") REFERENCES "public"."Quiz"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "QuizAttempt" ADD CONSTRAINT "QuizAttempt_userId_User_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "QuizQuestion" ADD CONSTRAINT "QuizQuestion_quizId_Quiz_id_fk" FOREIGN KEY ("quizId") REFERENCES "public"."Quiz"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "StudyActivity" ADD CONSTRAINT "StudyActivity_userId_User_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "StudyActivity" ADD CONSTRAINT "StudyActivity_documentId_Document_id_fk" FOREIGN KEY ("documentId") REFERENCES "public"."Document"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "Summary" ADD CONSTRAINT "Summary_documentId_Document_id_fk" FOREIGN KEY ("documentId") REFERENCES "public"."Document"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "Summary" ADD CONSTRAINT "Summary_userId_User_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "conversation_user_id_idx" ON "Conversation" USING btree ("userId");--> statement-breakpoint
CREATE INDEX "conversation_document_id_idx" ON "Conversation" USING btree ("documentId");--> statement-breakpoint
CREATE INDEX "document_user_id_idx" ON "Document" USING btree ("userId");--> statement-breakpoint
CREATE INDEX "document_subject_idx" ON "Document" USING btree ("subject");--> statement-breakpoint
CREATE INDEX "document_chunk_document_id_idx" ON "DocumentChunk" USING btree ("documentId");--> statement-breakpoint
CREATE INDEX "document_chunk_embedding_idx" ON "DocumentChunk" USING hnsw ("embedding" vector_cosine_ops);--> statement-breakpoint
CREATE INDEX "flashcard_user_id_idx" ON "Flashcard" USING btree ("userId");--> statement-breakpoint
CREATE INDEX "flashcard_document_id_idx" ON "Flashcard" USING btree ("documentId");--> statement-breakpoint
CREATE INDEX "flashcard_subject_idx" ON "Flashcard" USING btree ("subject");--> statement-breakpoint
CREATE INDEX "flashcard_user_next_review_idx" ON "Flashcard" USING btree ("userId","nextReviewAt");--> statement-breakpoint
CREATE INDEX "flashcard_review_user_id_idx" ON "FlashcardReview" USING btree ("userId");--> statement-breakpoint
CREATE INDEX "flashcard_review_flashcard_id_idx" ON "FlashcardReview" USING btree ("flashcardId");--> statement-breakpoint
CREATE INDEX "flashcard_review_user_reviewed_at_idx" ON "FlashcardReview" USING btree ("userId","reviewedAt");--> statement-breakpoint
CREATE UNIQUE INDEX "flashcard_review_user_idempotency_idx" ON "FlashcardReview" USING btree ("userId","idempotencyKey");--> statement-breakpoint
CREATE INDEX "message_chat_id_idx" ON "Message" USING btree ("chatId");--> statement-breakpoint
CREATE INDEX "quiz_user_id_idx" ON "Quiz" USING btree ("userId");--> statement-breakpoint
CREATE INDEX "quiz_document_id_idx" ON "Quiz" USING btree ("documentId");--> statement-breakpoint
CREATE INDEX "quiz_attempt_user_id_idx" ON "QuizAttempt" USING btree ("userId");--> statement-breakpoint
CREATE INDEX "quiz_attempt_quiz_id_idx" ON "QuizAttempt" USING btree ("quizId");--> statement-breakpoint
CREATE INDEX "quiz_question_quiz_id_idx" ON "QuizQuestion" USING btree ("quizId");--> statement-breakpoint
CREATE INDEX "study_activity_user_id_idx" ON "StudyActivity" USING btree ("userId");--> statement-breakpoint
CREATE INDEX "study_activity_user_created_at_idx" ON "StudyActivity" USING btree ("userId","createdAt");--> statement-breakpoint
CREATE UNIQUE INDEX "study_activity_user_type_source_idx" ON "StudyActivity" USING btree ("userId","activityType","sourceEventId");--> statement-breakpoint
CREATE INDEX "summary_user_id_idx" ON "Summary" USING btree ("userId");--> statement-breakpoint
CREATE INDEX "summary_document_id_idx" ON "Summary" USING btree ("documentId");