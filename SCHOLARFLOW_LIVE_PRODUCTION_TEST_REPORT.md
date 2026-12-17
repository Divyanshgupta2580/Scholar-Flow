# ScholarFlow — Live Production Test Report

**Production URL:** `https://scholar-flow-blush.vercel.app/`  
**Audit Date:** 2026-12-18 (UTC: 2026-12-17T20:30Z–20:50Z)  
**Repository Commit:** `0150a8da9792aadd4d6ddbf2c7112195a111c990` (`main`)  
**Disposable Test Account:** `qa.audit.scholarflow.20261218@example.com` (credentials redacted)  
**Test Data:** Synthetic 2-page academic PDF (`biology_study_guide.pdf`, 2,933 bytes), `invalid_file.txt`, `malformed.pdf`

---

## Executive Summary of Test Categories

| Category | Scope | Outcome |
|---|---|---|
| **Live Production Tests** | Phases 1–8 on `https://scholar-flow-blush.vercel.app/` | Core workflows PASS; 3 mobile layout defects (`375x812`), 1 HTTP `500` on malformed PDF, and minor UI/RAG polish items |
| **Local Automated Tests** | `pnpm typecheck` & `pnpm test:unit` | PASS (`0` TypeScript errors; `8/8` unit tests passing) |
| **Static Code Inspection** | Phase 7 & 9 config/route/UI inspection | Verified `gemini-flash-lite-latest`, `gemini-embedding-001` (`1536` dims), Neon PostgreSQL, ownership checks (`401`/`403`/`404`), and root cause of mobile hero clipping |
| **Blocked / Not Tested** | Vercel CLI/dashboard logs & destructive account deletion | `BLOCKED` (Vercel CLI not installed locally) / `NOT TESTED` (account deletion excluded by safety rules) |

---

## 1. Live Production Tests (`https://scholar-flow-blush.vercel.app/`)

### Phase 1 — Public Deployment Inspection

| Feature | Exact Test Procedure | Status | Actual Observed Result | Evidence / Screenshot | Environment |
|---|---|---|---|---|---|
| Homepage Load & Console | Open `https://scholar-flow-blush.vercel.app/` in browser; inspect HTTP status, title, console errors, and network requests | **PASS** | HTTP `200 OK`; title `ScholarFlow — Learn • Ask • Achieve`; `0` console errors; `0` failed assets (only normal Next.js `?_rsc=` prefetch cancellations on navigation) | `19b096b5-.../step_6_shot_1.png` | Production |
| Branding, Typography & Assets | Inspect logo, colors, typography, `<svg>`/`<canvas>`/`<img>` elements on `/`, `/login`, `/register` | **PASS** | Dark-navy theme with blue-to-purple gradient, `11` inline `<svg>` + `1` `<canvas>` (`3D Knowledge Graph`) on `/`, `1` `/_next/image` (`586x818` on desktop) on auth pages; `0` broken images. Minor UX note: 1–1.5s blur-fade entrance animation briefly blurs headings on initial load | `19b096b5-.../step_6_shot_1.png` | Production |
| Navigation, Auth Links & Feature Descriptions | Click header links (`ScholarFlow`, `Sign in`, `Get Started`), hero CTAs (`Create Free Account`, `Sign in to Workspace`), and inspect 4 feature cards | **PASS** | All links navigate cleanly (`/` -> `/login`, `/register` HTTP `200`, `0` console errors); all 4 feature cards (`Academic PDF Library`, `Grounded RAG Chat`, `Structured Study Notes`, `Quizzes, Flashcards & Analytics`) render accurately | `19b096b5-.../step_11_shot_1.png` | Production |
| Footer | Inspect `contentinfo` footer | **PASS** | Renders `ScholarFlow • Learn • Ask • Achieve` and `AI-powered academic knowledge workspace` (`0` links) | `19b096b5-.../step_11_shot_1.png` | Production |
| Public Responsiveness (Desktop & Tablet) | Resize to `1440x900` and `768x1024`; check horizontal overflow and layout | **PASS** | `0` horizontal overflow on Desktop (`1440x900`) and Tablet (`768x1024`); 2-column feature grid on Tablet | `19b096b5-.../step_11_shot_2.png` | Production |
| Public Responsiveness (Mobile `375x812`) | Resize `/` to `375x812`; check bounding boxes, text clipping, and header wrapping | **FAIL** | Hero grid children (`lg:col-span-7` and `lg:col-span-5`) expand to `420px` wide at `x=16` (`436px > 375px`), clipping `h1`, subtitle, CTA buttons, trust pills, and 3D Knowledge Graph card ~61px off the right edge. Header links `Sign in` and `Get Started` wrap onto 2 lines. (`/login` and `/register` pass at `375x812` with `0` overflow) | `19b096b5-.../step_6_shot_2.png` | Production |

---

### Phase 2 — Registration and Authentication

| Feature | Exact Test Procedure | Status | Actual Observed Result | Evidence / Screenshot | Environment |
|---|---|---|---|---|---|
| Registration Validation | On `/register`, test empty submit, invalid email (`notanemail`), short password (`short`), and mismatched passwords | **PASS** | HTML5 validation blocks empty/invalid email/short password (`minlength="8"`); mismatched passwords show accessible `role="alert"` banner `"Passwords do not match"` with `0` POST requests | Phase 2 browser run | Production |
| Account Registration | Register `QA Audit User` (`qa.audit.scholarflow.20261218@example.com`) with valid password | **PASS** | `POST /api/auth/register` returned HTTP `200`; no email verification required; auto-signed in and redirected to `/dashboard` (`GET /api/dashboard` -> `200`) | Phase 2 browser run | Production |
| Sign In | Sign out and sign back in via `/login` with test account credentials | **PASS** | `POST /api/auth/login` returned HTTP `200`, redirected to `/dashboard`, loaded `QA Audit User` profile | Phase 2 browser run | Production |
| Session Persistence | Reload `/dashboard` (`page.reload()`) | **PASS** | Remained on `/dashboard` (HTTP `200`), `GET /api/dashboard` -> `200`, session persisted | Phase 2 browser run | Production |
| Protected Page Navigation | Navigate to `/documents`, `/chat`, `/summaries`, `/quizzes`, `/flashcards`, `/analytics`, `/settings` while authenticated | **PASS** | All 7 pages loaded with HTTP `200`, rendered headings/data cleanly, `0` console errors | `09bf5c02-.../step_26_shot_1.png` | Production |
| Sign Out & Post-Logout Protection | Click `Sign out`, then visit `/dashboard` and `/documents` directly | **PASS** | `POST /api/auth/logout` -> `200`, redirected to `/login`; direct navigation to `/dashboard` and `/documents` redirected to `/login?redirect=...` | Phase 2 browser run | Production |
| Incorrect Password Handling (1 attempt) | Submit `qa.audit.scholarflow.20261218@example.com` with an incorrect password on `/login` | **PASS** | `POST /api/auth/login` -> HTTP `401` (`{"error":"Invalid email or password"}`); alert banner shown on `/login` | Phase 2 browser run | Production |

---

### Phase 3 — PDF Document Workflow

| Feature | Exact Test Procedure | Status | Actual Observed Result | Evidence / Screenshot | Environment |
|---|---|---|---|---|---|
| Valid PDF Upload & Progress | On `/documents`, open Upload modal, attach `biology_study_guide.pdf` (2 pages, 2,933 bytes), click `Upload` | **PASS** | Button showed disabled `"Uploading..."`; `POST /api/documents/upload` -> HTTP `200`; toast `"Document uploaded successfully"`; document `c59dcee6-fa88-4cd4-8a83-4cbc6cc7bcc7` reached `processingStatus: "completed"` | `e8c691a5-.../step_38_shot_1.png` | Production |
| Document Metadata & Library | Inspect document card in `/documents` | **PASS** | Displays title `biology_study_guide`, `2 pages`, `2.9 KB`, relative timestamp, and green `completed` badge. (Note: chunk count is not displayed in UI) | `e8c691a5-.../step_38_shot_1.png` | Production |
| Extracted Text / Page Info Viewer | Check for preview or extracted text inspection on `/documents` and linked `/chat` view | **PARTIAL** | Page count (`2 pages`) is shown and text is confirmed indexed via RAG/summaries, but there is **no** PDF preview or extracted text/chunk viewer in the UI | `e8c691a5-.../step_38_shot_1.png` | Production |
| Library Persistence | Reload `/documents` (`page.reload()`) | **PASS** | `GET /api/documents` -> `200`; `biology_study_guide` persisted with `completed` status | `e8c691a5-.../step_38_shot_1.png` | Production |
| Invalid File Type Handling | Upload `invalid_file.txt` via Upload modal | **PASS** | Server rejected with HTTP `400` (`{"error":"Only PDF files are allowed"}`); toast `"Only PDF files are allowed"` displayed. (Note: client-side `accept=".pdf"` does not block submission after file selection) | Phase 3 browser run | Production |
| Malformed PDF Handling | Upload `malformed.pdf` (corrupted PDF header) via Upload modal | **PARTIAL** | Server rejected upload and left **no** broken record in DB, but returned HTTP `500` (`{"error":"Upload failed"}`) and toast `"Upload failed"` instead of a `400`/`422` validation error | Phase 3 browser run | Production |
| Document Deletion | Click `Delete biology_study_guide`, accept confirm dialog, reload `/documents` | **PASS** | `DELETE /api/documents/c59dcee6-fa88-4cd4-8a83-4cbc6cc7bcc7` -> HTTP `200` (`{"success":true}`); toast `"Document deleted"`; empty state `"No documents yet"` persisted after reload | `e8c691a5-.../step_186_shot_1_documents_after_delete_reload.png` | Production |

---

### Phase 4 — AI Chat and RAG

| Feature | Exact Test Procedure | Status | Actual Observed Result | Evidence / Screenshot | Environment |
|---|---|---|---|---|---|
| Grounded RAG Query & Citations | Select `biology_study_guide` in `/chat`; ask 2-part question about Calvin Cycle enzyme (Page 1) and total aerobic ATP yield (Page 2) | **PARTIAL** | `POST /api/chat` -> `200` SSE stream (real Gemini response). Accurately answered `30 to 32 ATP molecules` with inline `[Source 1: biology_study_guide (Page 2)]` and `[1] biology_study_guide p.2` badge. However, vector search only returned 1 chunk (Page 2, `similarity: 0.7088`) and missed Page 1 (`RuBisCO`), so the model abstained on that half. Raw Markdown (`* **...:**`) rendered literally | `e8c691a5-.../step_56.png` | Production |
| Out-of-Document Abstention | Ask `"What does this document say about quantum computing and the capital city of France?"` | **PASS** | `POST /api/chat` -> `200`; responded `"Based on your documents, there is no mention of quantum computing or the capital city of France."` with `0` `data-sources` and `0` fabricated citations | `e8c691a5-.../step_62_shot_1.png` | Production |
| Conversation Persistence | Reload `/chat`, open sidebar, click saved conversation | **PASS** | `GET /api/conversations` -> `200`; clicking item fetched `GET /api/conversations/43e2afe1-...` (`200`) and restored all 4 messages + `[1] biology_study_guide p.2` citation | `e8c691a5-.../step_62_shot_1.png` | Production |
| New Chat, Scope & Empty Input | Click `New Chat`, test empty/whitespace submit, switch between `All Documents` and `biology_study_guide` | **PASS** | `New Chat` reset UI to empty state (minor quirk: `?conversationId=...` remained in URL until scope switched); `Send message` stayed disabled on `""` / `"   "`; scope subtitle updated cleanly | Phase 4 browser run | Production |

---

### Phase 5 — Summaries, Quizzes, and Flashcards

| Feature | Exact Test Procedure | Status | Actual Observed Result | Evidence / Screenshot | Environment |
|---|---|---|---|---|---|
| AI Summary Generation & Persistence | On `/summaries`, generate `Complete Summary` for `biology_study_guide`; reload and reopen | **PASS** | `POST /api/summaries` -> HTTP `200` (`4935 ms`), toast `"Summary generated successfully"`. Content accurately covered RuBisCO, Calvin Cycle, and 30–32 ATP. Persisted across reload (`GET /api/summaries` -> `200`). Minor UI note: raw Markdown/LaTeX (`#`, `**`, `$\text{CO}_2$`) rendered as plain text | `e8c691a5-.../step_78_shot_1.png` | Production |
| AI Quiz Generation, Attempt & Scoring | On `/quizzes`, generate 5-question `Medium` quiz for `biology_study_guide`; answer all 5 and submit; reload `/quizzes` | **PASS** (with UI gap) | `POST /api/quizzes` -> `200` (`3257 ms`), 5 grounded MCQs. `POST /api/quizzes/[id]` -> `200` (`score: 5`, `totalQuestions: 5`, `percentage: 100`), displaying `"Great Job!"`, `5/5 Correct`, `100% Score`, and per-question explanations. Quiz persisted on reload, **but** `/quizzes` list does not display saved past attempt history/scores | `e8c691a5-.../step_95_shot_1_quiz_results_loaded.png`, `step_97_shot_1_quiz_history_after_reload.png` | Production |
| AI Flashcards & SM-2 Spaced Repetition | On `/flashcards`, generate 8 `Medium` cards for `biology_study_guide`; review all 8 using `Again` (x2), `Hard` (x2), `Good` (x2), `Easy` (x2); reload `/flashcards` | **PASS** | `POST /api/flashcards` -> `201` (`7378 ms`), 8 grounded cards (`p.1` & `p.2`). `POST /api/flashcards/[id]/review` -> `200` scheduled `Again` (`+10m`, `intervalDays: 0`, `easeFactor: 2.3`), `Hard` (`+1d`, `ease: 2.35`), `Good` (`+1d`, `ease: 2.5`), `Easy` (`+4d`, `ease: 2.65`). `POST /api/flashcards/session` -> `200`. Persisted after reload (`All Cards 8`, `Study Now 0`, `Due Today 2`, `Upcoming 6`) | `e8c691a5-.../step_113.png`, `step_115_shot_1_flashcards_reviewed_state.png` | Production |

---

### Phase 6 — Analytics and Profile

| Feature | Exact Test Procedure | Status | Actual Observed Result | Evidence / Screenshot | Environment |
|---|---|---|---|---|---|
| Study Analytics | Visit `/analytics` after Phases 3–5 activity; verify `GET /api/analytics?range=30d` and metrics | **PASS** | HTTP `200`; displayed exact test metrics: `8` reviews in range, `1` quiz attempt (`100%` accuracy), `8` total flashcards, `2` study sessions, `1` topic completed, `2` flashcards due today, `10` events on latest day in 30-day chart & 28-day heatmap, `General` subject row (`100%`) | `e8c691a5-.../step_127_shot_1_analytics_loaded.png` | Production |
| Profile Load & Update | On `/settings`, verify name/email, update name to `QA Audit User Updated`, reload, revert to `QA Audit User` | **PASS** | `PATCH /api/user/profile` -> `200`, toast `"Profile updated"`, persisted across reload, reverted cleanly | `e8c691a5-.../step_142_shot_2_settings_profile.png` | Production |
| Password Update Workflow | On `/settings` Security tab: test wrong current password (1 attempt), then update password and revert back | **PASS** | Wrong current password -> HTTP `400` (`{"error":"Current password is incorrect"}`); valid update -> HTTP `200` (`"Password changed"`); reverted cleanly (`200`) | `e8c691a5-.../step_142_shot_1_settings_security.png` | Production |
| Account Deletion | Excluded per audit safety rules | **NOT TESTED** | Not performed during audit | — | — |

---

### Phase 7 — Security and API Behavior

| Feature | Exact Test Procedure | Status | Actual Observed Result | Evidence / Screenshot | Environment |
|---|---|---|---|---|---|
| Unauthenticated Protected Pages | HTTP `GET` without cookies to `/dashboard`, `/documents`, `/chat`, `/summaries`, `/quizzes`, `/flashcards`, `/analytics`, `/settings` | **PASS** | All 8 routes returned HTTP `307` redirecting to `/login?redirect=%2F<route>` | Local `urllib` check against production | Production |
| Unauthenticated Protected APIs | HTTP `GET`/`POST` without cookies to 10 protected API routes + `GET /api/auth/session` | **PASS** | All 10 protected APIs returned HTTP `401` (`{"error":"Unauthorized"}`); `/api/auth/session` returned `200` (`{"user":null}`) | Local `urllib` check against production | Production |
| Secret & Error Leakage | Inspect browser console and API error responses across Phases 1–8 | **PASS** | `0` console errors; `0` secrets, tokens, DB URLs, or stack traces exposed in browser responses | Phases 1–8 | Production |

---

### Phase 8 — Desktop, Tablet, and Mobile Responsiveness

| Viewport & Scope | Exact Test Procedure | Status | Actual Observed Result | Evidence / Screenshot | Environment |
|---|---|---|---|---|---|
| Desktop (`1440x900`) — All 8 Authenticated Pages | Inspect `/dashboard`, `/documents`, `/chat`, `/summaries`, `/quizzes`, `/flashcards`, `/analytics`, `/settings` | **PASS** | `0` horizontal overflow (`scrollWidth <= innerWidth`), `0` clipped elements | `09bf5c02-.../step_26_shot_1.png` | Production |
| Tablet (`768x1024`) — All 8 Authenticated Pages | Inspect all 8 authenticated pages at `768x1024` | **PASS** | `0` horizontal overflow, `0` clipped elements | Phase 8 browser run | Production |
| Mobile (`375x812`) — Nav Drawer & 6 Core Pages | Test mobile nav drawer (`Open navigation menu` / `Close mobile sidebar`) and `/dashboard`, `/documents`, `/chat`, `/summaries`, `/quizzes`, `/flashcards` | **PASS** | Drawer opens (`256x812`) and closes cleanly; `0` horizontal overflow on all 6 pages | `e8c691a5-.../step_165_shot_1_mobile_dashboard.png`, `step_169_shot_1_mobile_quizzes.png`, `step_169_shot_2_mobile_flashcards.png` | Production |
| Mobile (`375x812`) — `/analytics` | Inspect `/analytics` at `375x812` | **FAIL** | Subject Performance `<table>` (`453px` wide) overflows `375px` viewport, causing page-level horizontal scroll (`Reviewed` and `Revision` columns extend past right edge) | `e8c691a5-.../step_169_shot_3_mobile_analytics.png` | Production |
| Mobile (`375x812`) — `/settings` | Inspect `/settings` tab bar at `375x812` | **FAIL** | `"Danger Zone"` tab button (`x=264`, width `159px`, right edge `423px > 375px`) is clipped at the card's right edge as `"! Dange"` | `e8c691a5-.../step_176_shot_2_mobile_settings_clipped_tab.png` | Production |

---

## 2. Local Automated Tests

| Check | Command | Status | Observed Result | Environment |
|---|---|---|---|---|
| TypeScript Type Check | `pnpm typecheck` (`tsc --noEmit`) | **PASS** | Exited `0` with `0` errors | Local |
| Unit Test Suite | `pnpm test:unit` (`tsx --test tests/unit/*.test.ts`) | **PASS** | `8/8` tests passing (`0` failed, `0` skipped) covering rate limiter, SM-2 algorithm, due-date helpers, analytics aggregation, and flashcard sanitizer | Local |

---

## 3. Static Code Inspection (Phases 7 & 9)

| Area | Files Inspected | Status | Observed Configuration / Findings | Environment |
|---|---|---|---|---|
| AI Provider & Model Config | `lib/constants.ts`, `lib/ai/providers.ts` | **PASS** | Uses `@ai-sdk/google` (`GOOGLE_GENERATIVE_AI_API_KEY`); chat model `gemini-flash-lite-latest`; embedding model `gemini-embedding-001` with `outputDimensionality: 1536`; no mock providers active | Local code inspection |
| Vector Database & Schema | `lib/db/schema.ts`, `lib/db/utils.ts` | **PASS** | PostgreSQL (`postgres` driver + Drizzle ORM) with `pgvector` `vector("embedding", { dimensions: 1536 })` and HNSW `vector_cosine_ops` index | Local code inspection |
| Env Var Contract | `.env.example`, `vercel.json` | **PASS** | Required env var names documented: `AUTH_SECRET`, `GOOGLE_GENERATIVE_AI_API_KEY`, `POSTGRES_URL`, optional `POSTGRES_URL_NON_POOLING`; `vercel.json` specifies `framework: "nextjs"` | Local code inspection |
| Ownership Enforcement | `app/api/{documents,conversations,quizzes,summaries,flashcards}/[id]/route.ts`, `app/api/flashcards/[id]/review/route.ts` | **PASS** | Every dynamic `[id]` route checks `session.userId`, returns `401` if unauthenticated, `404` if missing, and `403` if `resource.userId !== session.userId` | Local code inspection |
| Mobile Hero Clipping Root Cause | `app/page.tsx:107-182` | **CONFIRMED** | `<div className="grid lg:grid-cols-12 gap-10 items-center">` children lack `min-w-0`, allowing `max-w-[420px]` `TiltedCard` to widen the implicit mobile grid track to `420px` | Local code inspection |

---

## 4. Blocked or Intentionally Untested Checks

| Check | Status | Reason |
|---|---|---|
| Vercel CLI Deployment Branch, Commit & Runtime Logs | **BLOCKED** | `vercel` CLI is not installed in the local environment (`vercel not found`) and Vercel dashboard access was not available |
| Account Deletion (`DELETE /api/user/account`) | **NOT TESTED** | Excluded per audit safety rules ("Account deletion is NOT performed during this audit") |
| Cross-User IDOR Attempt | **NOT TESTED** | Excluded per audit safety rules ("Never inspect another user's records"); verified via static code inspection instead |
