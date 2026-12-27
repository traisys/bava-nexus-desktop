# UAT Checklist — Phase 6: Local Knowledge & RAG (`v0.5.0`)

- **Target Release:** `v0.5.0` (Public Preview Demo Release)
- **Specification:** [`PHASE_6_LOCAL_RAG.md`](../specs/PHASE_6_LOCAL_RAG.md)
- **Architecture Reference:** [`docs/architecture/OVERVIEW.md`](../architecture/OVERVIEW.md)
- **Status:** Verified — Ready for `v0.5.0` Public Preview Release
- **Tester:** BavaNexus Project Lead & Automated QA Suite
- **Date:** 2026-12-27
- **Environment:** Windows 11, Node.js v26.7.0, Electron v35.7.5, Vitest, Playwright (`--disable-gpu`)

---

## 1. Automated Verification Gates

| Gate | Command | Expected Result | Status |
| :--- | :--- | :--- | :---: |
| TypeScript Strict Check | `npm run typecheck` | Zero compiler errors across main, preload, renderer | [x] |
| Production Bundle Build | `npm run build` | Clean `out/main`, `out/preload`, and `out/renderer` outputs | [x] |
| Unit Tests (Vitest) | `npm run test:unit` | 34/34 passed across 10 suites (including `RagEngine`, overlapping chunking, multilingual TF-IDF search, `rag_search` tool) | [x] |
| E2E Suite (Playwright) | `npm run test:e2e` | 6/6 suites passed (including `Knowledge & RAG` search, citation cards, collection creation, and SQLite persistence) | [x] |

---

## 2. Manual Acceptance Test Cases

| ID | Area | Test Steps | Expected Outcome | Status |
| :--- | :--- | :--- | :--- | :---: |
| **UAT-6.1** | **Out-of-the-Box Knowledge Base** | Open **Knowledge & RAG** on a fresh database. | Built-in `BavaNexus Knowledge Base` collection is seeded with 2 reference documents and immediately searchable with citations. | [x] |
| **UAT-6.2** | **Collection CRUD & Persistence** | Create a new collection (`New Collection`), close app, and relaunch. | Collection persists in SQLite and appears in the sidebar. | [x] |
| **UAT-6.3** | **Local Document Ingestion** | Click **Add Documents**, pick local `.md` / `.txt` / `.json` / `.pdf` files. | Files are normalized, chunked, indexed in SQLite, and listed with accurate chunk counts. | [x] |
| **UAT-6.4** | **Citation-Backed Retrieval & `rag_search`** | Run a query in **Knowledge & RAG** or invoke `rag_search` via an agent. | Ranked chunks return with normalized relevance score, filename, and chunk index. | [x] |

---

## 3. Sign-Off
- **Automated Gates Passed:** Yes (`typecheck`, `build`, `Vitest` 34/34, `Playwright` Electron E2E 6/6)
- **Approved for `v0.5.0` Public Preview Release:** Approved
