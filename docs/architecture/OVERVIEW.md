# BavaNexus Desktop — System Architecture Overview

## 1. Architectural Style
BavaNexus Desktop is designed as a **modular monolith** running inside an **Electron** shell. Logical domains are strictly separated by TypeScript interfaces and Electron process boundaries, avoiding premature microservice complexity while preserving clean extensibility for future plugins or MCP integrations.

### Process Boundary Model
- **Renderer Process (React + MUI):** Pure presentation, state projection, theme rendering, EN/CS localization, resizable IDE panels, and user approval dialogs. Has **no direct access** to Node.js, the filesystem, or API keys.
- **Preload Bridge:** Minimal, strictly typed `contextBridge` API exposing explicit IPC channels (`contextIsolation: true`, `nodeIntegration: false`).
- **Main Process (Node.js):** Hosts all core domain services, SQLite persistence, encrypted secrets (`safeStorage`), PTY shells, LLM network calls, vector indexing, and security enforcement.

---

## 2. High-Level System Architecture

```mermaid
flowchart TB
    subgraph Renderer["Electron Renderer Process (React + TypeScript + MUI)"]
        UI["Application Shell (IDE Layout + 3 Themes + EN/CS)"]
        Canvas["Dynamic Content Canvas (Code / Docs / RAG / Reports)"]
        Feed["Agent Dialogue & Security Approval UI"]
        Drawer["Bottom Drawer (PowerShell / Logs / Tests)"]
    end

    IPC["Typed Preload & IPC Bridge"]

    subgraph Main["Electron Main Process (Modular Monolith — Node.js)"]
        Orchestrator["Agent Orchestrator"]
        Manager["Agent Manager"]
        Core["Agent Core (Universal Loop)"]
        Security["Security & Permission System"]
        Tools["Tool System (FS, Shell, RAG, Search)"]
        Workspace["Workspace Manager (Sandboxed Roots)"]
        Gateway["Model Provider Gateway (Sandbox / OpenAI / Gemini / Claude / Custom)"]
        RAG["Knowledge & RAG System (Parser, Chunker, Vector Store)"]
        Memory["Memory & Context Manager"]
        Monitor["Monitoring & Logging (Redacted Telemetry)"]
        Storage["Local Persistence (SQLite + Electron safeStorage)"]
    end

    UI --> IPC
    Canvas --> IPC
    Feed --> IPC
    Drawer --> IPC

    IPC --> Orchestrator
    IPC --> Manager
    IPC --> Monitor

    Orchestrator --> Manager
    Manager --> Core
    Core --> Memory
    Core --> Gateway
    Core --> Security
    Security --> Tools
    Tools --> Workspace
    Tools --> RAG
    Core --> Monitor
    Manager --> Storage
    Gateway --> Storage
    Memory --> Storage
```

---

## 3. Core Logical Modules

| Module | Responsibility |
| :--- | :--- |
| **Application Shell** | Electron window lifecycle, frameless theme-matched Splash Screen, resizable detached-panel IDE layout (`react-resizable-panels`), 3-theme MUI engine, and EN/CS i18n. |
| **Agent Core** | Universal, reusable execution loop: task intake, context window assembly, provider invocation, tool-call parsing, step iteration, error recovery, and cancellation. |
| **Agent Manager** | Lifecycle management of multiple concurrent agent instances (`create`, `configure`, `start`, `pause`, `resume`, `stop`, `inspect`), each with isolated state and model bindings. |
| **Agent Orchestrator** | Coordinates multi-agent pipelines (sequential and parallel stages), dependency resolution, structured artifact handoff, retry policies, and pipeline cancellation. |
| **Model Provider Gateway** | Provider-agnostic LLM interface supporting **Sandbox Mode**, **OpenAI**, **Google Gemini**, **Anthropic Claude**, and **Custom OpenAI-Compatible** endpoints (Ollama, LM Studio, OpenRouter). |
| **Tool System** | Schema-validated catalog of executable capabilities (file read/write/search, guarded PowerShell commands, RAG queries, test execution), tagged by risk tier (`read-only`, `write`, `exec`). |
| **Workspace Manager** | Mounts and isolates local directories per agent, preventing cross-agent conflicts and enforcing canonical path boundaries. |
| **Knowledge & RAG System** | Local document ingestion (MD, TXT, PDF, DOCX, JSON), text normalization, chunking, embedding generation, local vector storage, and citation-backed semantic retrieval. |
| **Memory & Context Manager** | Separates short-term task context, session history, and long-term workspace/user metadata while respecting model token limits. |
| **Monitoring & Logging** | Real-time agent telemetry (state, active tool, duration, token usage, estimated cost) and structured, secret-redacted audit logs. |
| **Security & Permission System** | Enforces workspace sandboxing, tool allowlists per agent type, interactive user approval gates for destructive/shell actions, execution budgets, and encrypted key storage. |

---

## 4. Key Data Flows

### Guarded Tool Execution Flow
1. `Agent Core` receives a structured tool call from `Model Provider Gateway`.
2. `Security & Permission System` validates agent tool permissions, workspace path boundaries, and risk tier.
3. If the tool is `read-only` and auto-approved by policy, it executes immediately; if `write`/`exec` requires confirmation, `Agent Core` pauses (`Awaiting Approval`) and emits an IPC event to the Renderer.
4. Upon user `Approve` or `Deny`, execution either completes via `Tool System` or returns a structured denial to the agent context.
5. Every step emits redacted telemetry to `Monitoring & Logging`.
