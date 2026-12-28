import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  AgentOrchestrator,
  createAgentManagerRunner,
  validateStageGraph,
  type OrchestratorAgentRunner
} from '../../src/main/domain/orchestrator/agentOrchestrator';
import { AgentManager } from '../../src/main/domain/agent-manager/agentManager';
import { SandboxProvider } from '../../src/main/domain/providers/sandboxProvider';
import { RagEngine } from '../../src/main/domain/rag/ragEngine';
import { BavaDatabase } from '../../src/main/storage/database';
import { OrchestratorRepository } from '../../src/main/storage/orchestratorRepo';
import { RagRepository } from '../../src/main/storage/ragRepo';

describe('Phase 7 — Multi-Agent Orchestrator Engine & SQLite Persistence', () => {
  it('executes sequential pipeline with structured artifact handoffs and persists across SQLite restart', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bavanexus-p7-seq-'));
    const dbPath = path.join(tmpDir, 'orch.db');
    const seenPrompts: Record<string, string> = {};

    const mockRunner: OrchestratorAgentRunner = {
      async runStage(agentId, prompt) {
        seenPrompts[agentId] = prompt;
        return {
          ok: true,
          outputText: `Output from ${agentId}: verified for goal`,
          tokensUsed: 150
        };
      },
      stopAgent() {}
    };

    try {
      const db1 = await BavaDatabase.open(dbPath);
      const repo1 = new OrchestratorRepository(db1);
      const orch = new AgentOrchestrator(repo1, mockRunner);

      const started = orch.startRun('research_to_code', 'Build secure auth module');
      const finished = await orch.waitForRun(started.id);

      expect(finished).not.toBeNull();
      expect(finished?.status).toBe('completed');
      expect(finished?.totalTokens).toBe(450);
      expect(finished?.stages.every((s) => s.status === 'completed')).toBe(true);

      // Verify artifact handoff propagation
      expect(seenPrompts.coding).toContain('research_brief.md');
      expect(seenPrompts.coding).toContain('Output from research');
      expect(seenPrompts.workspace).toContain('implementation_output.md');
      expect(seenPrompts.workspace).toContain('Output from coding');
      db1.close();

      // Reopen SQLite file and verify run history persisted
      const db2 = await BavaDatabase.open(dbPath);
      const repo2 = new OrchestratorRepository(db2);
      const reloaded = repo2.getRun(started.id);
      expect(reloaded?.status).toBe('completed');
      expect(reloaded?.goal).toBe('Build secure auth module');
      expect(reloaded?.stages.length).toBe(3);
      db2.close();
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('executes independent DAG stages in parallel and merges both artifacts downstream', async () => {
    const db = await BavaDatabase.open(null);
    const repo = new OrchestratorRepository(db);

    let activeCount = 0;
    let maxConcurrency = 0;
    let codingPrompt = '';

    const parallelRunner: OrchestratorAgentRunner = {
      async runStage(agentId, prompt) {
        activeCount += 1;
        maxConcurrency = Math.max(maxConcurrency, activeCount);
        if (agentId === 'coding') {
          codingPrompt = prompt;
        }
        await new Promise((r) => setTimeout(r, 40));
        activeCount -= 1;
        return {
          ok: true,
          outputText: `Artifact payload from ${agentId}`,
          tokensUsed: 100
        };
      },
      stopAgent() {}
    };

    const orch = new AgentOrchestrator(repo, parallelRunner);
    const run = orch.startRun('rag_parallel_synthesis', 'Design local vector cache');
    const finalRun = await orch.waitForRun(run.id);

    expect(finalRun?.status).toBe('completed');
    expect(maxConcurrency).toBe(2);
    expect(codingPrompt).toContain('rag_citations.md');
    expect(codingPrompt).toContain('architecture_brief.md');
    expect(codingPrompt).toContain('Artifact payload from knowledge');
    expect(codingPrompt).toContain('Artifact payload from research');
    db.close();
  });

  it('retries a transiently failing stage and succeeds on the second attempt', async () => {
    const db = await BavaDatabase.open(null);
    const repo = new OrchestratorRepository(db);

    let researchCalls = 0;
    const flakyRunner: OrchestratorAgentRunner = {
      async runStage(agentId) {
        if (agentId === 'research') {
          researchCalls += 1;
          if (researchCalls === 1) {
            return { ok: false, outputText: '', tokensUsed: 20, error: 'Transient 429 rate limit' };
          }
        }
        return { ok: true, outputText: `Clean output from ${agentId}`, tokensUsed: 80 };
      },
      stopAgent() {}
    };

    const orch = new AgentOrchestrator(repo, flakyRunner);
    const started = orch.startRun('research_to_code', 'Retry resilience test');
    const finished = await orch.waitForRun(started.id);

    expect(finished?.status).toBe('completed');
    const researchStage = finished?.stages.find((s) => s.id === 'research');
    expect(researchStage?.attempts).toBe(2);
    expect(researchStage?.status).toBe('completed');
    db.close();
  });

  it('cancels an active pipeline via Stop / Kill and prevents downstream stages from running', async () => {
    const db = await BavaDatabase.open(null);
    const repo = new OrchestratorRepository(db);

    const startedAgents: string[] = [];
    const stoppedAgents: string[] = [];

    const slowRunner: OrchestratorAgentRunner = {
      async runStage(agentId, _prompt, signal) {
        startedAgents.push(agentId);
        await new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, 2000);
          signal.addEventListener(
            'abort',
            () => {
              clearTimeout(timer);
              resolve();
            },
            { once: true }
          );
        });
        return {
          ok: !signal.aborted,
          outputText: '',
          tokensUsed: 10,
          error: signal.aborted ? 'Cancelled' : undefined
        };
      },
      stopAgent(agentId) {
        stoppedAgents.push(agentId);
      }
    };

    const orch = new AgentOrchestrator(repo, slowRunner);
    const run = orch.startRun('research_to_code', 'Cancellable pipeline');

    await new Promise((r) => setTimeout(r, 30));
    orch.cancelRun(run.id);
    const finalRun = await orch.waitForRun(run.id);

    expect(finalRun?.status).toBe('cancelled');
    expect(startedAgents).toEqual(['research']);
    expect(stoppedAgents).toContain('research');
    expect(finalRun?.stages.find((s) => s.id === 'coding')?.status).toBe('cancelled');
    expect(finalRun?.stages.find((s) => s.id === 'workspace')?.status).toBe('cancelled');
    db.close();
  });

  it('rejects cyclic dependency graphs before execution', () => {
    expect(() =>
      validateStageGraph([
        {
          id: 'a',
          title: 'A',
          description: 'A',
          agentId: 'research',
          dependsOn: ['b'],
          outputArtifactName: 'a.md',
          promptTemplate: '{{goal}}'
        },
        {
          id: 'b',
          title: 'B',
          description: 'B',
          agentId: 'coding',
          dependsOn: ['a'],
          outputArtifactName: 'b.md',
          promptTemplate: '{{goal}}'
        }
      ])
    ).toThrow(/cycle/i);
  });

  it('runs rag_parallel_synthesis end-to-end through real AgentManager, SandboxProvider, and RagEngine', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bavanexus-p7-e2e-int-'));
    try {
      const db = await BavaDatabase.open(path.join(tmpDir, 'int.db'));
      const ragEngine = new RagEngine(new RagRepository(db));
      ragEngine.listCollections();

      const agentManager = new AgentManager({
        workspaceRoot: path.join(tmpDir, 'workspaces'),
        provider: new SandboxProvider(5),
        ragEngine
      });

      const orch = new AgentOrchestrator(
        new OrchestratorRepository(db),
        createAgentManagerRunner(agentManager)
      );

      const started = orch.startRun('rag_parallel_synthesis', 'Verify SandboxGuard security rules');
      const finished = await orch.waitForRun(started.id);

      expect(finished?.status).toBe('completed');
      expect(finished?.stages.every((s) => s.status === 'completed')).toBe(true);
      expect(finished?.stages.find((s) => s.id === 'knowledge')?.outputContent).toContain(
        'Local RAG Evidence'
      );
      expect(finished?.stages.find((s) => s.id === 'coding')?.outputContent).toContain(
        'Implementation & Patch Plan'
      );
      db.close();
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
