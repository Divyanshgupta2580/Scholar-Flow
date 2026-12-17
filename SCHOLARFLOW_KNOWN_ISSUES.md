# ScholarFlow — Known Issues

**Date:** 2026-12-18  
**Base Commit:** `0150a8da9792aadd4d6ddbf2c7112195a111c990` (with post-audit fixes applied locally)

---

## Resolved Issues (Fixed & Verified Locally on `http://localhost:3005`)

1. **Mobile (`375x812`) Landing Page Hero Clipping & Header Wrapping** — Fixed in `app/page.tsx` (`min-w-0`, `grid-cols-1`, `whitespace-nowrap`). Verified at `375x812`, `390x844`, `768x1024`, `1440x900`.
2. **Mobile (`375x812`) `/analytics` Subject Performance Table Overflow** — Fixed in `app/(dashboard)/analytics/page.tsx` (`grid-cols-1`, `min-w-0`). Verified at `375x812` & `390x844`.
3. **Mobile (`375x812`) `/settings` Clipped `"Danger Zone"` Tab** — Fixed in `app/(dashboard)/settings/page.tsx` (`min-w-0`, `flex-wrap sm:flex-nowrap`). Verified at `375x812` & `390x844`.
4. **Malformed PDF Upload Returned HTTP `500`** — Fixed in `lib/ai/document-processing.ts` (`InvalidPdfError`) and `app/api/documents/upload/route.ts` (HTTP `422` + orphaned record cleanup). Verified with unit tests and browser uploads.
5. **Multi-Part RAG Query Missed Page 1 (`RuBisCO`)** — Fixed in `lib/ai/rag-helpers.ts`, `lib/ai/rag.ts`, and `lib/db/queries.ts` (query decomposition + `searchChunksByKeywords` hybrid fallback). Verified across Page 1, Page 2, multi-part Page 1+2, and absent-topic queries.
6. **Raw Markdown & LaTeX Rendered as Plain Text** — Fixed via pure-React `components/ui/markdown-content.tsx` in `/chat` and `/summaries`.
7. **`"New Chat"` Left `?conversationId=...` in URL** — Fixed in `app/(dashboard)/chat/page.tsx`.
8. **`/quizzes` Did Not Display Past Attempt Scores / History** — Fixed in `app/api/quizzes/route.ts` and `app/(dashboard)/quizzes/page.tsx`.

---

## Remaining Minor / Low-Priority Items

### 1. Complex LaTeX Expressions Render as Simplified Monospace Math
- **Severity:** Low (UI Polish)
- **Where:** `components/ui/markdown-content.tsx`
- **Details:** Common inline/display LaTeX symbols (`\text{CO}_2`, `\rightarrow`, `\approx`, subscripts/superscripts) render cleanly via pure React without `dangerouslySetInnerHTML`, while complex multi-line LaTeX environments (e.g., matrices) fall back to monospaced text.

### 2. No PDF Preview or Extracted Text Inspector in `/documents`
- **Severity:** Low (Optional Feature)
- **Where:** `/documents`
- **Details:** Document cards show title, page count, file size, and `completed` status, but do not include an embedded PDF previewer or raw chunk viewer.

### 3. Production Deployment Pending Push
- **Severity:** Operational
- **Details:** All fixes above are verified locally against `next build` + `next start` (`http://localhost:3005`) and await authorization to commit, push, and deploy to `https://scholar-flow-blush.vercel.app/`.
