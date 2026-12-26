# Phase 2 Specification — Application Shell, Theme Engine & EN/CS Localization

- **Phase:** Phase 2 (`v0.1.0`)
- **Status:** Approved
- **Owner:** BavaNexus Engineering
- **Related Roadmap:** [`ROADMAP.md`](../../ROADMAP.md)
- **Related ADRs:** [`0001-tech-stack-and-modular-architecture.md`](../adr/0001-tech-stack-and-modular-architecture.md)
- **Design Contract:** [`design/design.md`](../../design/design.md), [`design/tokens/design-tokens.json`](../../design/tokens/design-tokens.json)

---

## 1. Objective
Deliver the first runnable, visually polished **BavaNexus Desktop** Electron application (`v0.1.0`) implementing the approved detached rounded-panel IDE shell, frameless theme-matched Splash Screen, centralized 3-theme MUI engine, full runtime **English (`en`) / Czech (`cs`)** localization, SQLite preferences persistence, and automated Vitest + Playwright smoke verification.

---

## 2. Scope

### In Scope
- Electron + React + TypeScript (`strict: true`) + Vite + Material UI (MUI) project scaffold.
- Frameless startup **Splash Screen** window matching the user's active theme and reporting real initialization steps.
- Detached rounded-panel IDE shell built with `react-resizable-panels`:
  - Top Header Bar (vector `BN` brand mark, workspace selector, fleet status pill, `EN / CS` toggle)
  - Left Activity Bar (`52px`, 6 views)
  - Resizable Navigation Sidebar (Active Agents deck + Workspace Explorer)
  - Resizable Main Stage (Dynamic Content Canvas + Agent Dialogue panel)
  - Collapsible, resizable Bottom Execution Drawer (`PowerShell` / `Agent Logs` / `Output / Tests` tabs)
  - Bottom Status Bar (`v0.1.0`, `Sandbox Mode`, active providers summary, resource telemetry)
- All **6 UI views** populated with clean, structured placeholder/preview state matching `design/mockups/01–06`.
- **3-Theme MUI Engine** driven directly by `design/tokens/design-tokens.json` (`Cyber Emerald` default, `Deep Indigo`, `Titanium Slate`), configurable in **Settings → Appearance & Theme Presets** and via `Alt + T`.
- **Bilingual Localization (`en` / `cs`)** with 100% key parity, instant runtime switching in Top Bar & Settings, and `Alt + L` shortcut.
- Local **SQLite** preferences store (`theme`, `locale`, `activeView`, `sidebarWidth`, `drawerOpen`, `drawerHeight`, `windowBounds`).
- Baseline **Vitest** unit tests (i18n parity, theme token loader, preferences repository) and **Playwright** (`_electron`) desktop smoke tests.

### Out of Scope (Explicitly Deferred)
- Real multi-agent execution loop & `Agent Core` runtime *(Phase 3)*.
- Interactive `Approve` / `Deny` tool execution & `SandboxGuard` enforcement *(Phase 3)*.
- Live cloud/local LLM API calls & `safeStorage` credential management *(Phase 4)*.
- Embedded Monaco Editor and live `node-pty` PowerShell process *(Phase 5)*.
- Local RAG document indexing & vector search *(Phase 6)*.
- Multi-agent pipeline execution engine *(Phase 7)*.

---

## 3. Functional Requirements

1. **FR-1 — Startup Splash Screen:**
   - On launch, Electron opens a frameless, centered Splash Screen (`760×440`, `resizable: false`) displaying the theme-matched artwork (`design/assets/splash-<theme>.png`), version, and live progress bar (`Initializing storage…` → `Loading preferences…` → `Preparing workspace shell…`).
   - Once Main process initialization completes (minimum visible duration `1200ms` for smooth UX, bypassable in Playwright test mode via `BAVANEXUS_SKIP_SPLASH=1`), the Splash window closes and the Main Window appears.
2. **FR-2 — Detached Rounded-Panel IDE Shell:**
   - Outer canvas uses `theme.palette.background.default`; all major inner panels render as rounded surfaces (`border-radius: 12px`, `1px` subtle border, `8px` gap).
   - Sidebar width, split-view ratio, and Bottom Drawer height are resizable via `react-resizable-panels` with smooth drag handles and persisted dimensions.
3. **FR-3 — Six Core Navigation Views:**
   - Activity Bar switches cleanly between: `dashboard`, `workspace`, `orchestrator`, `knowledge`, `providers`, and `settings` (also accessible via keyboard shortcuts `1`–`6` when not typing in an input).
   - Every view visually aligns with [`01-dashboard.png`](../../design/mockups/01-dashboard.png) through [`06-settings.png`](../../design/mockups/06-settings.png).
4. **FR-4 — 3-Theme MUI Engine:**
   - Supports `cyber-emerald` (default), `deep-indigo`, and `titanium-slate`.
   - Switching themes in **Settings → Appearance & Theme Presets** (or pressing `Alt + T`) updates all MUI surfaces, borders, typography, vector `BN` logo, and persists immediately to SQLite.
5. **FR-5 — Bilingual UI (`EN` / `CS`):**
   - Full UI copy rendered through typed `en` and `cs` dictionaries.
   - Switching language in the Top Bar pill, in Settings, or via `Alt + L` updates the entire UI instantaneously and persists to SQLite.
6. **FR-6 — Persistent User Preferences:**
   - SQLite database stored in Electron's `app.getPath('userData')` (`bavanexus.db`) persists theme, locale, last active view, and layout state across restarts.

---

## 4. Architecture & Interfaces

### 4.1. Target Source Directory Structure
```text
bava-nexus-desktop/
├── src/
│   ├── main/
│   │   ├── index.ts                 # Electron app lifecycle, Splash & Main BrowserWindow
│   │   ├── ipc/
│   │   │   └── registerIpc.ts       # Typed ipcMain handlers with input validation
│   │   └── storage/
│   │       ├── database.ts          # SQLite connection & schema migrations
│   │       └── preferencesRepo.ts   # Typed preferences CRUD
│   ├── preload/
│   │   └── index.ts                 # Minimal contextBridge exposing window.bavaNexus
│   ├── shared/
│   │   ├── ipc.ts                   # Shared IPC channel names & payload types
│   │   └── types.ts                 # ThemeId, LocaleId, ViewId, AppPreferences
│   └── renderer/
│       ├── main.tsx                 # React root & MUI ThemeProvider + CssBaseline
│       ├── App.tsx                  # Shell composition & keyboard shortcuts
│       ├── theme/
│       │   └── createAppTheme.ts    # Maps design/tokens/design-tokens.json -> MUI Theme
│       ├── i18n/
│       │   ├── I18nProvider.tsx     # React context + useI18n() hook
│       │   ├── en.ts                # English dictionary
│       │   └── cs.ts                # Czech dictionary (100% key parity)
│       ├── components/
│       │   ├── BrandLogo.tsx        # Theme-aware vector BN SVG mark
│       │   ├── TopBar.tsx
│       │   ├── ActivityBar.tsx
│       │   ├── StatusBar.tsx
│       │   └── BottomDrawer.tsx
│       └── views/
│           ├── DashboardView.tsx
│           ├── AgentWorkspaceView.tsx
│           ├── OrchestratorView.tsx
│           ├── KnowledgeRagView.tsx
│           ├── ModelsProvidersView.tsx
│           └── SettingsView.tsx
├── tests/
│   ├── unit/                        # Vitest unit tests
│   └── e2e/                         # Playwright Electron smoke tests
└── splash/
    └── splash.html                  # Lightweight frameless Splash Screen entry
```

### 4.2. Shared Types & IPC Contract (`src/shared/`)
```ts
export type ThemeId = 'cyber-emerald' | 'deep-indigo' | 'titanium-slate';
export type LocaleId = 'en' | 'cs';
export type ViewId =
  | 'dashboard'
  | 'workspace'
  | 'orchestrator'
  | 'knowledge'
  | 'providers'
  | 'settings';

export interface AppPreferences {
  theme: ThemeId;
  locale: LocaleId;
  activeView: ViewId;
  drawerOpen: boolean;
  sidebarSize: number;
  drawerSize: number;
}

export interface BavaNexusAPI {
  preferences: {
    get: () => Promise<AppPreferences>;
    update: (patch: Partial<AppPreferences>) => Promise<AppPreferences>;
  };
  app: {
    getVersion: () => Promise<string>;
    getPlatformInfo: () => Promise<{ platform: string; arch: string; electron: string }>;
  };
}
```

### 4.3. SQLite Schema (Phase 2 Baseline)
```sql
CREATE TABLE IF NOT EXISTS preferences (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
```

### 4.4. UI & Localization Mapping
- **Design References:** [`01-dashboard.png`](../../design/mockups/01-dashboard.png) through [`06-settings.png`](../../design/mockups/06-settings.png).
- **Theme Tokens:** Loaded directly from [`design/tokens/design-tokens.json`](../../design/tokens/design-tokens.json); zero hardcoded hex values inside React components.
- **i18n Guardrail:** A dedicated unit test asserts `Object.keys(en)` and `Object.keys(cs)` match 100%.

---

## 5. Security & Guardrails
- Electron `BrowserWindow` MUST enforce `contextIsolation: true`, `nodeIntegration: false`, and `sandbox: true`.
- Renderer communicates with Main exclusively via `window.bavaNexus` defined in `src/preload/index.ts`.
- All `ipcMain.handle` inputs (`preferences.update`) MUST be validated against allowlisted enum values (`ThemeId`, `LocaleId`, `ViewId`) and numeric bounds before writing to SQLite.
- Zero secrets, API keys, or external network requests exist in Phase 2.

---

## 6. Verification & Acceptance Criteria
- [ ] `npm run typecheck` passes with zero TypeScript errors (`strict: true`).
- [ ] `npm run test:unit` (Vitest) passes: `en`/`cs` dictionary parity, theme token mapping for all 3 themes, and SQLite preferences persistence.
- [ ] `npm run test:e2e` (Playwright `_electron`) passes: app launches cleanly, navigates all 6 views, switches all 3 themes, switches `EN` ↔ `CS`, and persists state across reload.
- [ ] Visual parity verified against `design/mockups/01–06` with zero console errors.
- [ ] UAT checklist (`docs/qa/UAT_PHASE_2.md`) signed off before tagging `v0.1.0`.
