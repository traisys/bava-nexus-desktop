# Phase 6 Specification — Local Knowledge & RAG Infrastructure

- **Phase:** Phase 6 (`v0.5.0`)
- **Status:** Approved
- **Owner:** BavaNexus Engineering
- **Related Roadmap:** [`ROADMAP.md`](../../ROADMAP.md)
- **Related ADRs:** [`0001-tech-stack-and-modular-architecture.md`](../adr/0001-tech-stack-and-modular-architecture.md)

---

## 1. Objective
Deliver a 100% local, zero-Python **Knowledge & RAG** pipeline in Node.js/TypeScript so users can ingest local folders or files (`.md`, `.txt`, `.json`, `.ts`, `.js`, `.html`, `.css`, `.csv`, `.pdf` text extraction), index them into overlapping semantic chunks stored in SQLite, search them with source citations, and expose `rag_search` as a first-class tool to all specialized agents.

---

## 2. Scope

### In Scope
- **SQLite RAG Storage (`src/main/storage/ragRepo.ts` + schema in `database.ts`):**
  - `rag_collections` (`id`, `name`, `description`, `created_at`, `updated_at`)
  - `rag_documents` (`id`, `collection_id`, `file_name`, `source_path`, `size_bytes`, `chunk_count`, `indexed_at`)
  - `rag_chunks` (`id`, `document_id`, `collection_id`, `chunk_index`, `content`, `terms_json`, `source_label`)
- **Zero-Dependency Local RAG Engine (`src/main/domain/rag/ragEngine.ts`):**
  - Document ingestion (native Electron multi-file / folder picker via `dialog.showOpenDialog`)
  - Normalization & overlapping chunking (~600 chars with 100-char overlap, preserving paragraph boundaries)
  - Local TF-IDF + cosine similarity + exact phrase boost retrieval (100% offline, deterministic, instant, works with zero external API keys and inside packaged `.exe`)
  - Returns ranked `RagSearchHit[]` with normalized relevance score (`0..1`), document name, chunk index, and snippet citation
- **Reusable `rag_search` Tool (`ToolSystem` + `geminiAdapter.ts`):**
  - Registered as a `read-only` tool available to **Knowledge Agent** and **Coding / Research Agents**, enabling citation-backed answers grounded in local collections
- **Live `KnowledgeRagView.tsx`:**
  - Replace all Phase 2 static mockups with live SQLite-backed collections
  - Create / delete collections, **Add Documents** (real file picker), **Re-index**, view indexed documents with chunk counts, run live **Semantic Search** and inspect ranked citation cards
  - Seed a helpful built-in default collection (`BavaNexus Docs`) on first run so the view works immediately out of the box
- **Incremental `Help & Docs` update**, Vitest unit tests, Playwright Electron E2E tests, `docs/qa/UAT_PHASE_6.md`, and version bump to `v0.5.0` (Public Preview Demo Release)

### Out of Scope (Explicitly Deferred)
- Multi-Agent Orchestrator DAG execution (Phase 7)
- QA Agent dogfooding & `v1.0.0` final release (Phase 8)
- External vector database servers (Chroma/Qdrant/Pinecone) or Python runtimes

---

## 3. Verification & Acceptance Criteria
- [ ] `npm run typecheck` and `npm run build` pass with zero errors
- [ ] Unit tests (`Vitest`) pass for chunking, ingestion, SQLite persistence, TF-IDF cosine retrieval, and `rag_search` tool execution
- [ ] Playwright Electron E2E passes for creating a collection, searching indexed chunks with citations, and SQLite persistence across restart
- [ ] Bilingual UI (`EN` / `CS`) and all 3 themes verified
- [ ] `docs/qa/UAT_PHASE_6.md` completed and `package.json` bumped to `0.5.0`
