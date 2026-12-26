# UAT Checklist — Phase 3: Agent Core, Agent Manager & Sandbox Mode (`v0.2.0`)

- **Target Release:** `v0.2.0`
- **Specification:** [`PHASE_3_AGENT_CORE.md`](../specs/PHASE_3_AGENT_CORE.md)
- **Architecture Reference:** [`docs/architecture/OVERVIEW.md`](../architecture/OVERVIEW.md)
- **Status:** Pending Implementation *(authored pre-code per Spec-Driven Development)*
- **Tester:** _TBD_
- **Environment:** Windows 11, Electron + Node.js

---

## 1. Automated Verification Gates

| Gate | Command | Expected Result | Status |
| :--- | :--- | :--- | :---: |
| TypeScript Strict Check | `npm run typecheck` | Zero compiler errors across main, preload, renderer | [ ] |
| Production Bundle Build | `npm run build` | Clean `out/main`, `out/preload`, and `out/renderer` outputs | [ ] |
| Unit Tests (Vitest) | `npm run test:unit` | 100% pass (`SandboxGuard`, `ToolSystem`, `AgentCore`, `AgentManager`, i18n, theme, SQLite) | [ ] |
| E2E Suite (Playwright) | `npm run test:e2e` | Phase 2 smoke + Phase 3 live Sandbox approval & stop flow pass | [ ] |

---

## 2. Manual Acceptance Test Cases

| ID | Area | Test Steps | Expected Outcome | Status |
| :--- | :--- | :--- | :--- | :---: |
| **UAT-3.1** | **Zero-Key Sandbox Execution** | Open `Agent Workspace`, select `Coding Agent`, send an instruction (e.g. `"Run Playwright security audit"`). | Agent transitions `idle` → `running`, executes read-only workspace inspection tools, and streams tool-call cards into the dialogue feed with zero API keys configured. | [ ] |
| **UAT-3.2** | **Interactive Approval Gate (`Approve`)** | When `Coding Agent` pauses in `Awaiting Approval` for `run_shell`, click **Approve**. | Agent resumes, emits simulated execution output into `PowerShell` and `Agent Logs`, updates token count, and finishes in `Completed`. | [ ] |
| **UAT-3.3** | **Interactive Approval Gate (`Deny`)** | Trigger another guarded command and click **Deny**. | Execution is cancelled cleanly, a denial notice is recorded in chat & `Agent Logs`, and the agent returns to `Idle` / `Completed` without running the command. | [ ] |
| **UAT-3.4** | **Immediate `Stop / Kill`** | Start an agent task and click **Stop / Kill** while running or awaiting approval. | Agent aborts immediately, status updates to `Stopped`, pending approval clears, and a stop event is logged. | [ ] |
| **UAT-3.5** | **Workspace Sandboxing** | Verify unit & runtime handling of `../` or absolute external path requests. | `SandboxGuard` blocks traversal with `SandboxViolationError`; no files outside the mounted workspace root are accessed. | [ ] |
| **UAT-3.6** | **Concurrent Multi-Agent State** | Trigger tasks on `Coding Agent` and `Research Agent` back-to-back and switch between them in the sidebar. | Each agent maintains independent messages, status badge, token count, and pending approval state; `Dashboard` and `TopBar` reflect live fleet status. | [ ] |
| **UAT-3.7** | **Secret-Free Structured Logs** | Inspect `Agent Logs` in `BottomDrawer` after sending text containing a mock API key (`sk-test-1234567890abcdef`). | Sensitive token pattern is masked (`[REDACTED]`) before emission to logs. | [ ] |

---

## 3. Sign-Off
- **Automated Gates Passed:** _Pending_
- **Manual UAT Passed:** _Pending_
- **Approved for `v0.2.0` Tag:** _Pending_
