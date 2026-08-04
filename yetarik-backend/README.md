# YeTarik AI — Ethiopian History RAG Backend

YeTarik (የታሪክ — "of history" in Amharic) is an AI-powered question-answering backend built with NestJS. It lets users have multi-turn conversations with an intelligent historian assistant grounded in a curated Ethiopian history knowledge base, using Retrieval-Augmented Generation (RAG) with real-time streaming.

---

## Knowledge Source

The AI's knowledge base is drawn entirely from a single structured book on Ethiopian and Horn of Africa history, divided into the following chapters:

| Chapter | Topic |
|---|---|
| Pre-Aksumite & Sheba Legend | Origins, the legend of the Queen of Sheba, early pre-Aksumite civilizations |
| The Aksumite Empire & Early Kings | Rise of Aksum, early rulers, trade and Christianity |
| Ancient Nubia & Meroitic Kingdom | The kingdom of Kush, Meroitic culture and its relationship with Ethiopia |
| The Zagwe Dynasty | Post-Aksumite rule, Lalibela and the rock-hewn churches |
| Early Solomonic Restoration | The restoration of the Solomonic line, Yekuno Amlak |
| The Reign of Emperor Zar'a Ya'eqob | Religious reforms, consolidation of power, literary flourishing |
| Late Medieval Monarchs | Later Solomonic kings, conflicts, and political shifts |
| Geography, Culture & Religion of Abyssinia | Land, people, Orthodox Christianity, and cultural identity |

All chapters were parsed, chunked, embedded using the `Xenova/bge-small-en-v1.5` (384-dimension) model, and stored in Supabase pgvector for semantic retrieval.

---

## Tech Stack

- **Framework:** NestJS (TypeScript)
- **Database:** Supabase (PostgreSQL + pgvector)
- **Auth:** Supabase Auth with JWT (ECC/JWKS verification via `jwks-rsa`)
- **Embeddings:** `@xenova/transformers` — BGE small EN v1.5 (local, 384-dim)
- **LLM:** Groq API — `llama-3.3-70b-versatile`
- **Streaming:** Server-Sent Events (SSE) via NestJS `@Sse()`
- **PDF Parsing:** `pdf-parse`

---

## Features

- JWT-protected REST API
- User signup and login via Supabase Auth
- Multi-turn chat sessions with conversation memory
- RAG pipeline: semantic search → context injection → LLM response
- Real-time token streaming via SSE
- Auto-generated chat titles using LLM
- Full message history persistence per chat

---

## Getting Started

### Prerequisites

- Node.js 18+
- A Supabase project with pgvector enabled
- A Groq API key

### Installation

```bash
npm install
```

### Environment Variables

Create a `.env` file in the root:

```env
PORT=3000
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
GROQ_API_KEY=your-groq-api-key
```

### Database Setup

Run the following in your Supabase SQL Editor to set up the schema:

```sql
-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS vector;

-- Profiles (auto-created on signup via trigger)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  email TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Chats
CREATE TABLE IF NOT EXISTS public.chats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'New Conversation',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Messages
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id UUID NOT NULL REFERENCES public.chats(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  sources JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Trigger: auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', 'Student'), NEW.email);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

See `ENDPOINTS.md` for the full chunks/documents/sections schema used by the ingestion pipeline.

### Run

```bash
# development
npm run start:dev

# production
npm run start:prod
```

---

## Ingesting the Knowledge Base

On first run, embed and store all PDF chapters into Supabase:

```
POST http://localhost:3000/ingestion/process-all
```

This parses each PDF, generates 384-dim embeddings locally, and stores chunks in pgvector. No auth required for ingestion endpoints.

---

## API Overview

See [`ENDPOINTS.md`](./ENDPOINTS.md) for full request/response details.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | /auth/signup | No | Register a new user |
| POST | /auth/login | No | Login, returns JWT |
| GET | /auth/me | Yes | Get current user |
| POST | /chats | Yes | Create a chat |
| GET | /chats | Yes | List all chats |
| GET | /chats/:id | Yes | Get a single chat |
| PATCH | /chats/:id | Yes | Update chat title |
| DELETE | /chats/:id | Yes | Delete a chat |
| GET | /chats/:chatId/messages | Yes | Get chat messages |
| POST | /rag/chats/:chatId/ask | Yes | Ask a question (full response) |
| GET | /rag/chats/:chatId/stream | Yes | Ask a question (SSE streaming) |
| GET | /ingestion/files | No | List available PDFs |
| POST | /ingestion/process/:filename | No | Embed and store one PDF |
| POST | /ingestion/process-all | No | Embed and store all PDFs |

---

## Project Structure

```
src/
├── auth/          # Signup, login, JWT strategy
├── chats/         # Chat CRUD + auto-title generation
├── messages/      # Message persistence and retrieval
├── rag/           # RAG pipeline, LLM completion, SSE streaming
├── ingestion/     # PDF parsing, chunking, embedding, storage
└── supabase/      # Supabase client service
assets/
└── pdfs/          # Source book chapters (8 PDFs)
```

---

