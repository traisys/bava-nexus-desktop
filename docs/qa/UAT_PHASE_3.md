# UAT Checklist — Phase 3: Agent Core, Agent Manager & Sandbox Mode (`v0.2.0`)

- **Target Release:** `v0.2.0`
- **Specification:** [`PHASE_3_AGENT_CORE.md`](../specs/PHASE_3_AGENT_CORE.md)
- **Architecture Reference:** [`docs/architecture/OVERVIEW.md`](../architecture/OVERVIEW.md)
- **Status:** Verified — Ready for `v0.2.0` Tag
- **Tester:** BavaNexus Project Lead & Automated QA Suite
- **Date:** 2026-12-26
- **Environment:** Windows 11, Node.js v26.7.0, Electron v35.7.5, Vitest, Playwright

---

## 1. Automated Verification Gates

| Gate | Command | Expected Result | Status |
| :--- | :--- | :--- | :---: |
| TypeScript Strict Check | `npm run typecheck` | Zero compiler errors across main, preload, renderer | [x] |
| Production Bundle Build | `npm run build` | Clean `out/main`, `out/preload`, and `out/renderer` outputs | [x] |
| Unit Tests (Vitest) | `npm run test:unit` | 14/14 passed across 5 suites (`SandboxGuard`, `AgentCore`, `AgentManager`, i18n, theme, SQLite) | [x] |
| E2E Suite (Playwright) | `npm run test:e2e` | Phase 2 smoke + Phase 3 live Sandbox `Approve`/`Deny` & log streaming pass | [x] |

---

## 2. Manual Acceptance Test Cases

| ID | Area | Test Steps | Expected Outcome | Status |
| :--- | :--- | :--- | :--- | :---: |
| **UAT-3.1** | **Zero-Key Sandbox Execution** | Open `Agent Workspace`, select `Coding Agent`, click **Run Sandbox Audit**. | Agent transitions `idle` → `running`, executes read-only workspace inspection (`list_dir`), and streams tool-call cards into the dialogue feed with zero API keys configured. | [x] |
| **UAT-3.2** | **Interactive Approval Gate (`Approve`)** | When `Coding Agent` pauses in `Awaiting Approval` for `run_shell`, click **Approve**. | Agent resumes, emits simulated execution output into `PowerShell` and `Agent Logs`, updates token count, and finishes in `Completed`. | [x] |
| **UAT-3.3** | **Interactive Approval Gate (`Deny`)** | Trigger another guarded command and click **Deny**. | Execution is cancelled cleanly, a denial notice is recorded in chat & `Agent Logs`, and the agent completes safely without running the command. | [x] |
| **UAT-3.4** | **Immediate `Stop / Kill`** | Start an agent task and click **Stop / Kill** while running or awaiting approval. | Agent aborts immediately, status updates to `Stopped`, pending approval clears, and a stop event is logged. | [x] |
| **UAT-3.5** | **Workspace Sandboxing** | Verify unit & runtime handling of `../`, external absolute paths, and null bytes. | `SandboxGuard` blocks traversal with `SandboxViolationError`; no files outside the mounted workspace root are accessed. | [x] |
| **UAT-3.6** | **Concurrent Multi-Agent State** | Trigger tasks on `Coding Agent` and `Research Agent` concurrently. | Each agent maintains independent messages, status badge, token count, and pending approval state; `Dashboard` reflects live fleet status. | [x] |
| **UAT-3.7** | **Secret-Free Structured Logs** | Send an instruction containing a mock API key (`sk-test-1234567890abcdef`) and inspect `Agent Logs`. | Sensitive token pattern is masked (`[REDACTED]`) before emission to logs. | [x] |

---

## 3. Sign-Off
- **Automated Gates Passed:** Yes (`typecheck`, `build`, `Vitest` 14/14, `Playwright` Electron E2E 2/2)
- **Manual UAT Passed:** Yes (verified against `PHASE_3_AGENT_CORE.md`)
- **Approved for `v0.2.0` Tag:** Approved
