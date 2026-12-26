# AGENTS.md — AI Engineering Governance & Coding Standards

This document defines the mandatory engineering rules, architectural boundaries, security guardrails, and Git workflow for all AI coding agents contributing to **BavaNexus Desktop**.

---

## 1. Spec-Driven Development Workflow

All non-trivial work MUST follow this six-step lifecycle:

1. **Spec:** Read or create the phase specification in `docs/specs/` using [`docs/specs/SPEC_TEMPLATE.md`](./docs/specs/SPEC_TEMPLATE.md). Do not invent unapproved features or expand scope silently.
2. **Plan:** Break the phase into clean, testable vertical slices aligned with [`ROADMAP.md`](./ROADMAP.md).
3. **Implement:** Write strictly typed, modular code respecting the boundaries in [`docs/architecture/OVERVIEW.md`](./docs/architecture/OVERVIEW.md).
4. **Verify:** Run type checks, unit/integration tests, and Playwright E2E tests as defined in [`docs/qa/TESTING_STRATEGY.md`](./docs/qa/TESTING_STRATEGY.md).
5. **Review:** Confirm zero regressions, clean diff, valid EN/CS localization keys, and adherence to design tokens.
6. **Manual Commit:** Never commit automatically. Present a concise summary of changes and propose a Conventional Commit message for the human maintainer to execute.

---

## 2. Language & Documentation Rules

- **Code, Comments, Docs & Commits:** Strictly **English**.
- **Desktop Application UI:** Strictly bilingual — **English (`en`)** and **Czech (`cs`)**.
  - Never hardcode user-facing UI strings inside React components; every label must come from typed i18n dictionaries (`en` and `cs` must stay in 100% key parity).
- **Documentation Sync:** Any architectural change requires a new ADR in `docs/adr/` and an update to `docs/architecture/OVERVIEW.md`.

---

## 3. Architecture & Code Quality Standards

- **Modular Monolith Boundaries:**
  - Keep Electron Main process (OS, filesystem, SQLite, `safeStorage`, `node-pty`, Agent Core, Tool execution) strictly separated from the Renderer process (React + MUI UI).
  - Communicate across processes exclusively through typed IPC contracts exposed via a minimal `preload` bridge (`contextIsolation: true`, `nodeIntegration: false`).
  - Domain modules (`agent-core`, `agent-manager`, `orchestrator`, `providers`, `tools`, `workspace`, `rag`, `security`) must interact through explicit TypeScript interfaces, not direct internal imports.
- **TypeScript Strictness:**
  - `strict: true` enabled across main, preload, and renderer.
  - Avoid `any`; use `unknown` with runtime validation (e.g., Zod or explicit type guards) at IPC, tool, and provider boundaries.
- **UI & Design System Consistency:**
  - Use **Material UI (MUI)** components styled exclusively through the centralized theme built from [`design/tokens/design-tokens.json`](./design/tokens/design-tokens.json).
  - Never hardcode hex colors inside components; always reference `theme.palette.*`.
  - Follow the detached rounded-panel IDE shell (`border-radius: 12px`) and resizable layout rules defined in [`design/design.md`](./design/design.md).
  - All 3 themes (`Cyber Emerald`, `Deep Indigo`, `Titanium Slate`) must remain legible and contrast-compliant.

---

## 4. Security Guardrails (Non-Negotiable)

BavaNexus executes real tools against local user workspaces. Every agent and tool implementation MUST enforce:

1. **Workspace Sandboxing:** File system tools must resolve canonical paths and reject any path traversal outside the agent's assigned workspace root.
2. **Explicit Approval Gate:** Destructive file operations (delete, mass overwrite) and shell/PowerShell command executions MUST pause and surface an interactive `Approve` / `Deny` prompt unless explicitly permitted by user policy.
3. **Credential Protection:** API keys must be stored encrypted via Electron `safeStorage` and kept in the Main process. Never persist plaintext keys in SQLite, JSON configs, or `localStorage`.
4. **Zero Secrets in Logs:** Structured logs, crash reports, and UI telemetry must redact API keys, authorization headers, and sensitive tokens before emission.
5. **Budget & Execution Limits:** Every agent run must enforce configurable step limits, timeouts, and an immediate user-triggered `Stop / Kill` control.
6. **No Silent Paid Fallbacks:** The Model Provider Gateway must never switch from Sandbox/local/free models to paid API providers without explicit user consent.

---

## 5. Git Discipline

- **Never run `git commit` or `git push` autonomously.** The repository owner reviews and commits all changes manually.
- After completing any phase or logical step, always provide a concise, single-line **Conventional Commit** message:
  - `docs:` — documentation, specs, ADRs, roadmap
  - `design:` — mockups, tokens, icons, visual assets
  - `feat:` — new functional capability or UI module
  - `fix:` — bug fix
  - `refactor:` — structural improvement without behavior change
  - `test:` — unit, integration, or Playwright E2E tests
  - `chore:` — tooling, dependencies, build/packaging configuration
- Keep commits atomic and readable so `git log` reflects the full engineering lifecycle of BavaNexus Desktop.
