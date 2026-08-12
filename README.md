# Travel Copilot

A Telegram-based AI travel assistant. Upload a travel document (PDF or TXT),
then ask questions about it — answered with Retrieval-Augmented Generation
(RAG) over your own documents, running fully locally on Ollama + Qdrant.

This is the **V1 vertical slice**:

```
Telegram → grammY → Document Parser → Chunker → Ollama Embeddings
         → Qdrant → RAG Retrieval → Ollama LLM → Telegram Answer
```

Everything else from the original spec (routing, weather, fuel, vision,
LangChain/LangGraph agents, queues, Postgres, observability) is intentionally
left out of v1 — the architecture (ports in `src/ports`, infrastructure in
`src/infrastructure`) is built so those can be added as new modules later
without rewriting this pipeline. See [Where to go from here](#where-to-go-from-here).

---

## 1. Prerequisites (macOS)

Install these first:

```bash
# Node.js 20+ (via Homebrew)
brew install node

# pnpm
brew install pnpm

# Docker Desktop (for Qdrant + Postgres)
brew install --cask docker

# Ollama (local LLM runtime)
brew install ollama
```

Start Docker Desktop once from Applications so the daemon is running.

Start Ollama and pull the two models this project uses:

```bash
ollama serve &            # or just open the Ollama app
ollama pull llama3.1          # chat / generation model
ollama pull nomic-embed-text  # embedding model
```

You can swap either model later via `.env` — nothing in the code hard-codes
a model name.

---

## 2. Create your Telegram bot

1. Open Telegram, message **@BotFather**.
2. Send `/newbot` and follow the prompts.
3. Copy the token it gives you (looks like `123456789:ABC-...`).

---

## 3. Project setup

```bash
cd travel-copilot
pnpm install
cp .env.example .env
```

Open `.env` and paste your bot token into `TELEGRAM_BOT_TOKEN`. The other
defaults work out of the box for local development.

Start the local infrastructure (Qdrant + Postgres):

```bash
docker compose up -d
```

Verify Qdrant is up: open http://localhost:6333/dashboard in a browser.

---

## 4. Run the bot

```bash
pnpm dev
```

You should see:

```
🧳 Travel Copilot is running. Press Ctrl+C to stop.
```

In Telegram, open a chat with your bot and try:

```
/start
/doc
```

...then attach a PDF or TXT travel document. Once you see
"✅ processed successfully", just type a question, e.g.:

```
What are we doing on day 2?
```

---

## 5. Project structure

```
src/
├── adapters/telegram/     # Telegram is a thin adapter - no business logic here
│   ├── bot.ts             # wires commands/handlers to application services
│   ├── commands/          # /start, /help, /doc
│   └── handlers/          # document upload + question handling
│
├── modules/
│   ├── documents/
│   │   ├── domain/        # Document type + state transitions
│   │   └── application/   # UploadDocument, ProcessDocument use cases
│   └── qa/
│       ├── domain/        # Answer type
│       └── application/   # RAGService, AskQuestion use cases
│
├── ports/                 # Interfaces: DocumentParser, Chunker,
│                           # EmbeddingProvider, VectorStore, LLMProvider,
│                           # DocumentRepository
│
├── infrastructure/        # Concrete implementations of the ports above
│   ├── parsers/           # PdfParser, TxtParser, ParserRegistry
│   ├── chunking/          # SimpleChunker
│   ├── embeddings/        # OllamaEmbeddingProvider
│   ├── llm/                # OllamaLLMProvider
│   ├── vector-db/         # QdrantVectorStore
│   └── repository/        # FileDocumentRepository (JSON file for v1)
│
├── config/config.ts       # Zod-validated environment configuration
└── main.ts                # composition root — wires everything together

tests/unit/                # Vitest unit tests (chunker, etc.)
data/documents/            # uploaded files + documents.json metadata (gitignored)
docker-compose.yml         # Qdrant + Postgres
```

**Why it's structured this way:** nothing in `modules/` imports Ollama or
Qdrant directly — only the interfaces in `ports/`. That means you can swap
Ollama for another LLM/embedding provider, or Qdrant for another vector
database, by writing one new file in `infrastructure/` and changing three
lines in `main.ts`.

---

## 6. Useful commands

```bash
pnpm dev         # run with hot reload (tsx)
pnpm build       # compile TypeScript to dist/
pnpm start       # run the compiled build
pnpm typecheck   # type-check without emitting
pnpm test        # run unit tests once
pnpm test:watch  # run unit tests in watch mode

docker compose up -d     # start Qdrant + Postgres
docker compose down      # stop them (data persists in named volumes)
```

---

## 7. Troubleshooting

| Symptom | Likely cause |
|---|---|
| `TELEGRAM_BOT_TOKEN is required` on start | `.env` missing or token not set |
| Bot never processes documents | Ollama not running, or wrong `OLLAMA_URL` |
| "❌ Document processing failed" | Check terminal logs — usually Ollama or Qdrant unreachable, or an unsupported/corrupt PDF |
| "The AI service is temporarily unavailable" | Ollama isn't reachable at `OLLAMA_URL`, or `LLM_MODEL` hasn't been pulled |
| Qdrant dashboard won't load | Run `docker compose ps` — container may not be running |

The app never prints stack traces to Telegram — check your terminal (or
`docker compose logs`) for the underlying error.

---

## 8. Where to go from here

This README intentionally stops at the first milestone. The original spec
lays out the following additions as **independent modules** (new ports +
infrastructure, wired in `main.ts`), each buildable without touching the
RAG pipeline above:

- **Stage 7 — Sources/citations**: already partially in place (`AskQuestion`
  returns `sources`); extend formatting as needed.
- **Stage 8 — PostgreSQL**: replace `FileDocumentRepository` with a Postgres
  implementation of `DocumentRepository`.
- **Stage 9 — Routing** (`modules/routing`, `RoutingProvider` → OSRM/Google
  Routes).
- **Stage 10 — Weather** (`modules/weather`, `WeatherProvider` → Open-Meteo).
- **Stage 11 — Fuel** (`modules/fuel`, deterministic TS calculations — never
  let the LLM compute these).
- **Stage 12 — Vision** (dashboard photo → structured fuel-level estimate).
- **Stage 13/14 — Tool calling & agents** (LangChain tools wrapping the
  services above; LangGraph once workflows become multi-step/stateful).
- **Stage 15 — Async processing** (BullMQ + Redis workers once ingestion
  needs to happen off the request path).
- **Stage 16/17 — Evaluation & observability**.

Multi-document / multi-trip support: the Qdrant payload already carries
`documentId` and `userId` for filtering — adding a `tripId` field to
`VectorPayload` and threading it through `ProcessDocument`/`RAGService` is
the main change needed for Stage 25 (multi-trip).
