# Contributing to ScholarFlow

Thank you for your interest in contributing to **ScholarFlow**! Contributions of bug reports, documentation improvements, tests, and focused features are welcome.

## Getting Started

1. Fork the repository and clone your fork:
   ```bash
   git clone https://github.com/<your-username>/Scholar-Flow.git
   cd Scholar-Flow
   ```
2. Install dependencies with `pnpm`:
   ```bash
   pnpm install
   ```
3. Copy `.env.example` to `.env.local` and configure the required environment variables (PostgreSQL/`pgvector`, auth secret, and Google Gemini API key).
4. Start the local development server:
   ```bash
   pnpm dev
   ```

## Before Opening a Pull Request

Please run the following checks and make sure they pass:

```bash
pnpm typecheck
pnpm test:unit
pnpm build
```

## Contribution Guidelines

- **Keep changes focused**: One bug fix or feature per pull request.
- **Follow existing conventions**: Match the Next.js App Router (`proxy.ts`), TypeScript, Tailwind CSS 4, Drizzle ORM, and Zod patterns already used in this repository.
- **Protect user data & secrets**: Never commit `.env` files, API keys, database URLs, or personal test data.
- **Respect auth boundaries**: Any new API route reading or mutating user data must verify session ownership.
- **Write clear commit messages**: Use concise conventional-style prefixes such as `feat:`, `fix:`, `docs:`, `test:`, or `chore:`.

## Reporting Bugs & Suggesting Features

Open an issue on GitHub with:
- A clear title and concise description
- Steps to reproduce (for bugs)
- Expected vs. actual behavior
- Relevant environment details (Node version, browser, deployment context)

By participating in this project, you agree to abide by our [Code of Conduct](CODE_OF_CONDUCT.md).
