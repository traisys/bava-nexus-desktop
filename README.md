# BavaNexus Desktop

**Modular Multi-Agent AI Platform** — an open-source desktop environment for creating, running, monitoring, and orchestrating specialized AI agents from a unified, IDE-inspired workspace.

BavaNexus treats Large Language Models not as simple chat windows, but as reasoning components inside a controlled software system equipped with tools, isolated workspaces, local RAG knowledge bases, permission guardrails, and observability.

![BavaNexus Mission Dashboard](./design/mockups/01-dashboard.png)

---

## Core Capabilities

- **Multi-Agent Execution:** Run multiple specialized agents in parallel (`Coding`, `Workspace`, `Knowledge/RAG`, `Research`, `QA/Tester`) with independent state, models, and workspaces.
- **Zero-Key Sandbox Mode:** Built-in simulated provider so reviewers and users can explore full agent workflows, tool calls, security approvals, and logs immediately without configuring API keys.
- **Model Provider Gateway:** Unified access to **OpenAI**, **Google Gemini**, **Anthropic Claude**, **NVIDIA NIM**, **OpenRouter**, and **Custom OpenAI-Compatible** endpoints (Ollama, LM Studio, vLLM) with live API model discovery.
- **General AI Chat:** Standalone multi-session chat powered directly by your configured Model Provider Gateway (SQLite history, copy/regenerate, live provider & model switcher).
- **Tool System & Security Guardrails:** Strict workspace directory sandboxing (`SandboxGuard`), `WorkspaceWriteLock`, 3-tier access policies (`Strict`, `Auto-Edit`, `Full Auto`), explicit `Approve` / `Deny` gates, encrypted API key storage (`safeStorage`), and secret-free logs.
- **Local Knowledge & RAG:** Zero-Python local document ingestion (`.md`, `.txt`, `.json`, `.csv`, `.pdf`, source code), overlapping chunking, TF-IDF citation-backed retrieval in SQLite, and reusable `rag_search` agent tool.
- **Multi-Agent Orchestrator:** DAG-based sequential and parallel multi-agent pipelines (`Research`, `Knowledge`, `Coding`, `Workspace`) with structured Markdown/JSON artifact handoffs, automatic retries, `Stop / Kill` cancellation, and SQLite run history.
- **Built-in Help & Docs Center:** Interactive FAQ, Agents & Tech guide, and bundled read-only Markdown viewer for the repository's own architecture & specs.
- **Bilingual Desktop UI (`EN` / `CS`):** Instant runtime switching between **English** and **Czech**, paired with a 3-theme MUI engine (**Cyber Emerald**, **Deep Indigo**, **Titanium Slate**).

---

## Visual Preview

| Agent Workspace (Split IDE View) | Multi-Agent Orchestrator |
| :---: | :---: |
| ![Agent Workspace](./design/mockups/02-agent-workspace.png) | ![Orchestrator](./design/mockups/03-orchestrator.png) |

Full UI/UX specification, brand assets, and all 6 screen mockups are documented in [`design/design.md`](./design/design.md) and tokenized in [`design/tokens/design-tokens.json`](./design/tokens/design-tokens.json).

---

## Architecture & Tech Stack

BavaNexus Desktop is structured as a **modular monolith** designed for clean local packaging (Windows `.exe`) without heavy external runtimes:

- **Desktop Runtime:** Electron + Node.js
- **Frontend UI:** React + TypeScript + Material UI (MUI) + Vite + `react-resizable-panels`
- **Local Storage:** SQLite (state, sessions, logs) + Electron `safeStorage` (encrypted credentials)
- **Code & Terminal:** Monaco Editor / CodeMirror 6 + `xterm.js` & `node-pty`
- **Testing & QA:** Unit/integration tests + **Playwright** E2E suite for Electron + formal UAT checklists

See [`docs/architecture/OVERVIEW.md`](./docs/architecture/OVERVIEW.md) for the component architecture diagram and [`docs/adr/0001-tech-stack-and-modular-architecture.md`](./docs/adr/0001-tech-stack-and-modular-architecture.md) for architectural rationale.

---

## Development Methodology

This project follows **Spec-Driven Development**:
1. Every phase begins with an explicit specification (`docs/specs/`) derived from the [`ROADMAP.md`](./ROADMAP.md).
2. Implementation adheres to the engineering, security, and Git standards defined in [`AGENTS.md`](./AGENTS.md).
3. Every milestone is verified against [`docs/qa/TESTING_STRATEGY.md`](./docs/qa/TESTING_STRATEGY.md) before release.

---

## Repository Structure

```text
bava-nexus-desktop/
├── AGENTS.md                       # AI engineering governance, workflow & security rules
├── ROADMAP.md                      # Phased delivery roadmap (v0.0.1-docs -> v1.0.0)
├── design/
│   ├── design.md                   # UI/UX specification & layout contract
│   ├── assets/                     # App icon & theme-matched splash screens
│   ├── brand/                      # Brand identity & icon exploration sheets
│   ├── mockups/                    # Approved high-resolution screen mockups (01–06)
│   └── tokens/
│       └── design-tokens.json      # Centralized MUI theme tokens (3 dark themes)
└── docs/
    ├── adr/                        # Architecture Decision Records
    ├── architecture/               # System & module architecture specifications
    ├── qa/                         # Testing strategy, Playwright & UAT protocols
    └── specs/                      # Per-phase technical specifications & template
```

*(Application source code `src/` and Electron build configuration will be scaffolded in Phase 2 following the roadmap.)*

---

## Current Status — Public Preview (`v0.5.0`)

> **Active Development Notice:** BavaNexus Desktop is currently in **Public Preview (`v0.5.0`)**. Core desktop shell, Sandbox Mode, Model Provider Gateway, General AI Chat, live **Coding Agent** (with native tool calling, file editor, PowerShell runner, and 3-tier access policies), **Help & Docs**, and **Local Knowledge & RAG** are implemented and verified by **34 unit tests (`Vitest`)** and **6 Playwright Electron E2E suites**. Live agent workflows have been end-to-end verified primarily with **Google Gemini API** and **Offline Sandbox Mode**; Multi-Agent Orchestrator DAG execution (Phase 7) and QA Agent dogfooding (Phase 8) are in active development.

### Quick Start (Development & Windows Packaging)

```bash
npm install
npm run dev          # Launch Electron desktop app in dev mode
npm run typecheck    # Strict TypeScript check (main, preload, renderer)
npm run test:unit    # Run Vitest unit suite (34 tests)
npm run test:e2e     # Run Playwright Electron E2E suite (6 suites)
npm run dist:win     # Build Windows x64 NSIS installer & Portable .exe
```

See [`ROADMAP.md`](./ROADMAP.md) for the complete release plan.
