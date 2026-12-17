# ScholarFlow — Final Free-Tier Deployment Checklist

**Status:** **READY FOR FREE DEPLOYMENT**

## Verified Locally
- [x] `middleware.ts` migrated to `proxy.ts` (`0` Next.js 16 deprecation warnings)
- [x] Zero-cost auth rate limiting implemented (`lib/rate-limit.ts`) & live-tested (`429` + `Retry-After`)
- [x] Neon Free (`PostgreSQL 18.7` + `pgvector 0.8.7`) migrated & idempotent (`pnpm db:migrate`)
- [x] `@ai-sdk/google` (`gemini-flash-lite-latest` + `gemini-embedding-001` 1536d) live-verified
- [x] `pnpm test:unit` (`8/8`), `pnpm exec tsc --noEmit` (`0` errors), `pnpm build` (`0` warnings), `pnpm audit --prod` (`0` vulnerabilities)
- [x] `.env.local` gitignored; `0` secrets in tracked files

## Deployment Steps (Run Only After Your Approval)
1. Push to GitHub:
   ```bash
   git add -A
   git commit -m "feat: migrate to proxy.ts, add free-tier rate limiting, and finalize readiness"
   git push origin main
   ```
2. Import `https://github.com/Divyanshgupta2580/Campus-AI` into **Vercel Hobby** (no credit card).
3. Add Environment Variables in Vercel (Production & Preview):
   - `POSTGRES_URL` (Neon pooled URL)
   - `POSTGRES_URL_NON_POOLING` *(optional, Neon direct URL for migrations)*
   - `AUTH_SECRET` (`openssl rand -base64 32`)
   - `GOOGLE_GENERATIVE_AI_API_KEY` (free-tier Gemini key)
4. Deploy and run a quick live smoke test on the Vercel URL.
