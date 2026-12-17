# ScholarFlow

> **Learn • Ask • Achieve**

ScholarFlow is an AI-powered academic knowledge assistant that helps students upload educational documents, ask citation-backed questions about their content, generate structured study summaries, and practice with adaptive quizzes.

## Features

- **Authentication**: User registration, login, logout, and protected routes
- **Document Management**: Upload PDFs, organize by subject, track processing status
- **AI Chat (RAG)**: Ask questions about your documents with grounded answers and citations
- **Summary Generator**: Create complete, chapter-wise, concept, definition, and revision summaries
- **Quiz Generator**: Generate multiple-choice quizzes with difficulty levels and scoring
- **Dashboard**: Overview of documents, conversations, and study materials
- **ScholarFlow UI**: Dark-first, accessible workspace design (`#050A24` / `#0B1233` / `#101A3D` with `#247BFF` → `#744BFF` accents)

## Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes
- **Database**: PostgreSQL with pgvector
- **ORM**: Drizzle ORM
- **AI**: Vercel AI SDK (`@ai-sdk/google`) with free-tier Google Gemini (`gemini-flash-lite-latest`) & `gemini-embedding-001` (1536 dims)
- **Document Processing**: unpdf for PDF text extraction
- **Authentication**: JWT with jose, bcrypt-ts for password hashing

## Getting Started

### Prerequisites

- Node.js 20+ (tested on Node 26)
- `pnpm` 11+
- A [Neon](https://neon.tech/) PostgreSQL 18+ database (with `pgvector` extension) or local PostgreSQL 18+
- A free-tier [Google Gemini API key](https://aistudio.google.com/apikey) (`GOOGLE_GENERATIVE_AI_API_KEY`, no credit card required)

### Installation & Local Setup

1. Clone the repository and install dependencies:
```bash
git clone https://github.com/Divyanshgupta2580/Campus-AI.git
cd Campus-AI
pnpm install
```

2. Configure environment variables:
```bash
cp .env.example .env.local
```
Set these required values in `.env.local` (never commit `.env.local`):
```env
AUTH_SECRET=your-32-byte-base64-secret
GOOGLE_GENERATIVE_AI_API_KEY=your-free-gemini-api-key
POSTGRES_URL=postgresql://user:password@ep-xxx-pooler.region.aws.neon.tech/neondb?sslmode=require
# Optional direct connection for Drizzle migrations:
# POSTGRES_URL_NON_POOLING=postgresql://user:password@ep-xxx.region.aws.neon.tech/neondb?sslmode=require
```

3. Enable `pgvector` on your Neon database and run migrations:
```sql
CREATE EXTENSION IF NOT EXISTS vector;
```
```bash
pnpm db:migrate
```

4. Start local development:
```bash
pnpm dev
```

Visit `http://localhost:3000`.

### Testing

```bash
pnpm test:unit           # Spaced repetition, analytics & sanitizer unit tests
pnpm exec tsc --noEmit   # TypeScript type-checking
pnpm build               # Production build verification
```

### Vercel Deployment

1. Import the GitHub repository into Vercel (`framework: nextjs` via `vercel.json`).
2. Add `AUTH_SECRET`, `GOOGLE_GENERATIVE_AI_API_KEY`, `POSTGRES_URL` (and optionally `POSTGRES_URL_NON_POOLING`) in Vercel **Environment Variables** (Production & Preview).
3. Run `pnpm db:migrate` against the target database before or during deployment.
4. See [SCHOLARFLOW_PRODUCTION_DEPLOYMENT_GUIDE.md](SCHOLARFLOW_PRODUCTION_DEPLOYMENT_GUIDE.md) for the full checklist and troubleshooting.

## Project Structure

```
Campus-AI/
├── app/
│   ├── (auth)/           # Authentication pages (login, register)
│   ├── (dashboard)/      # Protected dashboard pages
│   │   ├── dashboard/    # Main dashboard
│   │   ├── documents/    # Document management
│   │   ├── chat/         # AI chat interface
│   │   ├── summaries/    # Summary generation
│   │   ├── quizzes/      # Quiz generator
│   │   └── settings/     # User settings
│   ├── api/              # API routes
│   │   ├── auth/         # Authentication endpoints
│   │   ├── documents/    # Document CRUD
│   │   ├── conversations/# Conversation management
│   │   ├── chat/         # RAG chat endpoint
│   │   ├── summaries/    # Summary generation
│   │   └── quizzes/      # Quiz generation
│   ├── globals.css       # Global styles
│   └── layout.tsx        # Root layout
├── components/
│   ├── brand/            # ScholarFlow SVG logo variants
│   ├── dashboard/        # Dashboard components
│   ├── providers.tsx     # Context providers
│   └── ui/               # UI components
├── lib/
│   ├── ai/               # AI integration
│   │   ├── document-processing.ts
│   │   ├── providers.ts
│   │   ├── quiz-generation.ts
│   │   ├── rag.ts
│   │   └── summarization.ts
│   ├── auth.ts           # Authentication utilities
│   ├── constants.ts      # App constants
│   └── db/               # Database layer
│       ├── migrate.ts
│       ├── queries.ts
│       ├── schema.ts
│       └── utils.ts
├── middleware.ts         # Next.js middleware for auth
├── drizzle.config.ts     # Drizzle configuration
├── next.config.ts        # Next.js configuration
├── package.json
├── tsconfig.json
└── .env.example
```

## AI Architecture

### RAG Pipeline

1. **Document Upload**: User uploads PDF → text extraction with unpdf
2. **Chunking**: Text split into overlapping chunks (1000 chars, 200 overlap)
3. **Embeddings**: Chunks embedded using `text-embedding-3-small` (1536 dims)
4. **Storage**: Chunks + embeddings stored in PostgreSQL with pgvector
5. **Query**: User question → embedding → cosine similarity search
6. **Retrieval**: Top-k relevant chunks retrieved with metadata
7. **Generation**: LLM generates grounded answer with citations

### Summary Generation

Supports 5 types:
- **Complete**: Comprehensive document overview
- **Chapter**: Detailed section/chapter summaries
- **Concepts**: Key concepts with definitions
- **Definitions**: Important terms and definitions
- **Revision**: Concise exam-ready notes

### Quiz Generation

- Multiple-choice questions (4 options)
- 3 difficulty levels: Easy, Medium, Hard
- Configurable question count (1-20)
- Automatic scoring with explanations

## Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Import project in Vercel
3. Add environment variables
4. Deploy

### Docker

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
CMD ["npm", "start"]
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `AUTH_SECRET` | Yes | JWT signing secret (32+ chars) |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Yes | Free-tier Google Gemini API key |
| `POSTGRES_URL` | Yes | Neon PostgreSQL pooled connection string |
| `POSTGRES_URL_NON_POOLING` | No | Optional direct Neon URL for Drizzle migrations |

## License

MIT License - see LICENSE file for details.

## Acknowledgments

- Built with [Next.js](https://nextjs.org/) and [Vercel AI SDK](https://sdk.vercel.ai/docs)
- UI components inspired by [shadcn/ui](https://ui.shadcn.com/)