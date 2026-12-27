# UAT Checklist — Phase 4: Model Provider Gateway (`v0.3.0`)

- **Target Release:** `v0.3.0`
- **Specification:** [`PHASE_4_MODEL_PROVIDER_GATEWAY.md`](../specs/PHASE_4_MODEL_PROVIDER_GATEWAY.md)
- **Architecture Reference:** [`docs/architecture/OVERVIEW.md`](../architecture/OVERVIEW.md)
- **Status:** Verified — Post-Audit Remediation Complete (`v0.3.1`)
- **Tester:** BavaNexus Project Lead, Independent Auditor (Terra 6.1 Codex) & Automated QA Suite
- **Date:** 2026-12-27
- **Environment:** Windows 11, Node.js v26.7.0, Electron v35.7.5, Vitest, Playwright (`--disable-gpu`)

---

## 1. Automated Verification Gates

| Gate | Command | Expected Result | Status |
| :--- | :--- | :--- | :---: |
| TypeScript Strict Check | `npm run typecheck` | Zero compiler errors across main, preload, renderer | [x] |
| Production Bundle Build | `npm run build` | Clean `out/main`, `out/preload`, and `out/renderer` outputs | [x] |
| Unit Tests (Vitest) | `npm run test:unit` | 26/26 passed across 8 suites (including URL hardening, per-agent `isSandbox`, cost telemetry, `SecretStore`, `ModelProviderGateway`, `General Chat`) | [x] |
| E2E Suite (Playwright) | `npm run test:e2e` | 4/4 suites passed (Phase 2/3.5 smoke, Phase 3 Sandbox/Approval/Traversal, Phase 4 Providers + Agent Assignment persistence, Phase 4.5 General Chat) | [x] |

---

## 2. Manual Acceptance Test Cases

| ID | Area | Test Steps | Expected Outcome | Status |
| :--- | :--- | :--- | :--- | :---: |
| **UAT-4.1** | **7 Provider Profiles** | Open **Models & Providers**. | All 7 cards render (`Sandbox`, `OpenAI`, `Google Gemini`, `Anthropic Claude`, `NVIDIA NIM`, `OpenRouter`, `Custom OpenAI-Compatible`) across all 3 themes and EN/CS. | [x] |
| **UAT-4.2** | **Encrypted API Key Storage** | Configure a provider API key and inspect SQLite / renderer IPC response. | Key is encrypted via Electron `safeStorage` in Main process; UI displays only masked key (`xxxx••••yyyy`); plaintext never hits SQLite or logs. | [x] |
| **UAT-4.3** | **Test Connection Health Check** | Run **Test Connection** on `Sandbox`, on an unconfigured cloud provider, and on a configured endpoint. | Sandbox returns immediate online status; unconfigured cloud provider returns clean missing-key message; errors are redacted. | [x] |
| **UAT-4.4** | **Per-Agent Model Assignment** | Reassign an agent's provider in **Per-Agent Model Assignment** and relaunch. | Assignment persists in SQLite and updates the agent's model label in `AgentManager`. | [x] |
| **UAT-4.5** | **No Silent Paid Fallback** | Assign an agent to `Custom` (unreachable localhost) while `OpenAI` is enabled. | Gateway throws `ProviderGatewayError` and never silently calls paid cloud providers. | [x] |
| **UAT-4.6** | **Help & Docs Sync** | Open **Help & Docs** (`?`) → FAQ & Project Blueprint. | FAQ reflects Phase 4 providers & `safeStorage`; Blueprint includes `PHASE_4_MODEL_PROVIDER_GATEWAY.md` and `UAT_PHASE_4.md`. | [x] |
| **UAT-4.7** | **Endpoint URL Hardening & Cost Telemetry** *(Post-Audit)* | Attempt saving `http://remote.example.com/v1`, embedded credentials, or `?api_key=...`; inspect Dashboard Estimated Cost & Models UI live note. | Insecure/secret-bearing URLs are rejected; Dashboard calculates blended session cost dynamically; UI clearly discloses Phase 5 live tool calling boundary. | [x] |

---

## 3. Sign-Off
- **Automated Gates Passed:** Yes (`typecheck`, `build`, `Vitest` 26/26, `Playwright` Electron E2E 4/4)
- **Manual UAT Passed:** Yes (verified against `PHASE_4_MODEL_PROVIDER_GATEWAY.md` and Terra 6.1 Codex audit remediation)
- **Approved for Phase 5 Transition:** Approved
