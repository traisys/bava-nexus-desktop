# Phase 7 Specification — Multi-Agent Orchestrator (`v0.6.0`)

## 1. Objective
Coordinate multi-step workflows across specialized BavaNexus agents (`Research`, `Knowledge`, `Workspace`, `Coding`) using a dependency-aware task graph (`DAG`), structured Markdown/JSON artifact handoffs, automatic retries, live status streaming, and cooperative `Stop / Kill` cancellation.

## 2. Scope & Deliverables
1. **Shared Contracts (`src/shared/orchestratorTypes.ts`):**
   - Typed pipeline templates, stage definitions, stage run states (`queued`, `running`, `completed`, `failed`, `cancelled`), run snapshots, and artifact handoff payloads.
2. **SQLite Persistence (`src/main/storage/orchestratorRepo.ts` & `database.ts`):**
   - `orchestrator_runs` table storing full pipeline run history and stage artifacts atomically.
3. **Orchestrator Engine (`src/main/domain/orchestrator/agentOrchestrator.ts`):**
   - DAG scheduler executing independent stages in parallel and dependent stages sequentially once upstream dependencies succeed.
   - Structured artifact handoff injecting upstream outputs into downstream agent prompts.
   - Configurable retry budget per stage and immediate `Stop / Kill` cancellation propagating to active agents.
   - Pluggable `OrchestratorAgentRunner` interface decoupled from `AgentManager` internals.
4. **IPC & Live UI (Slices 7.2 – 7.4):**
   - Typed preload bridge (`window.bavaNexus.orchestrator.*`), live `OrchestratorView` with stage graph, artifact inspector (Markdown + JSON), run history, built-in Help & Docs update, and Playwright E2E coverage.

## 3. Built-in Pipeline Templates
- **`research_to_code`** (Sequential): `Research Agent` → `Coding Agent` → `Workspace Agent`
- **`rag_parallel_synthesis`** (Parallel fan-out + fan-in): `Knowledge Agent` ∥ `Research Agent` → `Coding Agent`

## 4. Security & Reliability Guardrails
- Every stage executes inside its assigned agent's isolated workspace and respects active `PermissionMode`, `WorkspaceWriteLock`, and `No Silent Paid Fallback`.
- Cycle detection / invalid dependency graphs are rejected before execution.
- Cancellation immediately stops active agents and prevents downstream stages from starting.
- All runs persist atomically in SQLite without leaking secrets.

## 5. Verification Plan
- **Unit / Integration Tests (`tests/unit/orchestrator.test.ts`):**
  - Sequential artifact handoff (`Research → Coding → Workspace`)
  - Parallel DAG execution (`Knowledge ∥ Research → Coding`) verifying true concurrency
  - Retry recovery on transient stage failure
  - Immediate `Stop / Kill` cancellation preventing downstream stage execution
  - SQLite persistence and reload across database instances
- **E2E (Slice 7.4):** Playwright Electron test verifying live pipeline run, artifact inspection, and persistence across restart.
