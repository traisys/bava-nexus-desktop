# Phase 4 Specification — Model Provider Gateway

- **Phase:** Phase 4 (`v0.3.0`)
- **Status:** Approved
- **Owner:** BavaNexus Engineering
- **Related Roadmap:** [`ROADMAP.md`](../../ROADMAP.md)
- **Related ADRs:** [`0001-tech-stack-and-modular-architecture.md`](../adr/0001-tech-stack-and-modular-architecture.md)

---

## 1. Objective
Connect real cloud and local LLM providers behind a unified, secure **Model Provider Gateway** in the Electron Main process while preserving out-of-the-box **Sandbox Mode** (`$0.00` spend, zero API keys required) and enforcing strict credential encryption and **No Silent Paid Fallback** guardrails.

---

## 2. Scope

### In Scope
- Unified `ModelProviderGateway` supporting **7 provider profiles** (backed by 4 clean adapters):
  1. **Sandbox Mode** (`sandbox`) — offline deterministic simulation (default)
  2. **OpenAI** (`openai`) — official OpenAI Chat Completions API
  3. **Google Gemini** (`gemini`) — official Gemini `generateContent` REST API
  4. **Anthropic Claude** (`claude`) — official Anthropic Messages API
  5. **NVIDIA NIM** (`nvidia`) — OpenAI-compatible endpoint (`https://integrate.api.nvidia.com/v1`)
  6. **OpenRouter** (`openrouter`) — OpenAI-compatible aggregator (`https://openrouter.ai/api/v1`)
  7. **Custom OpenAI-Compatible** (`custom`) — Ollama (`http://localhost:11434/v1`), LM Studio, vLLM, or any user-supplied base URL
- Main-process `SecretStore` using Electron `safeStorage` (`encryptString` / `decryptString`) — API keys never leave the Main process in plaintext and are never stored in plaintext in SQLite, JSON, logs, or `localStorage`
- SQLite persistence for provider configurations (enabled flag, selected model, base URL, encrypted key blob, per-agent provider/model assignments)
- Real **Test Connection** health check returning status (`ok` / `error`), latency in ms, and redacted diagnostic message
- Live **Models & Providers** UI view: configure keys/endpoints/models, clear keys, run Test Connection, and assign provider + model per agent (`coding`, `workspace`, `knowledge`, `research`)
- Strict **No Silent Paid Fallback** policy: if an agent is assigned to Sandbox or a local/custom provider and that provider fails or is misconfigured, execution surfaces a clear error and never silently falls back to a paid cloud API
- Incremental **Help & Docs** update covering provider setup, `safeStorage` encryption, NVIDIA NIM, OpenRouter, and local Ollama configuration
- Unit tests (`Vitest`), Playwright Electron E2E tests, and `docs/qa/UAT_PHASE_4.md`

### Out of Scope (Explicitly Deferred)
- Standalone **General Chat** view with prompt library (planned for Phase 4.5 immediately following Phase 4)
- Live streaming token-by-token SSE rendering inside the dialogue box (standard request/response with step telemetry in Phase 4)
- Local RAG embeddings & vector search (Phase 6)

---

## 3. Functional Requirements
1. **FR-1 (Provider Registry & Persistence):** All 7 provider definitions persist their non-secret settings (`enabled`, `model`, `baseUrl`) and per-agent assignments in SQLite across application restarts.
2. **FR-2 (Encrypted Credential Storage):** Saving an API key encrypts it via `safeStorage` in the Main process and persists only the encrypted payload. Renderer receives only `{ hasApiKey: boolean, maskedKey: string | null }`.
3. **FR-3 (Health Check / Test Connection):** Clicking **Test Connection** invokes a Main-process IPC handler that validates connectivity against the provider (or returns immediate offline OK for Sandbox) and reports latency and redacted diagnostics.
4. **FR-4 (Per-Agent Routing):** `AgentManager` routes each agent's `planNextStep` through `ModelProviderGateway` using that agent's assigned `{ providerId, model }`.
5. **FR-5 (No Silent Paid Fallback):** If an agent is assigned to `sandbox` or a `custom`/local endpoint and the request fails, the gateway throws a typed provider error and never silently reroutes to `openai`, `gemini`, `claude`, `nvidia`, or `openrouter`.
6. **FR-6 (Secret Redaction):** All provider error messages, HTTP headers, and emitted `AgentLogEntry` records pass through `redactSecrets()` before reaching logs or UI.

---

## 4. Architecture & Interfaces
- **Affected Modules:**
  - `src/shared/providerTypes.ts` — typed `ProviderId`, `ProviderConfigView`, `ProviderConfigPatch`, `AgentModelAssignment`, `ProviderConnectionResult`
  - `src/shared/ipc.ts` & `src/shared/types.ts` — typed `PROVIDERS_*` IPC channels and `window.bavaNexus.providers` API
  - `src/main/domain/security/secretStore.ts` — Electron `safeStorage` wrapper with testable interface
  - `src/main/storage/providersRepo.ts` — SQLite persistence for provider configs, encrypted secrets, and agent model assignments
  - `src/main/domain/providers/adapters/` — `openAiCompatibleAdapter.ts`, `geminiAdapter.ts`, `anthropicAdapter.ts`
  - `src/main/domain/providers/modelProviderGateway.ts` — unified gateway implementing `ModelProvider`, health checks, and fallback guardrails
  - `src/main/domain/agent-manager/agentManager.ts` — integrates `ModelProviderGateway` per agent
  - `src/renderer/views/ModelsProvidersView.tsx` — interactive configuration cards, modal/inline editor, `Test Connection`, and per-agent assignment table
  - `src/renderer/i18n/en.ts` & `src/renderer/i18n/cs.ts` — 100% key parity for all new `providers.*` and updated `help.*` keys
- **IPC Channels (`src/shared/ipc.ts`):**
  - `bavanexus:providers:list` — returns `ProviderConfigView[]` (never plaintext keys)
  - `bavanexus:providers:update` — validates & persists config patch + optional API key (encrypted)
  - `bavanexus:providers:clearKey` — deletes stored encrypted key for a provider
  - `bavanexus:providers:testConnection` — runs health check and returns `ProviderConnectionResult`
  - `bavanexus:providers:getAssignments` — returns `AgentModelAssignment[]`
  - `bavanexus:providers:setAssignment` — assigns `{ agentId, providerId, model }`

---

## 5. Security & Guardrails
- Plaintext API keys are strictly confined to the Main process during `update` and active HTTP calls; they are never persisted unencrypted, never returned over IPC, and never logged.
- `redactSecrets()` covers OpenAI (`sk-*`), Anthropic (`sk-ant-*`), Gemini (`AIza*`), NVIDIA (`nvapi-*`), OpenRouter (`sk-or-v1-*`), GitHub tokens, and `Bearer` headers.
- Explicit **No Silent Paid Fallback** check enforced inside `ModelProviderGateway` and verified by unit tests.
- All external HTTP requests enforce the active `AbortSignal` and `AgentCore` step/run timeouts.

---

## 6. Verification & Acceptance Criteria
- [ ] TypeScript strict check passes (`npm run typecheck`)
- [ ] Production build succeeds (`npm run build`)
- [ ] Unit tests (`Vitest`) pass for `SecretStore`, `ProvidersRepository`, `ModelProviderGateway` adapters, `No Silent Paid Fallback`, and secret redaction
- [ ] Playwright Electron E2E tests pass for `Models & Providers` configuration, `Test Connection`, per-agent assignment persistence, and Sandbox Mode safety
- [ ] Built-in **Help & Docs** updated with Phase 4 provider setup & `safeStorage` guidance
- [ ] Bilingual UI (`EN` / `CS`) and all 3 themes verified
- [ ] UAT checklist completed in `docs/qa/UAT_PHASE_4.md`
