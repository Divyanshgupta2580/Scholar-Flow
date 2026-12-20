# ScholarFlow — Consolidated Project Reference

> **Purpose:** Single reference document combining the useful architecture, deployment, security, algorithm, and QA details from the 11 archived `SCHOLARFLOW_*.md` reports.  
> **Production URL:** https://scholar-flow-blush.vercel.app/  
> **Repository:** https://github.com/Divyanshgupta2580/Scholar-Flow  
> **Last Consolidated:** 2026-12-20

---

## 1. Free-Tier Architecture & Quotas

ScholarFlow runs on a **$0/month free-tier stack** with no credit card or paid services required:

| Layer | Provider / Package | Key Details & Free Quotas |
| --- | --- | --- |
| **Framework** | Next.js `16.5.2` (App Router, Turbopack, `proxy.ts`), React `19.3.1`, TypeScript `7.0.2` | `vercel.json` sets `framework: "nextjs"`; `maxDuration = 60` on AI routes |
| **Hosting** | **Vercel Hobby** | Personal projects; `100 GB` bandwidth/mo; serverless functions |
| **Database & Vectors** | **Neon Free** (`PostgreSQL 18.7` + `pgvector 0.8.7`, `drizzle-orm`, pooled `prepare: false`) | `0.5 GB` storage, `100` CU-hours/mo (auto-scales to zero when idle; `~1–2s` cold wake-up) |
| **AI & Embeddings** | **Google Gemini Free Tier** (`@ai-sdk/google`: `gemini-flash-lite-latest` + `gemini-embedding-001` at `1536` dims) | Subject to free-tier RPM/RPD/TPM limits; `429` / `RESOURCE_EXHAUSTED` returns user-friendly HTTP `429` |
| **PDF & Auth** | `unpdf`, `jose` (`HS256` JWT), `bcrypt-ts` (`cost = 12`), `lib/rate-limit.ts` | Zero external storage or Redis required |

> **Historical note:** The app originally used `@ai-sdk/gateway` (`moonshotai/kimi-k2.5` + `openai/text-embedding-3-small`) and `middleware.ts`, and was migrated to direct free-tier `@ai-sdk/google` and Next.js 16 `proxy.ts` while preserving `vector(1536)` `HNSW` index compatibility.

---

## 2. Environment Variables & Deployment

Never commit `.env.local` (already gitignored via `.env*.local`).

| Variable | Required | Purpose |
| --- | --- | --- |
| `POSTGRES_URL` | Yes | Neon pooled PostgreSQL URL (`sslmode=require`) for runtime (`prepare: false`) |
| `POSTGRES_URL_NON_POOLING` | Optional (recommended for migrations) | Direct Neon URL used by `drizzle-kit` / `pnpm db:migrate` |
| `AUTH_SECRET` | Yes (`openssl rand -base64 32`) | `HS256` JWT session signing & verification (throws in production if unset) |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Yes | Free-tier Google Gemini API key for chat, summaries, quizzes, flashcards & 1536d embeddings |

### Standard Commands

```bash
pnpm dev           # Local dev server (Turbopack)
pnpm typecheck     # TypeScript check (tsc --noEmit)
pnpm test:unit     # Unit tests (tsx --test tests/unit/*.test.ts)
pnpm build         # Production build
pnpm db:generate   # Generate Drizzle migrations
pnpm db:migrate    # Apply migrations to PostgreSQL
pnpm audit --prod  # Production dependency audit
```

### Deployment Steps (Vercel Hobby)
1. Enable `CREATE EXTENSION IF NOT EXISTS vector;` on Neon and run `pnpm db:migrate`.
2. Verify `pnpm test:unit`, `pnpm typecheck`, `pnpm build`, and `pnpm audit --prod`.
3. Configure `POSTGRES_URL`, `AUTH_SECRET`, `GOOGLE_GENERATIVE_AI_API_KEY` (and optional `POSTGRES_URL_NON_POOLING`) in Vercel.
4. Push to `main` and smoke-test the live URL.

---

## 3. Database Schema & Key Tables

Defined in `lib/db/schema.ts` (with `pgvector` HNSW `vector_cosine_ops` index on `DocumentChunk.embedding` at `1536` dims):

- **Core:** `User`, `Document`, `DocumentChunk`, `Conversation`, `Message`, `Summary`, `Quiz`, `QuizQuestion`, `QuizAttempt`
- **Flashcards & Analytics:**
  - `Flashcard`: `userId`, `documentId` (set null on delete), `subject`, `topic`, `question`, `answer`, `explanation`, `difficulty`, `pageNumber`, `reviewCount`, `easeFactor`, `intervalDays`, `lastReviewedAt`, `nextReviewAt`. Indexed on `userId`, `documentId`, `subject`, and `(userId, nextReviewAt)`.
  - `FlashcardReview`: `userId`, `flashcardId` (cascade), `rating` (`again|hard|good|easy`), previous/new interval & ease factor, `idempotencyKey`. Unique index on `(userId, idempotencyKey)`.
  - `StudyActivity`: `userId`, `activityType`, `documentId`, `subject`, `topic`, `durationSeconds`, `itemsCount`, `sourceEventId`. Unique index on `(userId, activityType, sourceEventId)`.

---

## 4. Core Business Logic & Algorithms

### SM-2 Spaced Repetition (`lib/spaced-repetition.ts`)
- Ease factor clamped to `[1.3, 3.0]` (default `2.5`); intervals clamped to `[1, 365]` days (except `again` short retry).
- **`again`:** `reviewCount = 0`, `intervalDays = 0`, `easeFactor = max(1.3, ease - 0.2)`, retry in `10 minutes`.
- **`hard`:** `easeFactor = max(1.3, ease - 0.15)`; `1 day` first review, else `max(interval + 1, round(interval * 1.2))`.
- **`good`:** Keeps `easeFactor`; `1 day` → `6 days` → `round(interval * easeFactor)`.
- **`easy`:** `easeFactor = min(3.0, ease + 0.15)`; `4 days` → `10 days` → `round(interval * easeFactor * 1.3)`.

### Study Analytics (`lib/analytics.ts`)
- **Study Sessions:** Distinct `flashcard_session` events (deduplicated by `sourceEventId`) + completed `QuizAttempt` IDs in range (`7d` / `30d` / `90d`). Document uploads are never counted.
- **Topics Completed:** Distinct topics/subjects with mastered flashcards (`intervalDays >= 6` or `reviewCount >= 2`) or `>= 70%` quiz accuracy in range.
- **Quiz Accuracy:** `round((sum(score) / sum(totalQuestions)) * 100)` (`null` when 0 attempts, rendered as `—`).
- **Flashcards Due:** Count of cards with `nextReviewAt <= endOfDay(now)`.
- **Weak Topics:** Flagged only when sufficient evidence exists (`>= 2` quiz questions or `>= 2` reviews) AND (`quizAccuracy < 70%` OR `"again"` rate `>= 40%`).

### Hybrid Multi-Part RAG Retrieval (`lib/ai/rag-helpers.ts`, `lib/ai/rag.ts`, `lib/db/queries.ts`)
- Deterministic, zero-LLM-cost query decomposition (`decomposeRetrievalQueries`) paired with a single batched `embedMany` call (`1536` dims).
- Primary vector threshold: `0.70`.
- When a query/sub-query returns `0` hits above `0.70`, falls back to scoped lexical + vector search (`searchChunksByKeywords`, `minSimilarity: 0.52` + `ILIKE` on extracted `>= 4`-char keywords).
- Results merged by max similarity (`mergeRetrievedChunks`) with strict `userId` and optional `documentId` scoping.

### Safe Markdown & LaTeX Renderer (`components/ui/markdown-content.tsx`)
- Zero-dependency pure-React component (no `dangerouslySetInnerHTML`) rendering headings, bold/italic, lists, code blocks, blockquotes, `[Source N: ...]` citation pills, and common inline/display LaTeX symbols (`<sub>`/`<sup>`, Unicode math).

---

## 5. Security Summary

- **Route Protection (`proxy.ts`):** Protected dashboard pages redirect unauthenticated requests (`307 -> /login?redirect=...`); protected API routes return `401 Unauthorized`.
- **Sessions & Passwords:** `HS256` JWT cookies via `jose` (`lib/session.ts`, Edge-safe) and `bcrypt-ts` (`cost = 12`). Production throws if `AUTH_SECRET` is unset.
- **Rate Limiting (`lib/rate-limit.ts`):** Zero-cost in-memory limiter on `/api/auth/login`, `/api/auth/register`, and `/api/user/password` (returns `429` + `Retry-After`). Note: per-instance scope without Redis.
- **IDOR / Ownership Isolation:** Every dynamic `[id]` API route (`documents`, `conversations`, `quizzes`, `summaries`, `flashcards`, `flashcards/[id]/review`) verifies `resource.userId === session.userId` (`403 Forbidden` otherwise).
- **Upload Validation:** Enforces `application/pdf`, non-empty size, `<= 10 MB`, `%PDF-` magic bytes (`400`), and catches malformed/corrupt PDFs via `InvalidPdfError` (`422` + orphaned DB row cleanup).
- **Secrets & Dependencies:** `0` secrets committed; `.env.local` gitignored; `pnpm audit --prod` reports `0` known vulnerabilities.

---

## 6. Key Bugs Resolved (Historical Summary)

- Migrated `middleware.ts` (Edge Runtime `postgres` crash) → Edge-safe `lib/session.ts` + Next.js 16 `proxy.ts`.
- Replaced stubbed handlers for profile update, password change, account delete, summary delete, quiz delete, and missing quiz `GET`/`POST` grading routes.
- Fixed `postgres.js` `.returning()` deletes, async password hashing `await`, `unpdf` `pdf.numPages`, and AI SDK v7 / `@ai-sdk/react` v4 mismatches.
- Fixed mobile (`375x812`) layout overflows on `/` hero & header, `/analytics` Subject Performance table, and `/settings` `"Danger Zone"` tab.
- Added `InvalidPdfError` (`422`) + cleanup on malformed PDF uploads.
- Added hybrid multi-part RAG retrieval so multi-page questions retrieve all relevant chunks while still abstaining on absent topics.
- Built XSS-safe `MarkdownContent` renderer, cleaned up `?conversationId=` on `New Chat`, and added past attempt history/score badges on `/quizzes`.

---

## 7. Known Minor Limitations & Operational Notes

- **Complex LaTeX environments** (e.g., multi-line matrices) render as monospaced math text rather than full KaTeX SVG layout.
- **No embedded PDF previewer / raw chunk viewer** in `/documents` (cards show title, page count, file size, and `completed` status).
- **Client-side `accept=".pdf"` hint** can be overridden in OS file pickers; server validation remains authoritative (`400`/`422`).
- **Lexical RAG fallback** uses `ILIKE` substring matching on `>= 4`-char keywords; synonyms rely on the `0.70` vector threshold.
- **In-memory rate limiter** resets across serverless cold starts / separate instances.
- **Free-tier quotas:** Keep Gemini free-tier RPM/RPD limits and Neon `~1–2s` idle wake-up in mind.

---

## 8. Latest Post-Audit Verification Baseline (2026-12-18)

| Check | Result |
| --- | --- |
| `pnpm test:unit` | **PASS** (`17/17` tests passing) |
| `pnpm typecheck` (`tsc --noEmit`) | **PASS** (`0` errors) |
| `pnpm build` | **PASS** (`31/31` routes compiled) |
| `pnpm audit --prod` | **PASS** (`No known vulnerabilities found`) |
| Browser Regression (`375x812`, `390x844`, `768x1024`, `1440x900`) | **PASS** (`0` console errors, `0` horizontal overflow) |
| Account Deletion (`DELETE /api/user/account`) | Excluded during live audit for safety |
