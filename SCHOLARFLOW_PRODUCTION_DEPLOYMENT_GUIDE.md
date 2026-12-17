# ScholarFlow — Production Deployment Guide

## 1. Environment Variables Matrix

Never commit `.env.local` or paste real credentials into source control.

| Variable | Local (`.env.local`) | Vercel Production | Vercel Preview | Vercel Development | Purpose |
| --- | --- | --- | --- | --- | --- |
| `POSTGRES_URL` | Required (Neon pooled URL with `sslmode=require`) | Required (Neon pooled URL) | Required (Neon preview branch pooled URL) | Required | Runtime Drizzle + `postgres.js` connection (`prepare: false`) |
| `POSTGRES_URL_NON_POOLING` | Optional (Neon direct URL) | Recommended (Neon direct URL) | Optional | Optional | Direct connection used by `drizzle-kit` / `pnpm db:migrate` |
| `AUTH_SECRET` | Required (`openssl rand -base64 32`) | Required (unique 32+ byte secret) | Required (unique secret) | Required | `HS256` JWT session signing & verification |
| `AI_GATEWAY_API_KEY` | Required for AI features | Required | Required | Required | Vercel AI Gateway (`kimi-k2.5` & `text-embedding-3-small`) |

---

## 2. Pre-Deployment Checklist

1. **Neon Database & `pgvector`:**
   - Confirm `CREATE EXTENSION IF NOT EXISTS vector;` is enabled on the target Neon database/branch.
   - Run `pnpm db:migrate` to apply `lib/db/migrations/` (creates all 12 tables, foreign keys, and the HNSW `vector_cosine_ops` index).
2. **Code & Build Verification:**
   - Run `pnpm test:unit` (all unit tests pass).
   - Run `pnpm exec tsc --noEmit` (0 TypeScript errors).
   - Run `pnpm build` (clean Next.js 16 production build).
   - Run `pnpm audit --prod` (verify no critical production vulnerabilities).
3. **Security Verification:**
   - Confirm `.env.local` is untracked (`git status` does not list `.env.local`).
   - Confirm `AUTH_SECRET` is strong and unique per environment (production throws if `AUTH_SECRET` is missing).
4. **Vercel Project Setup:**
   - Import repository into Vercel (`vercel.json` specifies `framework: "nextjs"`).
   - Configure all required environment variables in Vercel Project Settings.
   - Deploy and run a live smoke test: Register → Upload PDF → RAG Chat → Summary → Quiz → Flashcards → Study Analytics.

---

## 3. Troubleshooting

- **`POSTGRES_URL environment variable is not set`:** Ensure `.env.local` (locally) or Vercel Environment Variables (hosted) define `POSTGRES_URL`.
- **`extension "vector" is not available` or vector type errors:** Run `CREATE EXTENSION IF NOT EXISTS vector;` on the target Neon database before `pnpm db:migrate`.
- **AI Chat / Embeddings / Flashcards / Summaries fail with 401/500:** Verify `AI_GATEWAY_API_KEY` is set and has active quota in Vercel AI Gateway.
- **500 on `/login` or `/register` in production:** Verify `AUTH_SECRET` is set (production intentionally refuses to sign JWTs without `AUTH_SECRET`).
