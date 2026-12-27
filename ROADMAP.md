# BavaNexus Desktop — Delivery Roadmap

This roadmap defines the phased, release-driven evolution of **BavaNexus Desktop** from initial documentation (`v0.0.1-docs`) to a packaged Windows desktop release (`v1.0.0`).

Each phase delivers a concrete, verifiable vertical slice with automated tests and formal acceptance criteria before moving to the next milestone.

---

## Phase 0 — Repository Governance, Architecture & QA Foundation (`v0.0.1-docs`)
**Goal:** Establish a disciplined, Spec-Driven foundation before writing application code.

- **Deliverables:**
  - `README.md`, `AGENTS.md`, `ROADMAP.md`
  - Architecture overview (`docs/architecture/OVERVIEW.md`) and initial ADR (`docs/adr/0001-tech-stack-and-modular-architecture.md`)
  - QA & testing strategy (`docs/qa/TESTING_STRATEGY.md`) and specification template (`docs/specs/SPEC_TEMPLATE.md`)
  - Structured UI design tokens (`design/tokens/design-tokens.json`) synchronized with `design/design.md`
- **Definition of Done:**
  - All foundational documents and cross-links are complete and consistent.
  - Zero application boilerplate or throwaway code in the repository.

---

## Phase 1 — Design Handoff Verification & Phase 2 Spec (`v0.0.2-design`)
**Goal:** Lock visual tokens, Splash Screen behavior, and the technical specification for the Application Shell.

- **Deliverables:**
  - Verified design assets (`design/mockups/01–06`, `design/assets/app-icon.png`, 3 themed splash screens)
  - Formal Phase 2 technical specification (`docs/specs/PHASE_2_APP_SHELL.md`) covering Electron IPC contracts, MUI theme mapping, and EN/CS i18n keys
- **Definition of Done:**
  - Complete visual & technical contract ready for zero-ambiguity UI implementation.

---

## Phase 2 — Application Shell, Theme Engine & EN/CS Localization (`v0.1.0`)
**Goal:** Deliver a runnable, visually polished Electron desktop shell matching the approved IDE layout.

- **Deliverables:**
  - Electron + React + TypeScript + Vite + Material UI (MUI) project scaffold
  - Frameless theme-matched **Splash Screen** with live startup status steps
  - Detached rounded-panel IDE shell (`react-resizable-panels`): Top Bar, Activity Bar, Navigation Sidebar, Dynamic Content Canvas, Agent Dialogue panel, Collapsible Bottom Drawer, Status Bar
  - **3-Theme MUI Engine** (`Cyber Emerald` default, `Deep Indigo`, `Titanium Slate`) configurable in Settings + `Alt + T` shortcut
  - Complete **English (`en`) / Czech (`cs`)** localization with instant runtime switching (`Alt + L`)
  - SQLite persistence for user preferences + baseline unit & Playwright shell smoke tests
- **Definition of Done:**
  - App launches via Splash Screen into the main window with zero console errors.
  - All 6 navigation views render cleanly across all 3 themes and both languages (`en` / `cs`).
  - Playwright smoke suite passes locally.

---

## Phase 3 — Agent Core, Manager & Sandbox Mode (`v0.2.0`)
**Goal:** Bring the multi-agent engine to life out-of-the-box with zero API keys required.

- **Deliverables:**
  - Universal `Agent Core` execution loop (task intake, context assembly, tool calling, error handling, pause/resume/stop)
  - `Agent Manager` supporting concurrent independent agent instances with isolated `Workspace Manager` directories
  - **Demo / Sandbox Provider:** Realistic simulated multi-step agent execution, tool calls, streaming logs, and interactive `Approve` / `Deny` security prompts without external API keys
  - Baseline `Security & Permission System` (path sandboxing, explicit shell/destructive approval gate)
  - Unit tests for Agent Core & SandboxGuard + Playwright E2E approval flow test
- **Definition of Done:**
  - Any user can launch the app in Sandbox Mode, run multiple agents in parallel, inspect tool calls, approve/deny a guarded command, and stop an agent cleanly.

---

## Phase 3.5 — Built-in Help & Docs Center (`v0.2.1`)
**Goal:** Introduce an extensible, in-app **Help & Docs** foundation (`FAQ · Agents & Tech · Project Blueprint`) triggered by the post-Phase 3 product & architecture audit (Auditor finding & Architect decision).

- **Deliverables:**
  - 7th Activity Bar view (**Help & Docs**, `?` icon above Settings, shortcut `7`) with 3 structured tabs:
    - **FAQ:** Live search/filter, bilingual (`EN` / `CS`) accordion covering Sandbox Mode, `Approve / Deny` guardrails, agent controls, and keyboard shortcuts
    - **Agents & Tech:** Concise cards for all 5 specialized agent roles (with live/planned status badges) and core platform technologies
    - **Project Blueprint:** Visual Phase 0 → Phase 8 progress bar and built-in read-only Markdown viewer rendering real repository engineering docs (`README.md`, `ROADMAP.md`, `AGENTS.md`, `OVERVIEW.md`, ADRs, specs, and UAT reports)
  - Incremental documentation rule: every subsequent phase (Phases 4–8) updates the corresponding Help & Docs sections as part of its Definition of Done
- **Definition of Done:**
  - Help & Docs renders cleanly across all 3 themes and both languages (`EN` / `CS`), passes unit & Playwright E2E tests, and bundles project Markdown docs safely with zero runtime filesystem exposure.

---

## Phase 4 — Model Provider Gateway (`v0.3.0`)
**Goal:** Connect real cloud and local LLMs behind a unified, secure gateway.

- **Deliverables:**
  - Unified `Model Provider Gateway` supporting:
    - **OpenAI**
    - **Google Gemini**
    - **Anthropic Claude**
    - **NVIDIA NIM**
    - **OpenRouter**
    - **Custom OpenAI-Compatible Providers** (Ollama, LM Studio, vLLM, etc.)
  - Encrypted API key storage via Electron `safeStorage` (never stored in plaintext)
  - Per-agent model assignment, connection health checks, token usage & cost telemetry in Monitoring & Logs
  - Strict policy preventing silent fallback from Sandbox/local to paid providers
- **Definition of Done:**
  - Seamless switching between Sandbox Mode and live providers with verified connection tests and secret-free logs.
  - Built-in **Help & Docs** updated with Model Provider Gateway & local Ollama setup guidance.

---

## Phase 4.5 — General AI Chat (`v0.3.1`)
**Goal:** Deliver a dedicated, model-agnostic **General Chat** workspace separate from specialized agent IDE workflows, directly powered by the Phase 4 Model Provider Gateway.

- **Deliverables:**
  - 8th Activity Bar view (**AI Chat**, shortcut `8`) with multi-session sidebar and SQLite persistence
  - Full standard chat controls: copy question, copy answer, regenerate last answer, copy entire chat transcript (Markdown), clear/delete sessions
  - Bottom composer with live **Provider & Model** switcher (`Sandbox`, `OpenAI`, `Gemini`, `Claude`, `NVIDIA NIM`, `OpenRouter`, `Custom`)
  - Markdown-rendered responses (`MarkdownViewer`) and clickable starter prompt chips (foundation for future Prompt Library)
  - Unit & Playwright E2E tests verifying multi-turn chat, regeneration, provider switching, and SQLite persistence
- **Definition of Done:**
  - Users can chat directly with Sandbox Mode or any enabled live provider, copy/regenerate messages, switch models in-place, and retain chat history across restarts in both `EN` / `CS` and all 3 themes.

---

## Phase 5 — Specialized Agents & Tool System (`v0.4.0`)
**Goal:** Deliver practical multi-agent capabilities backed by a schema-driven Tool System.

- **Deliverables:**
  - Modular `Tool System` with typed input/output schemas and risk classification (`read-only`, `write`, `exec`)
  - Integrated Code Editor (Monaco / CodeMirror) and interactive PowerShell terminal (`xterm.js` + `node-pty`)
  - Specialized agents built on shared `Agent Core`:
    - **Coding Agent** (code inspection, file edits, diff preview, guarded command & test execution)
    - **Workspace Agent** (directory analysis, file search, classification, guarded file ops)
    - **Research Agent** (structured analysis and Markdown report synthesis)
  - Dynamic Content Canvas automatically adapting to the active agent type
- **Definition of Done:**
  - Multiple specialized agents execute real tasks concurrently in separate workspaces without file conflicts.
  - Built-in **Help & Docs** updated with live documentation for Coding, Workspace, and Research agents.

---

## Phase 6 — Local Knowledge & RAG Infrastructure (`v0.5.0`)
**Goal:** Enable local document collections and citation-backed semantic search without external Python runtimes.

- **Deliverables:**
  - Node.js/TypeScript document pipeline: ingestion (Markdown, TXT, PDF, DOCX, JSON) → normalization → chunking → embeddings → local vector store
  - **Knowledge & RAG** UI view (collections management, indexing progress, semantic search with chunk preview & source citations)
  - **Knowledge Agent** and reusable `rag_search` tool available to other agents
- **Definition of Done:**
  - User can index local documents, query them semantically, and have agents cite exact source chunks in responses.
  - Built-in **Help & Docs** updated with Local RAG & Knowledge Agent usage guidance.

---

## Phase 7 — Agent Orchestration (`v0.6.0`)
**Goal:** Coordinate multi-step workflows across specialized agents with structured artifact handoffs.

- **Deliverables:**
  - `Agent Orchestrator` engine supporting sequential and parallel task graphs, dependency tracking, retries, and cancellation
  - **Multi-Agent Orchestrator** UI view with live stage status (`Queued`, `Running`, `Completed`, `Failed`) and JSON/Markdown artifact handoff preview (e.g., *Research Agent → Coding Agent → QA Agent*)
- **Definition of Done:**
  - End-to-end multi-agent pipeline executes reliably in both Sandbox Mode and Live Provider Mode with full trace logs.
  - Built-in **Help & Docs** updated with Multi-Agent Orchestrator workflow and artifact handoff guidance.

---

## Phase 8 — QA Verification, QA Agent Dogfooding & `.exe` Release (`v1.0.0`)
**Goal:** Verify production readiness through automated tests, internal QA Agent dogfooding, and packaged Windows distribution.

- **Deliverables:**
  - Full unit, integration, and **Playwright** E2E test suite covering all core workflows, EN/CS translations, and all 3 themes
  - **QA / Tester Agent** dogfooding demonstration: running an internal BavaNexus QA Agent to execute and report on the application's own Playwright verification suite
  - Formal UAT Acceptance Report archived in `docs/qa/`
  - Windows installer / portable `.exe` packaged via `electron-builder` with `design/assets/app-icon.png`
- **Definition of Done:**
  - Clean `v1.0.0` Windows `.exe` installs and runs on a fresh machine with zero external setup, passes all Playwright & UAT checks, and is published to GitHub Releases.
  - Built-in **Help & Docs** finalized with QA Agent documentation and full EN/CS review.
