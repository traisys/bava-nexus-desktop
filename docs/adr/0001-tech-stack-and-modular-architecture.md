# ADR-0001: Technology Stack, Modular Monolith Architecture & Design System

- **Status:** Accepted
- **Date:** 2026-12-26
- **Deciders:** BavaNexus Project Lead & Architecture Team

---

## Context
BavaNexus Desktop is an open-source, portfolio-grade multi-agent AI desktop application targeting Windows distribution (`.exe`). It must demonstrate clean software engineering discipline, run reliably out-of-the-box without requiring users to install external runtimes or supply API keys, and support a bilingual (**English / Czech**) IDE-style desktop interface.

We needed to finalize five foundational technical decisions before scaffolding code:
1. Desktop & UI technology stack
2. Internal architecture pattern (modular monolith vs. microservices)
3. Runtime strategy for RAG & document processing (Node.js-first vs. bundled Python)
4. Theme & UI design system architecture
5. Localization strategy

---

## Decisions

### 1. Electron + React + TypeScript + Material UI (MUI) + Vite
- **Choice:** Build the desktop application with Electron, React, TypeScript (strict mode), Material UI (MUI), Vite, `react-resizable-panels`, and SQLite.
- **Rationale:**
  - Single language (**TypeScript**) across Main, Preload, and Renderer processes reduces cognitive overhead and enables shared IPC/domain type contracts.
  - **MUI** provides mature, accessible desktop-ready components and a clean `createTheme()` abstraction for multi-theme styling.
  - **`react-resizable-panels`** delivers smooth JetBrains/Android Studio-style resizable detached panels without fragile custom drag logic.
  - **SQLite** provides reliable, zero-config local persistence for agent sessions, configurations, and logs.

### 2. Modular Monolith Inside Electron Main Process
- **Choice:** Structure domain services (`Agent Core`, `Agent Manager`, `Orchestrator`, `Model Provider Gateway`, `Tool System`, `Workspace Manager`, `RAG`, `Security`) as cleanly isolated TypeScript modules inside the Electron Main process rather than separate background microservices.
- **Rationale:**
  - Eliminates inter-process networking overhead, port conflicts, and complex multi-process supervision on Windows.
  - Keeps startup fast (ideal for the frameless Splash Screen transition) and debugging straightforward while maintaining clear module interfaces for future extraction or MCP support.

### 3. Node.js-First Runtime (No Mandatory Bundled Python)
- **Choice:** Implement document parsing, chunking, and local vector indexing in TypeScript/Node.js rather than bundling a Python runtime inside the Windows `.exe`.
- **Rationale:**
  - Bundling Python + ML dependencies inflates Windows installers to 500 MB–1 GB+ and introduces fragile environment issues across user machines.
  - A Node.js-first implementation keeps the `.exe` lightweight, self-contained, and reproducible. External Python workers remain an optional future extension, not a core dependency.

### 4. Token-Driven 3-Theme System & Built-In Sandbox Mode
- **Choice:** Drive MUI themes from [`design/tokens/design-tokens.json`](../../design/tokens/design-tokens.json) supporting three dark themes (**Cyber Emerald** default, **Deep Indigo**, **Titanium Slate**) switchable in Settings (`Alt + T`), and include a first-class **Demo / Sandbox Provider** enabled by default.
- **Rationale:**
  - Centralized tokens establish a true Design-to-Code contract between `design/` and `src/`.
  - Sandbox Mode ensures anyone downloading the `.exe` can experience multi-agent execution, tool calls, and security approvals immediately without obtaining API keys.

### 5. English Engineering Artifacts + Bilingual (`EN` / `CS`) Application UI
- **Choice:** Keep all source code, commits, ADRs, specs, and logs in **English**, while shipping full runtime **English (`en`) and Czech (`cs`)** localization in the desktop UI.
- **Rationale:**
  - English is the universal engineering standard for open-source repositories and technical review.
  - Bilingual `EN / CS` UI directly serves both international reviewers and the Czech engineering market.

---

## Consequences
- **Positive:** Fast iteration, strict end-to-end type safety, lightweight single-file `.exe` packaging, and immediate out-of-the-box usability via Sandbox Mode.
- **Trade-offs:** Electron carries Chromium's baseline memory footprint; heavy local embedding models in Phase 6 will either use lightweight Node/ONNX embeddings or optional user-configured provider/Ollama embedding endpoints.
