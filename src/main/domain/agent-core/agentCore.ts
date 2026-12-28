import crypto from 'crypto';
import type {
  AgentLogEntry,
  AgentMessage,
  AgentSnapshot,
  AgentStatus,
  ApprovalDecision,
  PendingApproval
} from '@shared/agentTypes';
import { estimateProviderCostUsd, isProviderId } from '@shared/providerTypes';
import type { ModelProvider, ToolStepObservation } from '../providers/types';
import {
  DEFAULT_TOOL_POLICY,
  redactSecrets,
  requiresToolApproval,
  SandboxViolationError,
  type ToolPolicyConfig
} from '../security/sandboxGuard';
import { ToolSystem } from '../tools/toolSystem';

export class ExecutionTimeoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ExecutionTimeoutError';
  }
}

export interface AgentCoreConfig {
  id: string;
  name: string;
  role: string;
  model: string;
  workspaceRoot: string;
  maxSteps?: number;
  stepTimeoutMs?: number;
  runTimeoutMs?: number;
  initialTokens?: number;
  initialMessages?: AgentMessage[];
}

export interface AgentCoreHooks {
  onStateChange: (snapshot: AgentSnapshot) => void;
  onLog: (entry: AgentLogEntry) => void;
}

function nowTime(): string {
  return new Date().toTimeString().slice(0, 8);
}

export class AgentCore {
  private readonly maxSteps: number;
  private readonly stepTimeoutMs: number;
  private readonly runTimeoutMs: number;
  private status: AgentStatus = 'idle';
  private tokensUsed: number;
  private estimatedCostUsd = 0;
  private stepsCompleted = 0;
  private messages: AgentMessage[];
  private pendingApproval: PendingApproval | null = null;
  private approvalResolver: ((decision: ApprovalDecision) => void) | null = null;
  private abortController: AbortController | null = null;
  private activeRunPromise: Promise<void> | null = null;

  constructor(
    private readonly config: AgentCoreConfig,
    private readonly provider: ModelProvider,
    private readonly toolSystem: ToolSystem,
    private readonly hooks: AgentCoreHooks,
    private policy: ToolPolicyConfig = DEFAULT_TOOL_POLICY
  ) {
    this.maxSteps = config.maxSteps ?? 20;
    this.stepTimeoutMs = config.stepTimeoutMs ?? 45_000;
    this.runTimeoutMs = config.runTimeoutMs ?? 300_000;
    this.tokensUsed = config.initialTokens ?? 0;
    this.messages = config.initialMessages ? [...config.initialMessages] : [];
  }

  setPolicy(nextPolicy: ToolPolicyConfig): void {
    this.policy = nextPolicy;
  }

  get id(): string {
    return this.config.id;
  }

  setModelLabel(modelLabel: string): void {
    this.config.model = modelLabel;
    this.emitState();
  }

  setWorkspaceRoot(workspaceRoot: string): void {
    this.config.workspaceRoot = workspaceRoot;
    this.emitLog('INFO', 'workspace.manager', `Mounted workspace root: ${workspaceRoot}`);
    this.emitState();
  }

  getSnapshot(): AgentSnapshot {
    return {
      id: this.config.id,
      name: this.config.name,
      role: this.config.role,
      model: this.config.model,
      workspaceRoot: this.config.workspaceRoot,
      status: this.status,
      tokensUsed: this.tokensUsed,
      estimatedCostUsd: this.estimatedCostUsd,
      stepsCompleted: this.stepsCompleted,
      messages: [...this.messages],
      pendingApproval: this.pendingApproval ? { ...this.pendingApproval } : null
    };
  }

  startRun(instruction: string): AgentSnapshot {
    const trimmed = instruction.trim();
    if (!trimmed) {
      return this.getSnapshot();
    }

    if (this.status === 'running' || this.status === 'awaiting_approval') {
      this.stop();
    }

    const abortController = new AbortController();
    this.abortController = abortController;

    this.pushMessage({
      id: crypto.randomUUID(),
      sender: 'operator',
      senderName: 'Operator',
      timestamp: nowTime(),
      text: trimmed
    });

    this.status = 'running';
    this.pendingApproval = null;
    this.emitLog('INFO', 'agent.core', `Started task: "${trimmed}"`);
    this.emitState();

    this.activeRunPromise = this.executeLoop(trimmed, abortController.signal).finally(() => {
      if (this.abortController === abortController) {
        this.abortController = null;
      }
      this.activeRunPromise = null;
    });

    return this.getSnapshot();
  }

  async waitForCompletion(): Promise<AgentSnapshot> {
    if (this.activeRunPromise) {
      await this.activeRunPromise;
    }
    return this.getSnapshot();
  }

  resolveApproval(approvalId: string, decision: ApprovalDecision): AgentSnapshot {
    if (!this.pendingApproval || this.pendingApproval.id !== approvalId || !this.approvalResolver) {
      return this.getSnapshot();
    }

    const resolve = this.approvalResolver;
    this.approvalResolver = null;
    this.pendingApproval = null;
    this.status = 'running';
    this.emitLog(
      decision === 'approve' ? 'INFO' : 'WARN',
      'security.guard',
      `Operator ${decision === 'approve' ? 'approved' : 'denied'} approval ${approvalId.slice(0, 8)}`
    );
    this.emitState();
    resolve(decision);
    return this.getSnapshot();
  }

  clearMessages(): AgentSnapshot {
    if (this.status === 'running' || this.status === 'awaiting_approval') {
      this.stop();
    }
    this.messages = [];
    this.stepsCompleted = 0;
    this.status = 'idle';
    this.pendingApproval = null;
    this.emitState();
    return this.getSnapshot();
  }

  stop(): AgentSnapshot {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    if (this.approvalResolver) {
      const resolve = this.approvalResolver;
      this.approvalResolver = null;
      resolve('deny');
    }
    this.pendingApproval = null;
    if (this.status === 'running' || this.status === 'awaiting_approval') {
      this.status = 'stopped';
      this.pushMessage({
        id: crypto.randomUUID(),
        sender: 'system',
        senderName: 'System',
        timestamp: nowTime(),
        text: 'Execution stopped by operator.'
      });
      this.emitLog('WARN', 'agent.core', 'Execution aborted via Stop / Kill');
      this.emitState();
    }
    return this.getSnapshot();
  }

  private async executeLoop(instruction: string, signal: AbortSignal): Promise<void> {
    const observations: ToolStepObservation[] = [];
    let activeExecutionMs = 0;
    let lastToolSignature = '';

    try {
      for (let step = 0; step < this.maxSteps; step += 1) {
        if (signal.aborted) {
          return;
        }

        const remainingBeforePlan = this.runTimeoutMs - activeExecutionMs;
        if (remainingBeforePlan <= 0) {
          throw new ExecutionTimeoutError(
            `Run execution budget (${this.runTimeoutMs}ms) exceeded.`
          );
        }

        const planDeadlineMs = Math.min(this.stepTimeoutMs, remainingBeforePlan);
        const planStartedAt = Date.now();
        const plan = await this.withTimeout(
          this.provider.planNextStep(
            {
              agentId: this.config.id,
              agentName: this.config.name,
              role: this.config.role,
              instruction,
              stepIndex: step,
              observations
            },
            signal
          ),
          planDeadlineMs,
          `Provider step ${step + 1}`,
          signal
        );
        activeExecutionMs += Date.now() - planStartedAt;

        if (signal.aborted) {
          return;
        }

        this.tokensUsed += plan.tokensUsed;
        const activeProviderRaw = this.provider.getAgentProviderId
          ? this.provider.getAgentProviderId(this.config.id)
          : this.provider.isSandbox
            ? 'sandbox'
            : this.provider.id;
        if (isProviderId(activeProviderRaw)) {
          this.estimatedCostUsd += estimateProviderCostUsd(activeProviderRaw, plan.tokensUsed);
        }
        this.stepsCompleted += 1;

        if (!plan.toolCall) {
          this.pushMessage({
            id: crypto.randomUUID(),
            sender: 'agent',
            senderName: this.config.name,
            timestamp: nowTime(),
            text: plan.assistantText
          });
          if (plan.done) {
            this.status = 'completed';
            this.emitLog('INFO', 'agent.core', `Completed run (${this.tokensUsed} total tokens)`);
            this.emitState();
            return;
          }
          this.emitState();
          continue;
        }

        const { toolName, args } = plan.toolCall;
        const toolDef = this.toolSystem.get(toolName);
        if (!toolDef) {
          observations.push({
            toolName,
            status: 'blocked',
            summary: `Unknown tool "${toolName}"`,
            output: ''
          });
          this.emitLog('ERROR', 'tool.system', `Rejected unknown tool "${toolName}"`);
          continue;
        }

        const currentSignature = `${toolName}:${JSON.stringify(args)}`;
        if (toolDef.riskTier === 'read-only' && currentSignature === lastToolSignature) {
          observations.push({
            toolName,
            status: 'blocked',
            summary: `Loop guard: "${toolName}" was already executed with identical arguments. Use the previous output and proceed to the next action or finish.`,
            output: ''
          });
          this.emitLog('WARN', 'agent.core', `Loop guard prevented duplicate ${toolName} call`);
          continue;
        }
        lastToolSignature = currentSignature;

        const needsApproval = requiresToolApproval(toolDef.riskTier, this.policy, toolName);
        let decision: ApprovalDecision = 'approve';

        if (needsApproval) {
          const approval: PendingApproval = {
            id: crypto.randomUUID(),
            agentId: this.config.id,
            toolName,
            riskTier: toolDef.riskTier,
            commandPreview: toolDef.formatPreview(args),
            args,
            createdAt: nowTime()
          };

          this.pendingApproval = approval;
          this.status = 'awaiting_approval';
          this.pushMessage({
            id: crypto.randomUUID(),
            sender: 'agent',
            senderName: this.config.name,
            timestamp: nowTime(),
            text: plan.assistantText,
            toolCall: {
              toolName,
              riskTier: toolDef.riskTier,
              status: 'awaiting_approval',
              summary: approval.commandPreview
            }
          });
          this.emitLog(
            'WARN',
            'security.guard',
            `Paused for approval: ${toolName} (${approval.commandPreview})`
          );
          this.emitState();

          decision = await this.waitForApproval(signal);
          if (signal.aborted) {
            return;
          }
        } else {
          this.pushMessage({
            id: crypto.randomUUID(),
            sender: 'agent',
            senderName: this.config.name,
            timestamp: nowTime(),
            text: plan.assistantText
          });
        }

        if (decision === 'deny') {
          observations.push({
            toolName,
            status: 'denied',
            summary: `Denied by operator: ${toolDef.formatPreview(args)}`,
            output: ''
          });
          this.pushMessage({
            id: crypto.randomUUID(),
            sender: 'system',
            senderName: 'Security Guard',
            timestamp: nowTime(),
            text: `Denied tool "${toolName}" (${toolDef.formatPreview(args)}).`,
            toolCall: {
              toolName,
              riskTier: toolDef.riskTier,
              status: 'denied',
              summary: toolDef.formatPreview(args)
            }
          });
          this.emitState();
          continue;
        }

        try {
          const remainingBeforeTool = this.runTimeoutMs - activeExecutionMs;
          if (remainingBeforeTool <= 0) {
            throw new ExecutionTimeoutError(
              `Run execution budget (${this.runTimeoutMs}ms) exceeded before tool "${toolName}".`
            );
          }
          const toolDeadlineMs = Math.min(this.stepTimeoutMs, remainingBeforeTool);
          const toolStartedAt = Date.now();
          const isSandboxMode = this.provider.isAgentSandbox
            ? this.provider.isAgentSandbox(this.config.id)
            : this.provider.isSandbox;
          const result = await this.withTimeout(
            this.toolSystem.execute(
              toolName,
              { agentId: this.config.id, sandboxMode: isSandboxMode, signal },
              args
            ),
            toolDeadlineMs,
            `Tool "${toolName}"`,
            signal
          );
          activeExecutionMs += Date.now() - toolStartedAt;
          observations.push({
            toolName,
            status: needsApproval ? 'approved' : 'executed',
            summary: result.summary,
            output: result.output
          });
          this.pushMessage({
            id: crypto.randomUUID(),
            sender: 'system',
            senderName: `Tool: ${toolName}`,
            timestamp: nowTime(),
            text: result.output || result.summary,
            toolCall: {
              toolName,
              riskTier: toolDef.riskTier,
              status: needsApproval ? 'approved' : 'executed',
              summary: result.summary
            }
          });
          this.emitLog('INFO', 'tool.system', `${toolName} -> ${result.summary}`);
          this.emitState();
        } catch (err) {
          if (err instanceof ExecutionTimeoutError) {
            throw err;
          }
          const isViolation = err instanceof SandboxViolationError;
          const msg = err instanceof Error ? err.message : String(err);
          observations.push({
            toolName,
            status: 'blocked',
            summary: msg,
            output: ''
          });
          this.emitLog(
            'ERROR',
            isViolation ? 'security.guard' : 'tool.system',
            `${toolName} failed: ${msg}`
          );
          this.emitState();
        }
      }

      if (!signal.aborted) {
        this.status = 'completed';
        const budgetMsg = `Reached maximum step budget (${this.maxSteps} steps) before completion. Send "continue" to resume or refine your instruction.`;
        this.pushMessage({
          id: crypto.randomUUID(),
          sender: 'system',
          senderName: 'System',
          timestamp: nowTime(),
          text: budgetMsg
        });
        this.emitLog('WARN', 'agent.core', `Reached maxSteps (${this.maxSteps}) budget`);
        this.emitState();
      }
    } catch (err) {
      if (err instanceof ExecutionTimeoutError) {
        if (this.abortController && !this.abortController.signal.aborted) {
          this.abortController.abort();
        }
        this.pendingApproval = null;
        this.status = 'error';
        this.pushMessage({
          id: crypto.randomUUID(),
          sender: 'system',
          senderName: 'System',
          timestamp: nowTime(),
          text: `Execution timed out: ${err.message}`
        });
        this.emitLog('ERROR', 'agent.core', `Execution timed out: ${err.message}`);
        this.emitState();
        return;
      }
      if (signal.aborted) {
        return;
      }
      const msg = err instanceof Error ? err.message : String(err);
      this.status = 'error';
      this.pushMessage({
        id: crypto.randomUUID(),
        sender: 'system',
        senderName: 'System Error',
        timestamp: nowTime(),
        text: redactSecrets(msg)
      });
      this.emitLog('ERROR', 'agent.core', `Execution error: ${msg}`);
      this.emitState();
    }
  }

  private withTimeout<T>(
    operation: Promise<T>,
    timeoutMs: number,
    label: string,
    signal: AbortSignal
  ): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        signal.removeEventListener('abort', onAbort);
        reject(new ExecutionTimeoutError(`${label} exceeded ${timeoutMs}ms timeout.`));
      }, timeoutMs);

      const onAbort = (): void => {
        clearTimeout(timer);
        reject(new Error('Aborted'));
      };

      if (signal.aborted) {
        clearTimeout(timer);
        reject(new Error('Aborted'));
        return;
      }

      signal.addEventListener('abort', onAbort, { once: true });

      operation.then(
        (value) => {
          clearTimeout(timer);
          signal.removeEventListener('abort', onAbort);
          resolve(value);
        },
        (err) => {
          clearTimeout(timer);
          signal.removeEventListener('abort', onAbort);
          reject(err);
        }
      );
    });
  }

  private waitForApproval(signal: AbortSignal): Promise<ApprovalDecision> {
    return new Promise((resolve) => {
      if (signal.aborted) {
        resolve('deny');
        return;
      }
      this.approvalResolver = resolve;
    });
  }

  private pushMessage(message: AgentMessage): void {
    this.messages.push(message);
    if (this.messages.length > 100) {
      this.messages.shift();
    }
  }

  private emitState(): void {
    this.hooks.onStateChange(this.getSnapshot());
  }

  private emitLog(level: AgentLogEntry['level'], source: string, message: string): void {
    this.hooks.onLog({
      id: crypto.randomUUID(),
      timestamp: nowTime(),
      level,
      source,
      agentId: this.config.id,
      message: redactSecrets(message)
    });
  }
}
