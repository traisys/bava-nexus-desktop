# Phase 4.5 Specification — General AI Chat

- **Phase:** Phase 4.5 (`v0.3.1`)
- **Status:** Approved
- **Owner:** BavaNexus Engineering
- **Trigger:** Post-Phase 4 Product & Architecture Review (direct model chat separate from specialized agent workspaces)
- **Related Roadmap:** [`ROADMAP.md`](../../ROADMAP.md)
- **Related ADRs:** [`0001-tech-stack-and-modular-architecture.md`](../adr/0001-tech-stack-and-modular-architecture.md)

---

## 1. Objective
Provide a clean, standalone **General AI Chat** view (`AI Chat`, 8th Activity Bar item) powered directly by the Phase 4 **Model Provider Gateway**, allowing users to converse with Sandbox Mode or any configured cloud/local model without entering a specialized agent workspace.

---

## 2. Scope

### In Scope
- 8th Activity Bar view (`chat`, shortcut `8`)
- Multi-session SQLite persistence (`chat_sessions` and `chat_messages` tables)
- Standard pro-chat actions:
  - Copy individual user question
  - Copy individual assistant answer
  - Regenerate last assistant response
  - Copy entire chat transcript as formatted Markdown
  - New chat, clear chat, delete chat session
- Bottom composer bar with live **Provider** & **Model** selectors (`Sandbox`, `OpenAI`, `Gemini`, `Claude`, `NVIDIA NIM`, `OpenRouter`, `Custom`)
- Markdown rendering for assistant responses via `MarkdownViewer` (XSS-safe)
- Clickable bilingual starter prompt chips (extensible foundation for a future Prompt Library)
- Strict adherence to **No Silent Paid Fallback** and secret redaction
- Unit tests (`Vitest`) and Playwright Electron E2E tests

### Out of Scope (Explicitly Deferred)
- Full custom Prompt Library CRUD manager (future enhancement)
- Token-by-token SSE streaming animation
- File/image attachments in General Chat

---

## 3. Verification & Acceptance Criteria
- [ ] TypeScript strict build passes (`npm run typecheck`, `npm run build`)
- [ ] Unit tests pass (`Vitest`) covering chat SQLite CRUD, multi-turn gateway routing, regeneration, and No Silent Paid Fallback
- [ ] Playwright E2E tests pass for sending messages, copying, regenerating, switching providers, and session persistence across restart
- [ ] Bilingual UI (`EN` / `CS`) and all 3 themes verified
