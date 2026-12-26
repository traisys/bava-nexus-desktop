# Phase 3 Specification — Agent Core, Agent Manager, Workspace Sandboxing & Sandbox Mode

- **Phase:** Phase 3 (`v0.2.0`)
- **Status:** Approved
- **Owner:** BavaNexus Engineering
- **Related Roadmap:** [`ROADMAP.md`](../../ROADMAP.md)
- **Related ADRs:** [`0001-tech-stack-and-modular-architecture.md`](../adr/0001-tech-stack-and-modular-architecture.md)
- **Architecture Reference:** [`docs/architecture/OVERVIEW.md`](../architecture/OVERVIEW.md)

---

## 1. Objective
Deliver the universal multi-agent execution engine inside the Electron Main process — `Agent Core`, `Agent Manager`, `WorkspaceManager`, `SandboxGuard`, typed `ToolSystem`, secret-redacted telemetry, and a built-in zero-key **Sandbox Provider** — connected live to the desktop UI so any user can run concurrent agents, inspect real tool calls, and test interactive `Approve` / `Deny` and `Stop / Kill` guardrails without API keys.

---

## 2. Scope

### In Scope
- **Domain Modules (`src/main/domain/`):**
  - `security/sandboxGuard.ts` — canonical path resolution, strict workspace root enforcement, path traversal rejection, and secret redaction for logs.
  - `workspace/workspaceManager.ts` — isolated workspace root management per agent (defaulting to a safe local sandbox workspace directory).
  - `tools/toolSystem.ts` — typed, schema-validated tool registry (`list_dir`, `read_file`, `write_file`, `run_shell`) with explicit risk tiers (`read-only`, `write`, `exec`).
  - `providers/sandboxProvider.ts` — deterministic, zero-key LLM simulator that plans realistic multi-step actions, invokes read-only tools, and triggers guarded `run_shell` approval gates.
  - `agent-core/agentCore.ts` — universal agent execution loop with state machine, step limits, cancellation (`AbortController`), and interactive `awaiting_approval` pause/resume.
  - `agent-manager/agentManager.ts` — manages multiple independent concurrent agent instances (`Coding`, `Workspace`, `Knowledge`, `Research`), emits real-time state/message/log events.
- **Typed IPC & Preload Bridge:**
  - `window.bavaNexus.agents` (`list`, `sendInstruction`, `approve`, `deny`, `stop`, `getLogs`, `clearLogs`, `onEvent`).
- **Live Desktop UI Integration:**
  - `AgentWorkspaceView`: real-time agent status cards, live chat feed, live interactive `Security Approval Card` (`Approve` / `Deny`), `Stop / Kill` button, and live `Agent Logs` / `PowerShell` output in `BottomDrawer`.
  - `DashboardView` & `TopBar`: live active-agent counter, real token/task metrics from `AgentManager`.
- **Automated Verification:**
  - Vitest unit tests (`SandboxGuard`, `ToolSystem`, `AgentCore`, `AgentManager`).
  - Playwright `_electron` E2E test verifying live Sandbox instruction → `Awaiting Approval` → `Approve` / `Deny` → live logs & completion.

### Out of Scope (Explicitly Deferred)
- Real cloud/local LLM HTTP adapters (OpenAI, Gemini, Claude, Ollama) & `safeStorage` API key management *(Phase 4)*.
- Monaco Editor and live `node-pty` interactive shell sessions *(Phase 5)*.
- Local RAG document indexing & vector search *(Phase 6)*.
- Automated multi-agent pipeline execution engine *(Phase 7)*.

---

## 3. Functional Requirements

1. **FR-1 — Agent Lifecycle State Machine:**
   - Every agent instance transitions strictly across: `idle` | `running` | `awaiting_approval` | `completed` | `stopped` | `error`.
2. **FR-2 — Workspace Sandboxing (`SandboxGuard`):**
   - Every file-system tool resolves `path.resolve(workspaceRoot, targetPath)` and rejects any path escaping `workspaceRoot` (including `..`, absolute paths outside root, or drive-letter escapes on Windows).
3. **FR-3 — Typed Tool System & Risk Classification:**
   - `list_dir` (`read-only`), `read_file` (`read-only`), `write_file` (`write`), `run_shell` (`exec`).
   - Under default guardrails, `read-only` tools auto-execute; `write` and `exec` tools pause execution and emit an `ApprovalRequest`.
4. **FR-4 — Interactive Approval Gate (`Approve` / `Deny`):**
   - When paused in `awaiting_approval`, the UI displays the pending tool name, arguments, and risk tier with `Approve` and `Deny` actions.
   - `Approve` executes the tool (in Sandbox Mode, `run_shell` returns a safe simulated verification output without spawning arbitrary destructive host processes) and resumes the loop.
   - `Deny` injects a structured denial result into the agent context and finishes the turn safely.
5. **FR-5 — Immediate `Stop / Kill` & Step Limits:**
   - Operators can immediately abort any running or paused agent via `Stop / Kill`.
   - `AgentCore` enforces a configurable `maxSteps` budget (default `8`) to prevent runaway loops.
6. **FR-6 — Concurrent Multi-Agent Execution:**
   - Multiple agents (e.g., `Coding Agent` and `Research Agent`) can run simultaneously with independent state, message histories, and cancellation tokens.
7. **FR-7 — Secret-Redacted Structured Logging:**
   - Every tool call, approval decision, and error emits a structured `AgentLogEntry` passed through `redactSecrets()` before reaching logs or the UI.

---

## 4. Architecture & Interfaces

### 4.1. Target Domain Module Layout (`src/main/domain/`)
```text
src/main/domain/
├── security/
│   └── sandboxGuard.ts        # Canonical path guard + secret redactor
├── workspace/
│   └── workspaceManager.ts    # Sandboxed workspace root & file listing
├── tools/
│   └── toolSystem.ts          # Schema-validated tools + risk tiers
├── providers/
│   ├── types.ts               # ModelProvider interface (reused in Phase 4)
│   └── sandboxProvider.ts     # Deterministic zero-key Sandbox provider
├── agent-core/
│   └── agentCore.ts           # Universal step loop, approval gate & abort
└── agent-manager/
    └── agentManager.ts        # Concurrent instance registry & event emitter
```

### 4.2. Shared Contracts (`src/shared/agentTypes.ts`)
```ts
export type AgentStatus =
  | 'idle'
  | 'running'
  | 'awaiting_approval'
  | 'completed'
  | 'stopped'
  | 'error';

export type ToolRiskTier = 'read-only' | 'write' | 'exec';

export interface PendingApproval {
  id: string;
  agentId: string;
  toolName: string;
  riskTier: ToolRiskTier;
  commandPreview: string;
  args: Record<string, unknown>;
  createdAt: string;
}

export interface AgentMessage {
  id: string;
  sender: 'operator' | 'agent' | 'system';
  senderName: string;
  timestamp: string;
  text: string;
  toolCall?: {
    toolName: string;
    riskTier: ToolRiskTier;
    status: 'executed' | 'awaiting_approval' | 'approved' | 'denied' | 'blocked';
    summary: string;
  };
}

export interface AgentLogEntry {
  id: string;
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR';
  source: string;
  agentId: string;
  message: string;
}

export interface AgentSnapshot {
  id: string;
  name: string;
  role: string;
  model: string;
  workspaceRoot: string;
  status: AgentStatus;
  tokensUsed: number;
  stepsCompleted: number;
  messages: AgentMessage[];
  pendingApproval: PendingApproval | null;
}
```

### 4.3. IPC Extensions (`window.bavaNexus.agents`)
- `list(): Promise<AgentSnapshot[]>`
- `sendInstruction(agentId: string, instruction: string): Promise<AgentSnapshot>`
- `resolveApproval(agentId: string, approvalId: string, decision: 'approve' | 'deny'): Promise<AgentSnapshot>`
- `stop(agentId: string): Promise<AgentSnapshot>`
- `getLogs(): Promise<AgentLogEntry[]>`
- `clearLogs(): Promise<void>`
- `onStateChanged(listener: (snapshot: AgentSnapshot) => void): () => void`
- `onLog(listener: (entry: AgentLogEntry) => void): () => void`

---

## 5. Security & Guardrails
- `SandboxGuard.resolveSafePath(root, relativePath)` MUST reject path traversal (`../`, absolute outside paths, null bytes) with a typed `SandboxViolationError`.
- `redactSecrets(text)` MUST mask bearer tokens, `sk-...` OpenAI keys, `AIza...` Gemini keys, and `sk-ant-...` Anthropic keys before any log emission.
- In Phase 3 Sandbox Mode, `run_shell` MUST NOT spawn unsandboxed host commands; it executes a deterministic simulated test runner after explicit user approval.
- All IPC arguments (`agentId`, `instruction`, `approvalId`, `decision`) MUST be runtime-validated in `registerIpc.ts`.

---

## 6. Verification & Acceptance Criteria
- [ ] `npm run typecheck` passes with zero errors (`strict: true`).
- [ ] `npm run test:unit` (Vitest) passes: `SandboxGuard` path traversal & secret redaction, `ToolSystem`, `AgentCore` approval/stop lifecycle, `AgentManager` concurrency.
- [ ] `npm run test:e2e` (Playwright `_electron`) passes: live instruction → `Awaiting Approval` → `Approve` / `Deny` → live logs & status transition.
- [ ] Bilingual UI (`EN` / `CS`) maintains 100% key parity for all new Phase 3 strings.
- [ ] All 3 themes remain contrast-compliant.
- [ ] UAT checklist (`docs/qa/UAT_PHASE_3.md`) signed off before tagging `v0.2.0`.
