# BavaNexus Desktop — QA & Testing Strategy

## 1. Quality Philosophy
BavaNexus Desktop is developed incrementally with **working, verified software at every phase**. Quality is enforced locally through a structured testing pyramid, automated **Playwright** E2E verification for Electron, and formal per-phase User Acceptance Testing (UAT).

---

## 2. Testing Pyramid

| Layer | Scope | Tooling | Target |
| :--- | :--- | :--- | :--- |
| **Unit Tests** | Pure domain logic: `Agent Core` state transitions, `SandboxGuard` path checks, tool schema validation, token/cost calculators, i18n key parity (`en` vs `cs`), chunking logic. | Vitest | Fast (<5s), deterministic, zero network calls. |
| **Integration Tests** | Electron Main process module interactions: SQLite persistence, `Agent Manager` concurrency, `Model Provider Gateway` adapters (mocked HTTP), `Orchestrator` pipelines, RAG indexing/retrieval. | Vitest | Verify module contracts & error handling. |
| **E2E Desktop Tests** | Full Electron application launches, Splash Screen transition, resizable panels, 3-theme switching, EN/CS language switching, Sandbox agent execution, `Approve` / `Deny` security gate. | **Playwright** (`_electron`) | Verify real user flows against built app. |
| **Acceptance Testing (UAT)** | Human-verified phase checklist validating UX polish, visual parity with `design/mockups/`, and Windows `.exe` installation/startup. | `docs/qa/UAT_*.md` | Formal sign-off before milestone tag. |

---

## 3. Playwright E2E Strategy for Electron
Playwright's native Electron launcher (`_electron.launch()`) will be used starting in **Phase 2** to test the real desktop application:

- **Core Smoke Suite (Phase 2+):**
  - App launches cleanly via Splash Screen and opens the main IDE window.
  - All 6 Activity Bar views load without uncaught console/renderer errors.
  - Theme switching (`Cyber Emerald` / `Deep Indigo` / `Titanium Slate`) updates MUI surfaces and persists across restarts.
  - Bilingual toggle (`EN` ↔ `CS`) updates navigation and settings labels with zero missing keys.
- **Agent & Security Suite (Phase 3+):**
  - Launch a Sandbox agent, verify streaming dialogue and tool call cards.
  - Trigger a guarded shell command → verify `Awaiting Approval` state → test both `Approve` and `Deny` outcomes.
  - Verify path traversal attempts outside the mounted workspace are blocked.
- **Orchestrator & RAG Suite (Phase 6–7):**
  - Index a local fixture document and verify semantic search returns cited chunks.
  - Run a 3-stage pipeline in Sandbox Mode and verify artifact handoff across stages.

---

## 4. Per-Phase UAT Protocol
Before tagging any milestone release (`v0.1.0`, `v0.2.0`, …, `v1.0.0`):
1. Run full local verification: TypeScript typecheck + unit/integration tests + Playwright E2E suite.
2. Execute the phase UAT checklist against the running application.
3. Record results (pass/fail, environment, screenshots if relevant) in `docs/qa/UAT_<phase>.md`.
4. Only after UAT passes is the milestone committed and tagged.

---

## 5. Phase 8 Dogfooding — Internal QA / Tester Agent
As a flagship demonstration of multi-agent engineering in **Phase 8 (`v1.0.0`)**:
- An internal **QA / Tester Agent** configured inside BavaNexus Desktop will be pointed at the `bava-nexus-desktop` workspace.
- Under standard security guardrails (requiring operator approval before shell execution), the QA Agent will run the Playwright E2E suite, parse test outputs, summarize pass/fail telemetry, and generate a structured verification report for `docs/qa/`.

---

## 6. Local Verification Workflow
Per project constraints, verification runs locally (no GitHub Actions CI/CD). Every phase specification must explicitly list its required verification commands and acceptance gates.
