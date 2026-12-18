<div align="center">
  <img src="public/scholarflow-logo.svg" alt="ScholarFlow — Learn • Ask • Achieve" width="320" />

  <h1>ScholarFlow</h1>
  <p><strong>Learn • Ask • Achieve</strong></p>
  <p>An AI-powered academic knowledge workspace for citation-backed RAG chat, structured study notes, adaptive quizzes, SM-2 spaced-repetition flashcards, and real-time study analytics.</p>

  <p>
    <a href="https://scholar-flow-blush.vercel.app/"><strong>Live Deployment</strong></a> ·
    <a href="https://github.com/Divyanshgupta2580/Campus-AI"><strong>GitHub Repository</strong></a>
  </p>
</div>

---

## Live Deployment

- **Production URL**: [https://scholar-flow-blush.vercel.app/](https://scholar-flow-blush.vercel.app/)
- **Hosting**: Vercel Hobby (Next.js 16 App Router)
- **Database**: Neon Serverless PostgreSQL (`pgvector` enabled)

---

## Product Overview

**ScholarFlow** is a dark-first, AI-powered academic knowledge assistant designed for university and high-school students. Instead of relying on generic chatbot answers that hallucinate facts, students upload their own lecture slides, textbooks, and research PDFs into a private workspace. ScholarFlow extracts and indexes every page using vector embeddings, enabling:

- **Source-grounded Q&A** with page-level citations (`[Doc: <title>, p.<page>]`).
- **One-click structured study notes** (complete overviews, chapter breakdowns, key concepts, definitions, and revision sheets).
- **Difficulty-calibrated MCQ quizzes** with instant grading and answer explanations.
- **AI-generated & manual flashcards** powered by a deterministic **SM-2 spaced-repetition engine**.
- **Study Analytics** tracking real study sessions, quiz accuracy, weak topics, and weekly activity heatmaps.

---

## Problem Statement

Students today face four compounding challenges when studying from digital course materials:

1. **Fragmented Academic Materials**: Lecture PDFs, research papers, and textbooks live across disconnected folders, making cross-document synthesis slow and tedious.
2. **AI Hallucinations & Missing Citations**: General-purpose AI chatbots often fabricate facts or give unverified answers that are not grounded in the student's actual syllabus or professor's readings.
3. **Passive Re-Reading Without Retention Tracking**: Reading notes or summaries alone does not build long-term recall, and most PDF tools lack active recall (quizzes) and spaced repetition.
4. **High Cost Barriers**: Many AI study platforms lock core features behind monthly paywalls or expensive API subscriptions that students cannot afford.

ScholarFlow solves these problems in a unified, private, zero-cost-tier architecture that anchors every AI response in the student's uploaded documents and measures actual learning progress.

---

## Startup Inspiration & Funding Reference

### Inspiration
ScholarFlow draws product inspiration from leading AI-native knowledge and edtech platforms:
- **Perplexity AI** — citation-first answer synthesis where claims trace directly to retrieved sources.
- **NotebookLM (Google)** — source-grounded document workspaces tailored for deep reading and study guides.
- **Anki & Quizlet** — active recall and spaced-repetition scheduling for long-term memory retention.
- **Notion AI** — clean, modular dark-mode workspace design uniting notes, knowledge retrieval, and analytics.

### Funding & Sustainable Free-Tier Architecture
ScholarFlow is engineered as a **zero-burn, student-accessible startup architecture** requiring **\$0/month** in mandatory infrastructure costs (no credit card or paid API credits required to run or deploy):
- **Compute**: Vercel Hobby tier (free personal/student deployment).
- **Database & Vector Search**: Neon Free tier PostgreSQL with `pgvector` HNSW indexing.
- **AI Inference & Embeddings**: Google AI Studio free-tier Gemini API (`gemini-flash-lite-latest` and `gemini-embedding-001`).

For reference on the broader edtech and AI-knowledge market, comparable study/knowledge startups typically bootstrap on cloud free-tier credits (e.g., Google for Startups / Vercel Hobby / Neon Free) before scaling into institutional B2B university licensing or freemium team tiers.

---

## Open-Source Repository Reference & License

- **Project Repository**: [https://github.com/Divyanshgupta2580/Campus-AI](https://github.com/Divyanshgupta2580/Campus-AI)
- **Open-Source Reference**: Architectural patterns for streaming chat and Vercel AI SDK integration were informed by the open-source [`vercel/chatbot`](https://github.com/vercel/chatbot) template and official [Vercel AI SDK](https://sdk.vercel.ai/docs) documentation.
- **License**: Released under the **MIT License**. You are free to use, modify, and distribute this software for educational and personal projects with attribution.

---

## Features & Visual Preview

### Visual Showcase

<p align="center">
  <img src="public/images/scholarflow-auth-visual.jpg" alt="ScholarFlow 3D Academic Showcase" width="640" />
</p>

### Core Capabilities

- **3D Interactive Landing & Dark-First UI**:
  - Custom **Three.js** (`KnowledgeConstellation`) interactive WebGL 3D knowledge graph on the landing page and ambient workspace orb on the dashboard.
  - **React Bits-style animations** (`BlurText`, `ShinyText`, `SpotlightCard`, `TiltedCard`, `AnimatedContent`) with `prefers-reduced-motion` support.
  - Split-screen `/login` and `/register` showcase and a collapsible, grouped sidebar (`Workspace`, `Study Studio`, `Insights & Account`).
- **Authentication & Security**:
  - JWT session cookies via `jose`, `bcrypt-ts` password hashing, in-memory auth rate limiting, strict user ownership isolation across all APIs, and full account deletion.
- **Academic PDF Library (`/documents`)**:
  - Upload PDFs (up to 10 MB), extract page-numbered text with `unpdf`, chunk and embed automatically, filter by subject, and delete documents safely.
- **Grounded RAG Chat (`/chat`)**:
  - Scoped to a single document or the full library, streaming answers with page-level citations, persistent conversation history, and collapsible conversations sidebar.
- **Structured Study Notes (`/summaries`)**:
  - 5 summary modes: `Complete`, `Chapter`, `Concepts`, `Definitions`, and `Revision`.
- **Adaptive MCQ Quizzes (`/quizzes`)**:
  - Generate 1–20 multiple-choice questions (`Easy`, `Medium`, `Hard`) with instant grading, score persistence, and explanations.
- **AI Flashcards & SM-2 Spaced Repetition (`/flashcards`)**:
  - Generate cards from any document or create/edit manually; study in distraction-free flip mode with `Again`, `Hard`, `Good`, and `Easy` ratings and duplicate-submission protection.
- **Study Analytics (`/analytics`)**:
  - Real calculated metrics (Study Sessions, Topics Completed, Quiz Accuracy, Flashcards Due), weekly activity heatmap, subject performance table, weak-topic detection, and deterministic next-step recommendations across `7d`, `30d`, and `90d` windows.

---

## Technology Stack

| Layer | Technology |
|-------|------------|
| **Framework** | Next.js 16.5 (App Router, Turbopack, `proxy.ts`), React 19, TypeScript |
| **Styling & 3D/Motion** | Tailwind CSS 4, Three.js (`three`), React Bits-style components, Lucide Icons, Sonner |
| **Database & Vector** | Neon Serverless PostgreSQL, Drizzle ORM (`drizzle-orm`), `pgvector` (HNSW cosine index) |
| **AI & Embeddings** | Vercel AI SDK 7 (`ai`, `@ai-sdk/google`), Google Gemini (`gemini-flash-lite-latest`, `gemini-embedding-001`) |
| **PDF & Validation** | `unpdf` (text extraction), `zod` (schema & AI structured output validation) |
| **Auth & Security** | `jose` (HS256 JWT cookies), `bcrypt-ts`, custom in-memory rate limiter |

---

## AI Implementation Details

### 1. RAG Pipeline (`lib/ai/document-processing.ts`, `lib/ai/rag.ts`)
1. **Extraction**: Uploaded PDFs (`application/pdf`, max 10 MB) are parsed page-by-page with `unpdf` to preserve exact page numbers.
2. **Chunking**: Text is split into overlapping chunks (`CHUNK_SIZE = 1000` characters, `CHUNK_OVERLAP = 200` characters).
3. **Embeddings**: Chunks are embedded using Google Gemini `gemini-embedding-001` configured with `outputDimensionality: 1536` to match PostgreSQL `vector(1536)`.
4. **Vector Storage & Retrieval**: Embeddings are stored in `document_chunks` with a `pgvector` HNSW index. Incoming queries are embedded and matched via cosine similarity (`SIMILARITY_THRESHOLD = 0.7`, top `MAX_CHUNKS_PER_QUERY = 10`), scoped strictly to `userId` (and optional `documentId`).
5. **Grounded Generation**: `gemini-flash-lite-latest` streams responses constrained by retrieved context and cites exact document titles and page numbers without fabricating unsupported claims.

### 2. Summaries, Quizzes & Flashcards
- **Summaries (`lib/ai/summarization.ts`)**: Generates 5 structured note formats from stored document chunks.
- **Quizzes (`lib/ai/quiz-generation.ts`)**: Uses `generateObject` + Zod schemas to produce validated 4-option MCQs with explanations.
- **Flashcards & SM-2 (`lib/ai/flashcard-generation.ts`, `lib/spaced-repetition.ts`)**: Generates and sanitizes document-grounded Q&A cards (removing fabricated page numbers and deduplicating questions), then schedules reviews with deterministic SM-2 intervals (`Again` → 10m retry, `Hard` → modest growth, `Good` → `1d → 6d → interval × ease`, `Easy` → accelerated growth, capped at 365 days).

---

## Installation Instructions

### Prerequisites
- **Node.js** 20+ (tested on Node 26)
- **pnpm** 11+
- A [Neon](https://neon.tech/) PostgreSQL database with `pgvector` enabled
- A free-tier [Google Gemini API key](https://aistudio.google.com/apikey) (`GOOGLE_GENERATIVE_AI_API_KEY`)

### Local Setup

1. **Clone the repository and install dependencies**:
   ```bash
   git clone https://github.com/Divyanshgupta2580/Campus-AI.git
   cd Campus-AI
   pnpm install
   ```

2. **Configure environment variables**:
   ```bash
   cp .env.example .env.local
   ```
   Populate `.env.local` (never commit `.env.local`):
   ```env
   AUTH_SECRET=your-32-byte-base64-secret
   GOOGLE_GENERATIVE_AI_API_KEY=your-free-gemini-api-key
   POSTGRES_URL=postgresql://user:password@ep-xxx-pooler.region.aws.neon.tech/neondb?sslmode=require
   # Optional direct connection for Drizzle migrations:
   # POSTGRES_URL_NON_POOLING=postgresql://user:password@ep-xxx.region.aws.neon.tech/neondb?sslmode=require
   ```

3. **Enable `pgvector` and run database migrations**:
   ```sql
   CREATE EXTENSION IF NOT EXISTS vector;
   ```
   ```bash
   pnpm db:migrate
   ```

4. **Start the development server**:
   ```bash
   pnpm dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

### Verification & Tests
```bash
pnpm test:unit           # Spaced repetition, analytics, rate-limiter & sanitizer unit tests
pnpm exec tsc --noEmit   # TypeScript type check
pnpm build               # Production build verification
```

---

## Project Structure

```text
Campus-AI/
├── app/
│   ├── (auth)/              # Split-screen login & registration pages
│   ├── (dashboard)/         # Protected workspace (/dashboard, /documents, /chat,
│   │                        # /summaries, /quizzes, /flashcards, /analytics, /settings)
│   ├── api/                 # REST & streaming API routes (auth, documents, chat, summaries,
│   │                        # quizzes, flashcards, analytics, user)
│   ├── globals.css          # Dark-first theme tokens & motion curves
│   └── page.tsx             # Landing page with Three.js 3D constellation & React Bits
├── components/
│   ├── brand/               # ScholarFlow SVG logo variants
│   ├── dashboard/           # Grouped collapsible sidebar & shell
│   ├── react-bits/          # BlurText, ShinyText, SpotlightCard, TiltedCard, AnimatedContent
│   ├── three/               # Three.js KnowledgeConstellation 3D WebGL scene
│   └── ui/                  # Shared UI components & footer
├── lib/
│   ├── ai/                  # Gemini providers, RAG, summarization, quiz & flashcard generation
│   ├── db/                  # Drizzle schema, Neon client, migrations & scoped queries
│   ├── analytics.ts         # Deterministic study analytics engine
│   ├── auth.ts              # JWT session & password utilities
│   ├── constants.ts         # Model, chunking & upload constants
│   ├── rate-limit.ts        # Auth endpoint rate limiter
│   └── spaced-repetition.ts # SM-2 spaced repetition algorithm
├── public/                  # SVG logos & 3D auth showcase image
├── tests/unit/              # Unit test suite
├── proxy.ts                 # Next.js 16 route protection proxy
└── vercel.json              # Vercel deployment configuration
```

---

## Future Scope

- **OCR for Scanned PDFs & Handwritten Notes**: Support image-based lecture handouts and whiteboard captures via multimodal Gemini vision extraction.
- **Collaborative Study Rooms**: Shared course decks, peer quiz challenges, and group annotation spaces with role-based permissions.
- **Lecture Audio & Video Summarization**: Upload or link lecture recordings to generate timestamped transcripts, RAG-searchable notes, and flashcards.
- **Offline-First PWA Flashcard Mode**: Local IndexedDB caching so students can review due flashcards offline and sync SM-2 progress when reconnected.
- **LMS & Calendar Integrations**: Import syllabi and exam dates from Google Classroom / Canvas to auto-prioritize spaced-repetition schedules before exams.
