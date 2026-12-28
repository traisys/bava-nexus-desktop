import { randomUUID } from 'crypto';
import {
  ORCHESTRATOR_TEMPLATES,
  type OrchestratorPipelineRun,
  type OrchestratorStageDefinition,
  type OrchestratorStageRun,
  type OrchestratorTemplate
} from '@shared/orchestratorTypes';
import type { AgentManager } from '../agent-manager/agentManager';
import type { OrchestratorRepository } from '../../storage/orchestratorRepo';

export interface OrchestratorStageExecResult {
  ok: boolean;
  outputText: string;
  tokensUsed: number;
  error?: string;
}

export interface OrchestratorAgentRunner {
  runStage(
    agentId: OrchestratorStageDefinition['agentId'],
    prompt: string,
    signal: AbortSignal
  ): Promise<OrchestratorStageExecResult>;
  stopAgent(agentId: OrchestratorStageDefinition['agentId']): void;
}

type RunListener = (run: OrchestratorPipelineRun) => void;

export function createAgentManagerRunner(agentManager: AgentManager): OrchestratorAgentRunner {
  return {
    async runStage(agentId, prompt, signal): Promise<OrchestratorStageExecResult> {
      if (signal.aborted) {
        return { ok: false, outputText: '', tokensUsed: 0, error: 'Cancelled before stage start' };
      }

      const beforeSnap = agentManager.getSnapshot(agentId);
      const beforeTokens = beforeSnap.tokensUsed;
      const beforeMsgCount = beforeSnap.messages.length;

      const onAbort = (): void => {
        try {
          agentManager.stopAgent(agentId);
        } catch {
          // Ignore if agent already stopped
        }
      };
      signal.addEventListener('abort', onAbort, { once: true });

      try {
        agentManager.sendInstruction(agentId, prompt);
        const finalSnap = await agentManager.waitForAgent(agentId);
        const deltaTokens = Math.max(0, finalSnap.tokensUsed - beforeTokens);
        const newMessages = finalSnap.messages.slice(beforeMsgCount);
        const agentReplies = newMessages
          .filter((m) => m.sender === 'agent')
          .map((m) => m.text.trim())
          .filter(Boolean);
        const outputText =
          agentReplies.length > 0
            ? agentReplies[agentReplies.length - 1]
            : newMessages.map((m) => m.text).join('\n').trim();

        if (signal.aborted || finalSnap.status === 'stopped') {
          return {
            ok: false,
            outputText,
            tokensUsed: deltaTokens,
            error: 'Stage cancelled by operator'
          };
        }
        if (finalSnap.status === 'error') {
          return {
            ok: false,
            outputText,
            tokensUsed: deltaTokens,
            error: outputText || 'Agent reported execution error'
          };
        }

        return {
          ok: true,
          outputText: outputText || '(stage completed with no text output)',
          tokensUsed: deltaTokens
        };
      } catch (err) {
        return {
          ok: false,
          outputText: '',
          tokensUsed: 0,
          error: err instanceof Error ? err.message : String(err)
        };
      } finally {
        signal.removeEventListener('abort', onAbort);
      }
    },

    stopAgent(agentId): void {
      try {
        agentManager.stopAgent(agentId);
      } catch {
        // Best-effort stop
      }
    }
  };
}

export function validateStageGraph(stages: OrchestratorStageDefinition[]): void {
  const byId = new Map<string, OrchestratorStageDefinition>();
  for (const s of stages) {
    if (byId.has(s.id)) {
      throw new Error(`Duplicate stage id in pipeline: "${s.id}"`);
    }
    byId.set(s.id, s);
  }
  for (const s of stages) {
    for (const dep of s.dependsOn) {
      if (!byId.has(dep)) {
        throw new Error(`Stage "${s.id}" depends on unknown stage "${dep}"`);
      }
    }
  }

  // Kahn's topological check for cycles
  const inDegree = new Map<string, number>();
  for (const s of stages) {
    inDegree.set(s.id, s.dependsOn.length);
  }
  const queue = stages.filter((s) => s.dependsOn.length === 0).map((s) => s.id);
  let visited = 0;

  while (queue.length > 0) {
    const id = queue.shift()!;
    visited += 1;
    for (const s of stages) {
      if (s.dependsOn.includes(id)) {
        const next = (inDegree.get(s.id) ?? 1) - 1;
        inDegree.set(s.id, next);
        if (next === 0) {
          queue.push(s.id);
        }
      }
    }
  }

  if (visited !== stages.length) {
    throw new Error('Pipeline dependency graph contains a cycle');
  }
}

export class AgentOrchestrator {
  private readonly templates: OrchestratorTemplate[];
  private readonly activeControllers = new Map<string, AbortController>();
  private readonly activePromises = new Map<string, Promise<OrchestratorPipelineRun>>();
  private readonly listeners = new Set<RunListener>();

  constructor(
    private readonly repo: OrchestratorRepository,
    private readonly runner: OrchestratorAgentRunner,
    customTemplates?: OrchestratorTemplate[]
  ) {
    this.templates = customTemplates ?? ORCHESTRATOR_TEMPLATES;
    for (const tpl of this.templates) {
      validateStageGraph(tpl.stages);
    }
  }

  listTemplates(): OrchestratorTemplate[] {
    return this.templates.map((t) => ({
      ...t,
      stages: t.stages.map((s) => ({ ...s, dependsOn: [...s.dependsOn] }))
    }));
  }

  listRuns(limit = 20): OrchestratorPipelineRun[] {
    return this.repo.listRuns(limit);
  }

  getRun(runId: string): OrchestratorPipelineRun | null {
    return this.repo.getRun(runId);
  }

  deleteRun(runId: string): void {
    this.cancelRun(runId);
    this.repo.deleteRun(runId);
  }

  subscribeRun(listener: RunListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  startRun(templateId: string, goal: string): OrchestratorPipelineRun {
    const trimmedGoal = goal.trim();
    if (!trimmedGoal) {
      throw new Error('Pipeline goal cannot be empty');
    }
    const template = this.templates.find((t) => t.id === templateId);
    if (!template) {
      throw new Error(`Unknown orchestrator template: "${templateId}"`);
    }
    validateStageGraph(template.stages);

    const now = new Date().toISOString();
    const run: OrchestratorPipelineRun = {
      id: `orch-${randomUUID().slice(0, 8)}`,
      templateId: template.id,
      templateName: template.name,
      goal: trimmedGoal,
      status: 'running',
      createdAt: now,
      startedAt: now,
      totalTokens: 0,
      stages: template.stages.map((def) => ({
        id: def.id,
        title: def.title,
        description: def.description,
        agentId: def.agentId,
        dependsOn: [...def.dependsOn],
        outputArtifactName: def.outputArtifactName,
        status: 'queued',
        attempts: 0,
        maxRetries: def.maxRetries ?? 1,
        tokensUsed: 0,
        inputArtifacts: def.dependsOn
          .map((depId) => template.stages.find((st) => st.id === depId)?.outputArtifactName)
          .filter((name): name is string => Boolean(name)),
        outputContent: ''
      }))
    };

    const controller = new AbortController();
    this.activeControllers.set(run.id, controller);
    this.persistAndEmit(run);

    const execPromise = this.executePipeline(run, template, controller.signal).finally(() => {
      this.activeControllers.delete(run.id);
      this.activePromises.delete(run.id);
    });
    this.activePromises.set(run.id, execPromise);

    return this.cloneRun(run);
  }

  async waitForRun(runId: string): Promise<OrchestratorPipelineRun | null> {
    const active = this.activePromises.get(runId);
    if (active) {
      return active;
    }
    return this.repo.getRun(runId);
  }

  cancelRun(runId: string): OrchestratorPipelineRun | null {
    const controller = this.activeControllers.get(runId);
    if (controller && !controller.signal.aborted) {
      controller.abort();
    }
    const current = this.repo.getRun(runId);
    if (current && current.status === 'running') {
      for (const stage of current.stages) {
        if (stage.status === 'running') {
          this.runner.stopAgent(stage.agentId);
          stage.status = 'cancelled';
          stage.finishedAt = new Date().toISOString();
        } else if (stage.status === 'queued') {
          stage.status = 'cancelled';
        }
      }
      current.status = 'cancelled';
      current.finishedAt = new Date().toISOString();
      this.persistAndEmit(current);
      return this.cloneRun(current);
    }
    return current;
  }

  private async executePipeline(
    run: OrchestratorPipelineRun,
    template: OrchestratorTemplate,
    signal: AbortSignal
  ): Promise<OrchestratorPipelineRun> {
    const defMap = new Map(template.stages.map((s) => [s.id, s]));

    try {
      while (true) {
        if (signal.aborted) {
          this.markRemainingCancelled(run);
          run.status = 'cancelled';
          break;
        }

        const anyFailed = run.stages.some((s) => s.status === 'failed');
        if (anyFailed) {
          this.markRemainingCancelled(run);
          run.status = 'failed';
          break;
        }

        const readyStages = run.stages.filter(
          (stage) =>
            stage.status === 'queued' &&
            stage.dependsOn.every(
              (depId) => run.stages.find((s) => s.id === depId)?.status === 'completed'
            )
        );

        if (readyStages.length === 0) {
          const allDone = run.stages.every((s) => s.status === 'completed');
          run.status = allDone ? 'completed' : 'failed';
          break;
        }

        // Execute all currently unblocked stages in parallel
        await Promise.all(
          readyStages.map((stage) => this.executeStageWithRetry(run, stage, defMap.get(stage.id)!, signal))
        );
      }
    } catch (err) {
      this.markRemainingCancelled(run);
      run.status = signal.aborted ? 'cancelled' : 'failed';
      const failedStage = run.stages.find((s) => s.status === 'running');
      if (failedStage) {
        failedStage.status = 'failed';
        failedStage.error = err instanceof Error ? err.message : String(err);
      }
    }

    run.totalTokens = run.stages.reduce((acc, s) => acc + s.tokensUsed, 0);
    run.finishedAt = new Date().toISOString();
    this.persistAndEmit(run);
    return this.cloneRun(run);
  }

  private async executeStageWithRetry(
    run: OrchestratorPipelineRun,
    stage: OrchestratorStageRun,
    def: OrchestratorStageDefinition,
    signal: AbortSignal
  ): Promise<void> {
    const maxAttempts = Math.max(1, stage.maxRetries + 1);
    const startTimeMs = Date.now();
    stage.startedAt = new Date().toISOString();

    const upstreamBlock = stage.dependsOn
      .map((depId) => {
        const dep = run.stages.find((s) => s.id === depId);
        if (!dep) return '';
        return `### Artifact: ${dep.outputArtifactName} (from ${dep.agentId})\n${dep.outputContent.slice(0, 3000)}`;
      })
      .filter(Boolean)
      .join('\n\n');

    const prompt = def.promptTemplate
      .replace(/\{\{goal\}\}/g, run.goal)
      .replace(/\{\{upstream\}\}/g, upstreamBlock || '(none)');

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      if (signal.aborted) {
        stage.status = 'cancelled';
        stage.finishedAt = new Date().toISOString();
        stage.durationMs = Date.now() - startTimeMs;
        this.persistAndEmit(run);
        return;
      }

      stage.status = 'running';
      stage.attempts = attempt;
      stage.error = undefined;
      this.persistAndEmit(run);

      const result = await this.runner.runStage(stage.agentId, prompt, signal);
      stage.tokensUsed += result.tokensUsed;
      run.totalTokens = run.stages.reduce((acc, s) => acc + s.tokensUsed, 0);

      if (signal.aborted) {
        stage.status = 'cancelled';
        stage.finishedAt = new Date().toISOString();
        stage.durationMs = Date.now() - startTimeMs;
        this.persistAndEmit(run);
        return;
      }

      if (result.ok) {
        stage.status = 'completed';
        stage.outputContent = result.outputText;
        stage.finishedAt = new Date().toISOString();
        stage.durationMs = Date.now() - startTimeMs;
        stage.artifactMeta = {
          artifact: stage.outputArtifactName,
          producer: stage.agentId,
          stageId: stage.id,
          status: 'completed',
          tokensUsed: stage.tokensUsed,
          summary: result.outputText.split(/\r?\n/)[0]?.slice(0, 140) || 'Completed',
          generatedAt: stage.finishedAt
        };
        this.persistAndEmit(run);
        return;
      }

      stage.error = result.error ?? 'Stage execution failed';
      if (attempt < maxAttempts) {
        this.persistAndEmit(run);
      }
    }

    stage.status = 'failed';
    stage.finishedAt = new Date().toISOString();
    stage.durationMs = Date.now() - startTimeMs;
    this.persistAndEmit(run);
  }

  private markRemainingCancelled(run: OrchestratorPipelineRun): void {
    for (const stage of run.stages) {
      if (stage.status === 'queued' || stage.status === 'running') {
        stage.status = 'cancelled';
        stage.finishedAt = stage.finishedAt ?? new Date().toISOString();
      }
    }
  }

  private persistAndEmit(run: OrchestratorPipelineRun): void {
    this.repo.saveRun(run);
    const snapshot = this.cloneRun(run);
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  private cloneRun(run: OrchestratorPipelineRun): OrchestratorPipelineRun {
    return JSON.parse(JSON.stringify(run)) as OrchestratorPipelineRun;
  }
}
