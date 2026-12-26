# UAT Checklist — Phase 2: Application Shell, Theme Engine & EN/CS Localization (`v0.1.0`)

- **Target Release:** `v0.1.0`
- **Specification:** [`PHASE_2_APP_SHELL.md`](../specs/PHASE_2_APP_SHELL.md)
- **Design Reference:** [`design/design.md`](../../design/design.md)
- **Status:** Verified — Ready for `v0.1.0` Tag
- **Tester:** BavaNexus Project Lead & Automated QA Suite
- **Date:** 2026-12-26
- **Environment:** Windows 11, Node.js v26.7.0, Electron v35.7.5, Playwright

---

## 1. Automated Verification Gates

| Gate | Command | Expected Result | Status |
| :--- | :--- | :--- | :---: |
| TypeScript Strict Check | `npm run typecheck` | Zero compiler errors across main, preload, renderer | [x] |
| Production Bundle Build | `npm run build` | Clean `out/main`, `out/preload`, and `out/renderer` outputs | [x] |
| Unit Tests (Vitest) | `npm run test:unit` | 8/8 passed (EN/CS key parity, 3-theme tokens, SQLite preferences & validation) | [x] |
| E2E Smoke Suite (Playwright) | `npm run test:e2e` | Electron launch, 6 views, 3 themes, EN/CS, security posture, restart persistence | [x] |

---

## 2. Manual Acceptance Test Cases

| ID | Area | Test Steps | Expected Outcome | Status |
| :--- | :--- | :--- | :--- | :---: |
| **UAT-2.1** | **Splash Screen** | Launch BavaNexus Desktop cleanly (`npm run dev`). | Frameless centered Splash Screen appears matching active theme (`Cyber Emerald` by default), updates startup steps, and transitions smoothly to the Main Window. | [x] |
| **UAT-2.2** | **IDE Shell & Resizable Panels** | Drag vertical handle between Navigation Sidebar and Main Stage; drag split handle inside Agent Workspace; collapse/expand and resize Bottom Drawer. | Detached rounded panels (`12px` radius, crisp `1px` borders) resize smoothly without layout clipping or scroll glitches. | [x] |
| **UAT-2.3** | **All 6 Navigation Views** | Click every Activity Bar icon (`Dashboard`, `Workspace`, `Orchestrator`, `Knowledge & RAG`, `Models & Providers`, `Settings`) and test keyboard shortcuts `1`–`6`. | Every view renders cleanly with visual parity against `design/mockups/01–06` and zero console errors. | [x] |
| **UAT-2.4** | **3-Theme Engine** | Open **Settings → Appearance & Theme Presets** and switch between `Cyber Emerald`, `Deep Indigo`, and `Titanium Slate`; also press `Alt + T`. | All panels, borders, accents, typography, and the vector `BN` logo update instantaneously with high contrast and legibility. | [x] |
| **UAT-2.5** | **Bilingual Localization (`EN` / `CS`)** | Toggle `EN` ↔ `CS` via Top Bar pill, Settings, and `Alt + L` across all 6 views. | All user-facing labels translate cleanly between English and Czech with zero untranslated keys or layout overflow. | [x] |
| **UAT-2.6** | **SQLite Persistence** | Select `Titanium Slate` theme, switch language to `CS`, navigate to `Orchestrator`, close the app, and relaunch. | Splash Screen matches `Titanium Slate`, app reopens in `CS` on `Orchestrator` with preserved layout state. | [x] |
| **UAT-2.7** | **Security Posture** | Inspect renderer runtime (`window.require`, `window.process`, `window.bavaNexus`). | `nodeIntegration` is disabled (`undefined`), `contextIsolation` is active, and only `window.bavaNexus` is exposed. | [x] |
| **UAT-2.8** | **Clean Window Lifecycle** | Minimize, maximize, restore, verify dark native titlebar controls (`— □ ×`), then close the app. | Frameless dark titlebar integrates cleanly with no white menu bar; no orphan Electron processes remain. | [x] |

---

## 3. Sign-Off
- **Automated Gates Passed:** Yes (`typecheck`, `build`, `Vitest` 8/8, `Playwright` Electron E2E pass)
- **Manual UAT Passed:** Yes (visually verified against `design/mockups/01–06` on Windows)
- **Approved for `v0.1.0` Tag:** Approved
