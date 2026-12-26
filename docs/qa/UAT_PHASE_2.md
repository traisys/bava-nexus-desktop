# UAT Checklist — Phase 2: Application Shell, Theme Engine & EN/CS Localization (`v0.1.0`)

- **Target Release:** `v0.1.0`
- **Specification:** [`PHASE_2_APP_SHELL.md`](../specs/PHASE_2_APP_SHELL.md)
- **Design Reference:** [`design/design.md`](../../design/design.md)
- **Status:** Pending Implementation *(authored pre-code per Spec-Driven Development)*
- **Tester:** _TBD_
- **Environment:** Windows 10/11, Electron + Node.js

---

## 1. Automated Verification Gates

| Gate | Command | Expected Result | Status |
| :--- | :--- | :--- | :---: |
| TypeScript Strict Check | `npm run typecheck` | Zero compiler errors across main, preload, renderer | [ ] |
| Unit Tests (Vitest) | `npm run test:unit` | 100% pass (including EN/CS key parity, theme tokens, SQLite preferences) | [ ] |
| E2E Smoke Suite (Playwright) | `npm run test:e2e` | All Electron smoke specs pass with zero uncaught console errors | [ ] |

---

## 2. Manual Acceptance Test Cases

| ID | Area | Test Steps | Expected Outcome | Status |
| :--- | :--- | :--- | :--- | :---: |
| **UAT-2.1** | **Splash Screen** | Launch BavaNexus Desktop cleanly. | Frameless centered Splash Screen appears matching active theme (`Cyber Emerald` by default), updates startup steps, and transitions smoothly to the Main Window. | [ ] |
| **UAT-2.2** | **IDE Shell & Resizable Panels** | Drag vertical handle between Navigation Sidebar and Main Stage; drag split handle inside Agent Workspace; collapse/expand and resize Bottom Drawer. | Detached rounded panels (`12px` radius, crisp `1px` borders) resize smoothly without layout clipping or scroll glitches. | [ ] |
| **UAT-2.3** | **All 6 Navigation Views** | Click every Activity Bar icon (`Dashboard`, `Workspace`, `Orchestrator`, `Knowledge & RAG`, `Models & Providers`, `Settings`) and test keyboard shortcuts `1`–`6`. | Every view renders cleanly with visual parity against `design/mockups/01–06` and zero console errors. | [ ] |
| **UAT-2.4** | **3-Theme Engine** | Open **Settings → Appearance & Theme Presets** and switch between `Cyber Emerald`, `Deep Indigo`, and `Titanium Slate`; also press `Alt + T`. | All panels, borders, accents, typography, and the vector `BN` logo update instantaneously with high contrast and legibility. | [ ] |
| **UAT-2.5** | **Bilingual Localization (`EN` / `CS`)** | Toggle `EN` ↔ `CS` via Top Bar pill, Settings, and `Alt + L` across all 6 views. | All user-facing labels translate cleanly between English and Czech with zero untranslated keys or layout overflow. | [ ] |
| **UAT-2.6** | **SQLite Persistence** | Select `Titanium Slate` theme, switch language to `CS`, navigate to `Orchestrator`, close the app, and relaunch. | Splash Screen matches `Titanium Slate`, app reopens in `CS` on `Orchestrator` with preserved layout state. | [ ] |
| **UAT-2.7** | **Security Posture** | Inspect renderer DevTools console (`window.require`, `process.versions.node`). | `nodeIntegration` is disabled (`undefined`), `contextIsolation` is active, and only `window.bavaNexus` is exposed. | [ ] |
| **UAT-2.8** | **Clean Window Lifecycle** | Minimize, maximize, restore, resize to `1280×720` and `1920×1080`, then close the app. | No orphan Electron processes remain in Task Manager; layout stays responsive at both resolutions. | [ ] |

---

## 3. Sign-Off
- **Automated Gates Passed:** _Pending_
- **Manual UAT Passed:** _Pending_
- **Approved for `v0.1.0` Tag:** _Pending_
