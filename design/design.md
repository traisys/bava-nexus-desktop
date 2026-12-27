# BavaNexus Desktop — UI/UX Design Specification

## 1. Visual Direction & Layout Concept
BavaNexus Desktop adopts a modern **AI-IDE desktop shell** inspired by JetBrains New UI and Android Studio: a structured outer frame with **detached, rounded, resizable inner panels** (`border-radius: 12px`, `8px–10px` panel gaps, crisp `1px` borders).

The layout is designed to stay consistent across all specialized agents while adapting the main workspace canvas dynamically.

### Core Window Architecture
- **Top Header Bar:** Vector `BN` brand mark (theme-aware), application title, active workspace selector, live agent fleet status pill, and instant **EN / CS** language toggle.
- **Left Activity Bar (`48px–56px`, fixed):** Compact icon rail for switching top-level views:
  1. Mission Dashboard
  2. Agent Workspace
  3. Multi-Agent Orchestrator
  4. Knowledge & RAG
  5. Models & Providers
  6. Platform Settings
  7. Help & Docs (`?` utility icon positioned directly above Settings)
  8. AI Chat (General multi-session chat powered by Model Provider Gateway)
- **Navigation Panel (`240px–320px`, resizable):** Two-section vertical sidebar:
  - *Top:* Live **Active Agents** deck with real-time status badges (`Active`, `Idle`, `Indexing`, `Ready`, `Awaiting Approval`).
  - *Bottom:* **Workspace Explorer** (project file tree or knowledge collections).
- **Main Stage (`flex: 1`, resizable split view):**
  - *Left — Dynamic Content Canvas:* Adapts to the selected agent (tabbed code editor for Coding Agent, document & chunk viewer for Knowledge/RAG Agent, file browser for Workspace Agent, report view for Research Agent, test results for QA Agent).
  - *Right — Agent Dialogue & Action Feed:* Universal chat, reasoning trace, tool call cards, and interactive **Security Approval** prompts (`Approve` / `Deny`).
- **Bottom Execution Drawer (collapsible, resizable height `220px–420px`):** Tabbed bottom panel combining **PowerShell / Terminal**, **Agent Logs**, and **Output / Tests**.
- **Bottom Status Bar:** Version, active mode (`Sandbox Mode` / `Live`), connected models, and resource/token telemetry.

---

## 2. Theme System & Color Palettes
BavaNexus supports **three curated dark themes**, driven directly by [`tokens/design-tokens.json`](./tokens/design-tokens.json) via a centralized MUI `createTheme()` provider. Theme selection lives in **Settings → Appearance & Theme Presets** (and cycles via `Alt + T`), keeping the Top Header Bar clean and focused on workspace and language (`EN / CS`, `Alt + L`) controls.

### 2.1. Cyber Emerald & Deep Obsidian *(Default)*
- **App Background:** `#0B0F12`
- **Panel Surface:** `#11181D`
- **Elevated Card / Input:** `#16222A`
- **Subtle Border:** `#1E2D36`
- **Primary Accent (Emerald):** `#00C896`
- **Active Status / Highlight (Mint):** `#00FFB2`
- **Primary Text:** `#E2E8F0`
- **Muted Text:** `#94A3B8`

### 2.2. Deep Indigo & Electric Amethyst
- **App Background:** `#090B12`
- **Panel Surface:** `#101424`
- **Elevated Card / Input:** `#1A1F38`
- **Primary Accent (Indigo):** `#6366F1`
- **Secondary Accent (Amethyst):** `#A855F7`
- **Highlight (Cyan):** `#00F5FF`

### 2.3. Titanium Slate & Arctic Cyan
- **App Background:** `#0D1117`
- **Panel Surface:** `#161B22`
- **Elevated Card / Input:** `#21262D`
- **Primary Accent (Arctic Cyan):** `#00D4FF`
- **Secondary Accent (Sky Blue):** `#38BDF8`
- **Primary Text:** `#F0F6FC`

### Semantic Status Colors (Shared)
- **Active / Success:** `#00FFB2` (or theme primary accent)
- **Awaiting Approval / Warning:** `#F59E0B`
- **Error / Blocked:** `#EF4444`
- **Idle / Neutral:** `#64748B`

---

## 3. Typography
- **UI & Navigation:** `Inter` (clean sans-serif for headers, labels, cards, and settings)
- **Code, Paths, Logs & Terminal:** `JetBrains Mono` (monospace for editors, tool calls, JSON traces, and PowerShell output)

---

## 4. Brand Identity, Iconography & Splash Screen
- **App Icon:** Minimalist `BN` monogram (`design/assets/app-icon.png`) for Windows taskbar, launcher, and `.exe` packaging. Inside the app header, the `BN` logo is rendered as a theme-aware vector SVG.
- **Splash Screen:** Frameless startup window displayed while SQLite, Agent Core, and workspaces initialize, automatically matching the user's selected theme:
  - [`assets/splash-cyber-emerald.png`](./assets/splash-cyber-emerald.png)
  - [`assets/splash-deep-indigo.png`](./assets/splash-deep-indigo.png)
  - [`assets/splash-titanium-slate.png`](./assets/splash-titanium-slate.png)
- **Brand Sheets:**
  - [`brand/brand-identity-palettes.jpeg`](./brand/brand-identity-palettes.jpeg)
  - [`brand/app-icons-variants.jpeg`](./brand/app-icons-variants.jpeg)

---

## 5. UI Mockups Reference
Approved high-resolution visual references located in `design/mockups/`:

1. [`01-dashboard.png`](./mockups/01-dashboard.png) — Mission Dashboard (fleet telemetry, recent tasks, quick-launch templates)
2. [`02-agent-workspace.png`](./mockups/02-agent-workspace.png) — Agent Workspace (resizable split view: code editor, agent dialogue, PowerShell console)
3. [`03-orchestrator.png`](./mockups/03-orchestrator.png) — Multi-Agent Orchestrator (connected pipeline stages & artifact handoff preview)
4. [`04-knowledge-rag.png`](./mockups/04-knowledge-rag.png) — Knowledge & RAG Management (collections, indexed files, semantic search)
5. [`05-models-providers.png`](./mockups/05-models-providers.png) — Models & Providers (Sandbox Mode, OpenAI, Gemini, Claude, Custom OpenAI-compatible)
6. [`06-settings.png`](./mockups/06-settings.png) — Platform Settings (theme presets, EN/CS localization, keyboard shortcuts, execution guardrails)

---

## 6. Frontend Implementation Notes & Design-to-Code Contract
- **Design Tokens Source of Truth:** [`tokens/design-tokens.json`](./tokens/design-tokens.json) (no hardcoded hex values inside React components).
- **Technical Specification:** [`docs/specs/PHASE_2_APP_SHELL.md`](../docs/specs/PHASE_2_APP_SHELL.md).
- **Core Stack:** Electron + React + TypeScript + Material UI (MUI) + Vite.
- **Resizable Layout:** `react-resizable-panels` for flexible sidebars, split canvas, and collapsible bottom drawer.
- **Keyboard Shortcuts:** `1`–`8` (Activity Bar views), `Alt + T` (cycle themes), `Alt + L` (toggle `EN` / `CS`).
- **Code Editor (Phase 5):** Monaco Editor (or CodeMirror 6) integrated inside the Coding Agent canvas.
- **Embedded Terminal (Phase 5):** `xterm.js` + `node-pty` for interactive PowerShell (Windows) / shell sessions.
- **Localization:** Full bilingual UI (**English `en`** and **Czech `cs`**) switchable at runtime.