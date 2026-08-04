# YeTarik AI — የታሪክ

YeTarik (የታሪክ — "of history" in Amharic) is a full-stack AI-powered historian assistant that lets users have intelligent, multi-turn conversations about Ethiopian and Horn of Africa history. The AI retrieves relevant passages from a curated historical knowledge base and generates grounded, cited answers in real time using streaming.

---

## Project Structure

```
YeTarik_AI/
├── yetarik-backend/     # NestJS REST API — RAG pipeline, auth, chat management
└── yetarik-frontend/    # React + Vite SPA — chat UI, auth, SSE streaming
```

---

## Knowledge Source

The AI's knowledge base comes from a single comprehensive book on Ethiopian and Horn of Africa history, structured into eight chapters:

| Chapter | Content |
|---|---|
| Pre-Aksumite & Sheba Legend | Origins, the Queen of Sheba legend, early civilizations |
| The Aksumite Empire & Early Kings | Rise of Aksum, early rulers, trade networks, adoption of Christianity |
| Ancient Nubia & Meroitic Kingdom | The kingdom of Kush, Meroitic culture and its ties to Ethiopia |
| The Zagwe Dynasty | Post-Aksumite rule, Lalibela and the rock-hewn churches |
| Early Solomonic Restoration | Restoration of the Solomonic line, Yekuno Amlak |
| The Reign of Emperor Zar'a Ya'eqob | Religious reforms, consolidation of power, literary flourishing |
| Late Medieval Monarchs | Later Solomonic kings, political shifts and conflicts |
| Geography, Culture & Religion of Abyssinia | Land, people, Orthodox Christianity, and cultural identity |

Each chapter was parsed, chunked, embedded locally using the `bge-small-en-v1.5` model (384 dimensions), and stored in Supabase pgvector for semantic retrieval.

---

## Tech Stack

### Backend — `yetarik-backend/`
- **NestJS** (TypeScript)
- **Supabase** — PostgreSQL + pgvector + Auth
- **JWT Auth** — ECC/JWKS verification via `jwks-rsa`
- **Embeddings** — `@xenova/transformers` (BGE small EN, local inference, 384-dim)
- **LLM** — Groq API (`llama-3.3-70b-versatile`)
- **Streaming** — Server-Sent Events (SSE) via NestJS `@Sse()`
- **PDF Parsing** — `pdf-parse`

### Frontend — `yetarik-frontend/`
- **React 19** + **TypeScript**
- **Vite** (build tool)
- **TailwindCSS v4** (styling)
- **Radix UI** (accessible components)
- **TanStack Query** (server state)
- **React Router v7** (routing)
- **React Markdown** + **remark-gfm** (AI response rendering)
- **Sonner** (toast notifications)

---

## Features

- User signup and login with JWT authentication
- Create, rename, and delete chat sessions
- Multi-turn conversations with full history memory
- RAG pipeline: semantic vector search → context injection → LLM answer
- Real-time token streaming via SSE
- Auto-generated chat titles from the first question
- Source citations with document name, page number, and similarity score
- Dark/light theme toggle

---

## Getting Started

### Prerequisites

- Node.js 18+
- Bun (for frontend) or npm
- A Supabase project with pgvector enabled
- A Groq API key

---

### Backend Setup

```bash
cd yetarik-backend
npm install
```

Create a `.env` file:

```env
PORT=3000
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
GROQ_API_KEY=your-groq-api-key
```

Run database migrations in your Supabase SQL Editor — see [`yetarik-backend/ENDPOINTS.md`](./yetarik-backend/ENDPOINTS.md) for the full schema.

```bash
# development
npm run start:dev

# production
npm run start:prod
```

Backend runs on `http://localhost:3000`.

---

### Frontend Setup

```bash
cd yetarik-frontend
bun install   # or npm install
```

Point the frontend at the backend URL (check `src/lib/api.ts`).

```bash
bun run dev   # or npm run dev
```

Frontend runs on `http://localhost:5173`.

