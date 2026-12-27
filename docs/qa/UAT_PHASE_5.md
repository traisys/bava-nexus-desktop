# UAT Checklist — Phase 5: Specialized Agents & Tool System (`v0.4.0`)

- **Target Release:** `v0.4.0`
- **Specification:** [`PHASE_5_SPECIALIZED_AGENTS_TOOLS.md`](../specs/PHASE_5_SPECIALIZED_AGENTS_TOOLS.md)
- **Architecture Reference:** [`docs/architecture/OVERVIEW.md`](../architecture/OVERVIEW.md)
- **Status:** Verified — Ready for `v0.4.0` Tag & Live Coding Agent Testing
- **Tester:** BavaNexus Project Lead & Automated QA Suite
- **Date:** 2026-12-27
- **Environment:** Windows 11, Node.js v26.7.0, Electron v35.7.5, Vitest, Playwright (`--disable-gpu`)

---

## 1. Automated Verification Gates

| Gate | Command | Expected Result | Status |
| :--- | :--- | :--- | :---: |
| TypeScript Strict Check | `npm run typecheck` | Zero compiler errors across main, preload, renderer | [x] |
| Production Bundle Build | `npm run build` | Clean `out/main`, `out/preload`, and `out/renderer` outputs | [x] |
| Unit Tests (Vitest) | `npm run test:unit` | 31/31 passed across 9 suites (`Phase 5 Tools`, `WorkspaceWriteLock`, 3-tier `PermissionMode`, Gemini `functionCall`, `ModelProviderGateway`, `General Chat`, `AgentCore`, `SandboxGuard`, `Help & Docs`, i18n, theme, SQLite) | [x] |
| E2E Suite (Playwright) | `npm run test:e2e` | 5/5 suites passed (including live file editing/saving, real PowerShell command execution, and `PermissionMode` persistence) | [x] |

---

## 2. Manual Acceptance Test Cases

| ID | Area | Test Steps | Expected Outcome | Status |
| :--- | :--- | :--- | :--- | :---: |
| **UAT-5.1** | **Zero Mockups in Agent Workspace** | Mount an empty folder (`WebTest`) and inspect Project Files, Center Editor, and Bottom PowerShell. | Left panel shows empty folder state; center shows clean empty canvas; bottom PowerShell displays real `PS <workspaceRoot>>` path. | [x] |
| **UAT-5.2** | **Live File Editor & Auto-Refresh** | Edit a file in the center editor and click **Save**; relaunch app. | Changes write to disk and persist across restarts; files created by Coding Agent appear automatically in Project Files. | [x] |
| **UAT-5.3** | **Real PowerShell Execution** | Run a command in `BottomDrawer` PowerShell input or approve a `run_shell` tool call in live mode. | Command executes inside the mounted workspace directory with redacted output streamed into the console. | [x] |
| **UAT-5.4** | **3-Tier Access Policy** | Switch between `Strict`, `Auto-Edit`, and `Full Auto` in Agent Workspace or Settings. | Policy updates live on `AgentManager` and persists in SQLite; `SandboxGuard` path boundaries remain enforced in all modes. | [x] |
| **UAT-5.5** | **Live Gemini Tool Calling** | Assign `Google Gemini` inline in Coding Agent chat and request a multi-file web project in an empty folder. | Gemini invokes `write_file` / `list_dir` / `run_shell` iteratively (up to 20 steps) and produces real working files on disk. | [x] |

---

## 3. Sign-Off
- **Automated Gates Passed:** Yes (`typecheck`, `build`, `Vitest` 31/31, `Playwright` Electron E2E 5/5)
- **Approved for `v0.4.0` Tag & Live Testing:** Approved
