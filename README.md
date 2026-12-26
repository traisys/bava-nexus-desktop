# BavaNexus Desktop

**Modular Multi-Agent AI Platform** — an open-source desktop environment for creating, running, monitoring, and orchestrating specialized AI agents from a unified, IDE-inspired workspace.

BavaNexus treats Large Language Models not as simple chat windows, but as reasoning components inside a controlled software system equipped with tools, isolated workspaces, local RAG knowledge bases, permission guardrails, and observability.

![BavaNexus Mission Dashboard](./design/mockups/01-dashboard.png)

---

## Core Capabilities

- **Multi-Agent Execution:** Run multiple specialized agents in parallel (`Coding`, `Workspace`, `Knowledge/RAG`, `Research`, `QA/Tester`) with independent state, models, and workspaces.
- **Zero-Key Sandbox Mode:** Built-in simulated provider so reviewers and users can explore full agent workflows, tool calls, security approvals, and logs immediately without configuring API keys.
- **Model Provider Gateway:** Unified access to **OpenAI**, **Google Gemini**, **Anthropic Claude**, and **Custom OpenAI-Compatible** endpoints (Ollama, LM Studio, OpenRouter).
- **Tool System & Security Guardrails:** Strict workspace directory sandboxing, explicit user confirmation (`Approve` / `Deny`) for shell and destructive actions, encrypted API key storage, and secret-free logs.
- **Local Knowledge & RAG:** Document ingestion (Markdown, TXT, PDF, DOCX, JSON), chunking, local vector indexing, and citation-backed semantic retrieval.
- **Agent Orchestration:** Multi-stage sequential and parallel pipelines with structured artifact handoff between agents.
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

## Current Status

- **Current Phase:** Phase 0 — Repository Governance, Architecture & QA Foundation (`v0.0.1-docs`)
- **Next Milestone:** Phase 2 — Application Shell, Theme Engine & EN/CS Localization (`v0.1.0`)

See [`ROADMAP.md`](./ROADMAP.md) for the complete release plan.
