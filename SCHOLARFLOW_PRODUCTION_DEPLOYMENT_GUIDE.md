# ScholarFlow — Zero-Cost Production Deployment Guide

## 1. Free-Tier Architecture Overview

- **Hosting:** Vercel Hobby (free personal-project tier, no credit card required)
- **Database & Vector Store:** Neon PostgreSQL Free tier (`pgvector` `0.8.7`, `vector(1536)` + HNSW index)
- **AI & Embeddings:** Direct Google Gemini API free tier via `@ai-sdk/google` (`gemini-flash-lite-latest` + `gemini-embedding-001` configured at `outputDimensionality: 1536`, no credit card required)

---

## 2. Environment Variables Matrix

Never commit `.env.local` or paste real credentials into source control.

| Variable | Local (`.env.local`) | Vercel Production | Vercel Preview | Vercel Development | Purpose |
| --- | --- | --- | --- | --- | --- |
| `POSTGRES_URL` | Required (Neon pooled URL with `sslmode=require`) | Required (Neon pooled URL) | Required (Neon preview branch pooled URL) | Required | Runtime Drizzle + `postgres.js` connection (`prepare: false`) |
| `POSTGRES_URL_NON_POOLING` | Optional (Neon direct URL) | Recommended (Neon direct URL) | Optional | Optional | Direct connection used by `drizzle-kit` / `pnpm db:migrate` |
| `AUTH_SECRET` | Required (`openssl rand -base64 32`) | Required (unique 32+ byte secret) | Required (unique secret) | Required | `HS256` JWT session signing & verification |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Required (free Gemini key) | Required | Required | Required | Direct Google Gemini free-tier chat, summaries, quizzes, flashcards & 1536d embeddings |

---

## 3. Free-Tier Quotas & Cost Protection

- **No credit card / no billing enabled** on Google AI Studio, Neon Free, or Vercel Hobby.
- **Google Gemini Free Tier:** Subject to per-minute (RPM) and per-day (RPD/TPM) free-tier rate limits. When exceeded, ScholarFlow catches `429` / `RESOURCE_EXHAUSTED` and returns a clean HTTP `429` message (`"Free AI rate limit reached. Please wait a moment and try again."`) rather than crashing or triggering paid overages.
- **Neon Free Tier:** `0.5 GB` storage, `100` CU-hours/month compute (auto-scales to zero when idle).
- **Vercel Hobby:** Free personal Next.js hosting (`vercel.json` specifies `framework: "nextjs"`).

---

## 4. Pre-Deployment Checklist

1. Confirm `CREATE EXTENSION IF NOT EXISTS vector;` is enabled on Neon and run `pnpm db:migrate`.
2. Run `pnpm test:unit`, `pnpm exec tsc --noEmit`, `pnpm build`, and `pnpm audit --prod`.
3. Confirm `.env.local` is untracked (`git check-ignore -v .env.local`).
4. Import the GitHub repository into Vercel Hobby, add the 3 required environment variables (`POSTGRES_URL`, `AUTH_SECRET`, `GOOGLE_GENERATIVE_AI_API_KEY`), and deploy.
