# ScholarFlow — Post-Audit Fix Report

**Date:** 2026-12-18  
**Base Commit:** `0150a8da9792aadd4d6ddbf2c7112195a111c990` (`main`, uncommitted local fixes ready for review/push)  
**Local Verification Target:** `http://localhost:3005` (`next build` + `next start -p 3005`)

---

## Summary of Fixes & Regression Results

| Check | Command / Scope | Result |
|---|---|---|
| Unit Tests | `pnpm test:unit` | **PASS** (`17/17` tests passing, `0` failed) |
| TypeScript Check | `pnpm typecheck` (`tsc --noEmit`) | **PASS** (`0` errors) |
| Production Build | `pnpm build` (`next build`) | **PASS** (`31/31` routes compiled cleanly) |
| Dependency Security | `pnpm audit --prod` | **PASS** (`No known vulnerabilities found`) |
| Browser Regression | Real browser on `http://localhost:3005` | **PASS** (`0` console errors across all tested flows & viewports) |

---

## Priority 1 — Mobile Responsiveness Fixes

### 1.1 Landing Page Hero Clipping & Header Wrapping (`/`)
- **Original Defect:** At `375x812`, the hero grid columns lacked `min-w-0`, allowing the `max-w-[420px]` 3D Knowledge Graph card to widen the mobile grid track to `420px` and clip the `h1`, subtitle, CTA buttons, and card ~61px off the right edge. Header links (`Sign in`, `Get Started`) also wrapped onto 2 lines.
- **Files Changed:** `app/page.tsx`
- **Actual Fix:** Added `grid-cols-1` to the hero grid container, `min-w-0` to both `lg:col-span-7` and `lg:col-span-5` grid children, and `shrink-0` / `whitespace-nowrap` / `px-3 sm:px-4` to the header `<nav>` links.
- **Test Procedure:** Opened `http://localhost:3005/` in a real browser at `375x812`, `390x844`, `768x1024`, and `1440x900`, verifying `htmlBox.width === bodyBox.width === viewport.width` and single-line header links (`height: 36px`).
- **Test Result:** **PASS** (`0` clipping, `0` horizontal overflow at all 4 viewports; screenshot `d66a5fdd-.../step_2_shot_1_landing_375x812.png`).
- **Remaining Limitations:** None.

### 1.2 Analytics Subject Performance Table Overflow (`/analytics`)
- **Original Defect:** At `375x812`, the Subject Performance `<table>` (`~453px` wide) expanded its parent `.sf-card` grid item beyond the viewport, causing page-level horizontal scrolling.
- **Files Changed:** `app/(dashboard)/analytics/page.tsx`
- **Actual Fix:** Added `grid-cols-1` to the `lg:grid-cols-2` grid container and `min-w-0` to both `.sf-card` grid children so the existing `overflow-x-auto` wrapper scrolls the table internally without widening the page.
- **Test Procedure:** Tested `/analytics` with populated Subject Performance data at `375x812` and `390x844` in a real browser.
- **Test Result:** **PASS** (`html`/`body`/`main` widths match `375px`/`390px`; table scrolls inside its `333px`/`348px` container; screenshot `d66a5fdd-.../step_83_shot_1_analytics_loaded_375x812.png`).
- **Remaining Limitations:** None.

### 1.3 Settings Clipped `"Danger Zone"` Tab (`/settings`)
- **Original Defect:** At `375x812`, the `"Danger Zone"` tab button extended to `423px`, clipping the label as `"! Dange"`.
- **Files Changed:** `app/(dashboard)/settings/page.tsx`
- **Actual Fix:** Added `min-w-0` to the page container and `.sf-card`, changed `<nav>` to `flex-wrap sm:flex-nowrap overflow-x-auto`, and adjusted tab padding to `px-4 sm:px-6 py-3 sm:py-4`.
- **Test Procedure:** Tested `/settings` at `375x812` and `390x844`, verifying all 3 tabs (`Profile`, `Security`, `Danger Zone`) fit inside the viewport and `Danger Zone` opens cleanly.
- **Test Result:** **PASS** (`fitsInViewport: true`, `0` clipping; screenshot `d66a5fdd-.../step_85_shot_1_settings_375x812.png`).
- **Remaining Limitations:** None.

---

## Priority 2 — Malformed PDF Error Handling (`POST /api/documents/upload`)

- **Original Defect:** Uploading a corrupted PDF starting with `%PDF-1.4` (`malformed.pdf`) threw an unhandled `unpdf` error, returning HTTP `500 {"error":"Upload failed"}` instead of a `400`/`422` validation error.
- **Files Changed:** `lib/ai/document-processing.ts`, `app/api/documents/upload/route.ts`, `tests/unit/document-validation.test.ts`
- **Actual Fix:**
  - Exported `InvalidPdfError` in `lib/ai/document-processing.ts` and wrapped `extractTextFromPDF` in `try/catch` to throw `InvalidPdfError` on malformed/unreadable PDFs.
  - Handled `InvalidPdfError` in `app/api/documents/upload/route.ts` with HTTP `422` (`{"error":"Malformed or unreadable PDF file. Please upload a valid, uncorrupted PDF."}`).
  - Added orphaned-document cleanup (`deleteDocument`) if chunk persistence fails after `createDocument`, while preserving `400` for unsupported MIME types / invalid `%PDF-` signature and `500` for genuine server/DB failures.
- **Test Procedure:**
  - Unit tests (`tests/unit/document-validation.test.ts`): tested valid synthetic PDF, unsupported `.txt`, plain text renamed to `.pdf`, and malformed PDF.
  - Browser tests (`http://localhost:3005/documents`): uploaded `invalid_file.txt`, `fake_renamed.pdf`, `malformed.pdf`, and `biology_study_guide.pdf`.
- **Test Result:** **PASS** — `invalid_file.txt` -> HTTP `400` (`"Only PDF files are allowed"`), `fake_renamed.pdf` -> HTTP `400` (`"Invalid PDF file signature"`), `malformed.pdf` -> HTTP `422`, `biology_study_guide.pdf` -> HTTP `200` (`completed`, `2 pages`).
- **Remaining Limitations:** Client-side `accept=".pdf"` still allows manual selection of non-PDF files in the OS picker; server-side validation remains authoritative and rejects them with `400`.

---

## Priority 3 — Multi-Part RAG Retrieval Recall

- **Original Defect:** A two-part question spanning Page 1 (`RuBisCO` in Calvin Cycle) and Page 2 (`30 to 32 ATP` in cellular respiration) retrieved only Page 2 (`SIMILARITY_THRESHOLD = 0.7`) and missed Page 1.
- **Files Changed:** `lib/ai/rag-helpers.ts`, `lib/ai/rag.ts`, `lib/db/queries.ts`, `tests/unit/rag-retrieval.test.ts`
- **Actual Fix:**
  - Added deterministic, zero-LLM-cost query decomposition (`decomposeRetrievalQueries`) in `lib/ai/rag-helpers.ts` paired with a single batched `embedMany` call (1536-dim `gemini-embedding-001` preserved).
  - Added `searchChunksByKeywords` in `lib/db/queries.ts` as a scoped hybrid lexical + vector fallback (`minSimilarity: 0.52` + `ILIKE` on extracted distinctive query keywords via `extractQueryKeywords`) triggered only when a query/sub-query returns `0` vector hits above `0.7`.
  - Preserved `userId` and `documentId` ownership scoping in both `retrieveRelevantChunks` and `searchKnowledgeBase` tool, and merged results by max similarity (`mergeRetrievedChunks`).
- **Test Procedure:**
  - Unit tests (`tests/unit/rag-retrieval.test.ts`): verified query decomposition, keyword extraction, and chunk merging.
  - Browser tests (`http://localhost:3005/chat` with synthetic 2-page `biology_study_guide.pdf`):
    1. Page 1 only (`Calvin Cycle` enzyme)
    2. Page 2 only (total aerobic `ATP` yield)
    3. Multi-part spanning Page 1 & Page 2
    4. Absent topic (`quantum computing`)
- **Test Result:** **PASS** — Test 1 retrieved Page 1 (`0.6375`) and cited `RuBisCO` (`Page 1`); Test 2 retrieved Page 2 (`0.7423`) and cited `30 to 32 ATP` (`Page 2`); Test 3 retrieved **both** Page 2 (`0.7418`) and Page 1 (`0.6411`) and cited both `[Source 2: biology_study_guide (Page 1)]` and `[Source 1: biology_study_guide (Page 2)]`; Test 4 returned `0` sources and abstained cleanly. (Screenshot: `bc5a2f64-.../step_24_shot_1.png`).
- **Remaining Limitations:** Lexical fallback uses `ILIKE` substring matching on `>= 4`-char keywords; synonyms not present verbatim in text still rely on the `0.70` vector threshold.

---

## Priority 4 — Safe Markdown & LaTeX Answer Formatting

- **Original Defect:** Assistant messages in `/chat` and generated notes in `/summaries` rendered raw Markdown (`#`, `##`, `**`, `*`) and LaTeX (`$$...$$`, `$\text{CO}_2$`) literally as plain text.
- **Files Changed:** `components/ui/markdown-content.tsx`, `app/(dashboard)/chat/page.tsx`, `app/(dashboard)/summaries/page.tsx`
- **Actual Fix:** Built a zero-dependency, XSS-safe pure-React `MarkdownContent` component (no `dangerouslySetInnerHTML`) rendering headings, bold/italic, ordered/unordered lists, fenced/inline code blocks, blockquotes, `[Source N: ...]` citation pills, and inline/display LaTeX with Unicode math symbols and `<sub>`/`<sup>`.
- **Test Procedure:** Inspected rendered DOM in `/chat` and `/summaries` on `http://localhost:3005`.
- **Test Result:** **PASS** — `/chat` rendered `<strong>` and `<li>` elements cleanly; `/summaries` rendered 7 headings, 18 list items, 7 `<strong>` tags, and 0 raw `#`, `**`, or `$$`.
- **Remaining Limitations:** Complex LaTeX environments (e.g., multi-line matrices) are rendered as clean monospaced math text rather than full KaTeX SVG/HTML layout, avoiding extra bundle dependencies.

---

## Priority 5 — Small UI Fixes

### 5.1 `New Chat` URL Cleanup (`/chat`)
- **Original Defect:** Clicking `New Chat` reset the UI state but could leave `?conversationId=...` in the browser URL.
- **Files Changed:** `app/(dashboard)/chat/page.tsx`
- **Actual Fix:** Updated `New Chat` button (`inline-flex` across mobile & desktop) to clear `selectedConversationId` and `messages` and call `router.replace(selectedDocumentId ? '/chat?documentId=...' : '/chat', { scroll: false })`.
- **Test Procedure:** Opened a saved conversation (`/chat?conversationId=...`), clicked `New Chat`, and inspected the URL bar.
- **Test Result:** **PASS** — `?conversationId=` was removed immediately (`/chat?documentId=...`).

### 5.2 Past Quiz Attempt Scores & History (`/quizzes`)
- **Original Defect:** `/quizzes` cards did not display saved attempt scores or attempt history.
- **Files Changed:** `app/api/quizzes/route.ts`, `app/(dashboard)/quizzes/page.tsx`
- **Actual Fix:** Enriched `GET /api/quizzes` with `attemptCount`, `bestPercentage`, `latestPercentage`, and up to 5 recent `attempts` per quiz using existing `getQuizAttemptsByUserId`. Updated `/quizzes` cards to display the `Best: X% • N attempt(s)` badge and `Recent attempts:` score pills.
- **Test Procedure:** Completed a quiz attempt on `http://localhost:3005/quizzes`, returned to `/quizzes`, and reloaded the page.
- **Test Result:** **PASS** — Card persisted `Best: 20% • 1 attempt` and `Recent attempts: 1/5 (20%) • less than a minute ago` (screenshot `d66a5fdd-.../step_68_shot_1_quizzes_attempt_history.png`).
