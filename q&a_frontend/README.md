# Document Q&A — Frontend

A minimal Next.js + TypeScript interface for testing a Retrieval-Augmented Generation (RAG) API.

## Endpoints expected

All requests are proxied server-side through Next.js API routes (avoiding browser CORS issues) to `RAG_API_URL` (defaults to `http://localhost:8000`):

- `GET /health` → `/api/health`
- `POST /ingest` (`multipart/form-data`, field name `files`) → `/api/ingest`
- `POST /query` (`{ "question": "..." }`) → `/api/query`
- `POST /llm` → `/api/llm`
  - Demo mode: `{ "mode": "demo" }`
  - Personal mode (OpenRouter keys only, starting with `sk-or-`):
    `{ "mode": "personal", "api_key": "sk-or-...", "model": "...", "embed_model": "..." }`

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

To point at a different backend URL, copy `.env.example` to `.env.local` and set:

```env
RAG_API_URL=http://your-backend-host:8000
```

## Features

- Live backend health indicator (click to re-check)
- Inline model settings panel to stay on **Demo mode** or bring a **personal OpenRouter API key** with custom generation and embedding models
- Drag-and-drop or click-to-upload for `.txt`, `.md`, `.pdf`, `.csv`, `.json`, `.doc`, `.docx`
- One-click **Try sample** button that loads `monuments.txt` for instant testing
- Grounded Q&A thread with collapsible retrieved sources (when returned by the API) and copy button
- Responsive single-column layout for desktop and mobile
