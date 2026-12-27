# Phase 5 Specification — Specialized Agents & Tool System

- **Phase:** Phase 5 (`v0.4.0`)
- **Status:** Approved
- **Owner:** BavaNexus Engineering
- **Related Roadmap:** [`ROADMAP.md`](../../ROADMAP.md)
- **Related ADRs:** [`0001-tech-stack-and-modular-architecture.md`](../adr/0001-tech-stack-and-modular-architecture.md)

---

## 1. Objective
Transform BavaNexus Desktop from a simulated/text-only agent shell into a **real, working multi-agent IDE** with a primary focus on a production-usable **Coding Agent** (plus `Workspace Agent` and `Research Agent`), backed by live **Gemini Tool Calling**, real sandboxed filesystem & PowerShell execution, configurable **3-tier Access Policies**, and zero remaining Phase 2 UI mockups in `Agent Workspace`.

---

## 2. Scope

### In Scope
- **Expanded Modular Tool System (`read-only` / `write` / `exec`):**
  - `list_dir` (`read-only`)
  - `read_file` (`read-only`)
  - `search_files` (`read-only`)
  - `write_file` (`write`)
  - `delete_file` (`write` — always guarded unless `Full Auto`)
  - `run_shell` (`exec` — executes real PowerShell commands inside the agent's workspace root when not in Sandbox Mode, with timeout and secret redaction)
- **Workspace Write Lock (`WorkspaceManager`):**
  - Enforces Single-Writer / Multiple-Readers on the same physical directory so two agents cannot simultaneously overwrite files in the same folder.
- **3-Tier Access Policy (`PermissionMode`):**
  - `strict` (**Ask Every Write**): auto-approves read-only tools; requires explicit `Approve / Deny` for `write_file`, `delete_file`, and `run_shell`.
  - `auto-edit` (**Auto-Edit**, default): auto-approves `read-only` and `write_file` inside the workspace; requires explicit `Approve / Deny` for `delete_file` and `run_shell`.
  - `full-auto` (**Full Auto in Workspace**): auto-approves all tools inside the assigned workspace root while **never** disabling `SandboxGuard` path boundaries or `Stop / Kill`.
  - Persisted in SQLite preferences and switchable directly inside the `Agent Workspace` dialogue composer as well as `Settings`.
- **Live Gemini Tool Calling (`geminiAdapter.ts` + `ModelProviderGateway`):**
  - Native Gemini `functionDeclarations` and `functionCall` / `functionResponse` multi-step execution loop (default `maxSteps: 20` for Coding Agent so multi-file projects complete in one run).
  - Graceful fallback to text-only output if a model returns plain text without tool calls.
- **Zero-Mockup `Agent Workspace` & Live `BottomDrawer`:**
  - Real file tree with empty-folder state and auto-refresh after agent file mutations.
  - Real file viewer/editor in the center canvas (`readFile` / `writeFile` via IPC, with Save button and dirty indicator) — removes static Phase 2 `BavaAgentCore` mockup.
  - Real PowerShell prompt showing active `workspaceRoot` + live command output streaming + interactive command input in `BottomDrawer`.
  - Active model/provider selector and 3-tier access mode selector directly inside the Agent Dialogue panel.
- **Incremental Help & Docs update**, Vitest unit tests, Playwright Electron E2E tests, `docs/qa/UAT_PHASE_5.md`, and version bump to `v0.4.0`.

### Out of Scope (Explicitly Deferred)
- Local Knowledge & RAG document vector pipeline (Phase 6)
- Multi-Agent Orchestrator DAG execution engine (Phase 7)
- QA Agent dogfooding & final `v1.0.0` release (Phase 8)

---

## 3. Verification & Acceptance Criteria
- [ ] `npm run typecheck` and `npm run build` pass with zero errors
- [ ] Unit tests (`Vitest`) pass for new tools (`search_files`, `delete_file`), `WorkspaceWriteLock`, 3-tier `PermissionMode`, and Gemini `functionCall` adapter
- [ ] Playwright Electron E2E passes for real file viewing/editing, `PermissionMode` switching, and zero mockups in `Agent Workspace`
- [ ] Live manual verification: Coding Agent creates a multi-page website in an empty folder using Google Gemini API
- [ ] Bilingual UI (`EN` / `CS`) and all 3 themes verified
- [ ] `docs/qa/UAT_PHASE_5.md` completed and `package.json` bumped to `0.4.0`
