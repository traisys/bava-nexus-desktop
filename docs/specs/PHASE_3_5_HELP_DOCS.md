# Phase 3.5 Specification — Built-in Help & Docs Center

- **Phase:** Phase 3.5 (`v0.2.1`)
- **Status:** Approved
- **Owner:** BavaNexus Engineering
- **Trigger:** Post-Phase 3 Product & Architecture Audit (Auditor finding & Architect decision)
- **Related Roadmap:** [`ROADMAP.md`](../../ROADMAP.md)
- **Related ADRs:** [`0001-tech-stack-and-modular-architecture.md`](../adr/0001-tech-stack-and-modular-architecture.md)

---

## 1. Objective
Deliver a lightweight, extensible in-app **Help & Docs** center (`FAQ · Agents & Tech · Project Blueprint`) so developers and evaluators can understand BavaNexus concepts, agent roles, security guardrails, and the real engineering blueprint (`.md` repository docs) directly inside the desktop application without intrusive onboarding popups.

---

## 2. Scope

### In Scope
- 7th Activity Bar view (`help`, `?` icon positioned above `Settings`, keyboard shortcut `7`)
- Three-tab modular view (`HelpDocsView`):
  1. **FAQ:** Live search/filter, category chips, bilingual (`EN` / `CS`) accordion answers, and compact Keyboard Shortcuts & Build Info card
  2. **Agents & Tech:** 5 specialized agent cards (`Coding`, `Workspace`, `Research`, `Knowledge / RAG`, `QA / Tester`) with honest status badges (`Sandbox Ready` / `Planned`) + concise Tech Primer cards
  3. **Project Blueprint:** Visual Phase 0 → Phase 8 delivery progress bar + two-column built-in Markdown viewer rendering curated repository `.md` files (`README.md`, `ROADMAP.md`, `AGENTS.md`, `OVERVIEW.md`, ADR-0001, `design.md`, Phase specs, `TESTING_STRATEGY.md`, UAT checklists)
- Static Vite `?raw` bundling of project Markdown files (offline-ready, zero runtime filesystem exposure)
- Full `en` / `cs` localization parity for all UI chrome, FAQ entries, and Agents & Tech content (`Source Doc · EN` badge for raw engineering `.md` files)
- Unit tests (i18n parity, view preference sanitization, blueprint registry & Markdown parser) and Playwright E2E coverage

### Out of Scope (Explicitly Deferred)
- Notification Center / toast inbox (deferred to a later UX milestone)
- Global Command Palette (`Ctrl + K`) (deferred to a later UX milestone)
- Interactive node-graph visualization of project build phases (future enhancement to the Project Blueprint tab)

---

## 3. Functional Requirements
1. **FR-1 (Navigation & Persistence):** Selecting `Help & Docs` via Activity Bar or pressing `7` switches to `help` view and persists `activeView: 'help'` in SQLite preferences.
2. **FR-2 (FAQ Search & Filter):** Typing in the FAQ search box filters questions and answers in real time (case-insensitive) across the active language (`EN` or `CS`), with a clean empty state when no items match.
3. **FR-3 (Agents & Tech Reference):** Displays all 5 specialized agent roles with accurate current maturity badges and a concise glossary of core BavaNexus technologies.
4. **FR-4 (Project Blueprint Viewer):** Renders a Phase 0 → Phase 8 status strip and allows selecting any curated engineering `.md` document to read formatted headings, lists, blockquotes, tables, and code blocks styled via centralized MUI theme tokens.
5. **FR-5 (Incremental Maintenance Rule):** Future phases (4–8) update corresponding FAQ / Agents & Tech entries and Blueprint docs as part of their Definition of Done.

---

## 4. Architecture & Interfaces
- **Affected Modules:**
  - `src/shared/types.ts` — extend `VIEW_IDS` with `'help'`
  - `src/renderer/components/ActivityBar.tsx` — add `?` utility button above `Settings`
  - `src/renderer/App.tsx` — route `'help'` to `HelpDocsView`
  - `src/renderer/views/SettingsView.tsx` — update view shortcut label (`1 - 7`)
  - `src/renderer/views/HelpDocsView.tsx` — main 3-tab Help & Docs view
  - `src/renderer/data/blueprintDocs.ts` — typed static registry of bundled `.md` repository documents
  - `src/renderer/components/MarkdownViewer.tsx` — zero-dependency, XSS-safe React Markdown renderer styled with MUI `theme.palette.*`
  - `src/renderer/i18n/en.ts` & `src/renderer/i18n/cs.ts` — 100% key-parity `help.*` and `nav.help` dictionaries
- **UI & Localization:**
  - Strictly uses `theme.palette.*` and `theme.custom.*` from `design/tokens/design-tokens.json` (zero hardcoded hex values)
  - Verified across `Cyber Emerald`, `Deep Indigo`, and `Titanium Slate`

---

## 5. Security & Guardrails
- No `dangerouslySetInnerHTML` or raw HTML injection in `MarkdownViewer`; all Markdown blocks are parsed into React elements.
- Repository `.md` files are statically imported via Vite `?raw` at build time rather than read dynamically from disk, preventing path traversal and guaranteeing offline availability in packaged `.exe` builds.

---

## 6. Verification & Acceptance Criteria
- [ ] TypeScript strict build passes (`npm run typecheck` and `npm run build`)
- [ ] Unit tests pass (`npm run test:unit`) including `en`/`cs` key parity, `help` preference validation, and Blueprint docs registry checks
- [ ] Playwright E2E tests pass (`npm run test:e2e`) including `Help & Docs` navigation, all 3 tabs, FAQ search, and Blueprint Markdown rendering
- [ ] Bilingual UI verified (`EN` and `CS`)
- [ ] All 3 themes verified (`Cyber Emerald`, `Deep Indigo`, `Titanium Slate`)
