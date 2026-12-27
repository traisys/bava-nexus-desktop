import type {
  AgentLogEntry,
  AgentSnapshot,
  ApprovalDecision,
  WorkspaceFileEntry
} from '@shared/agentTypes';
import type { PermissionMode } from '@shared/types';
import { AgentCore } from '../agent-core/agentCore';
import { SandboxProvider } from '../providers/sandboxProvider';
import type { ModelProvider } from '../providers/types';
import type { RagEngine } from '../rag/ragEngine';
import {
  DEFAULT_TOOL_POLICY,
  policyFromPermissionMode,
  type ToolPolicyConfig
} from '../security/sandboxGuard';
import { ToolSystem } from '../tools/toolSystem';
import { WorkspaceManager } from '../workspace/workspaceManager';

type StateListener = (snapshot: AgentSnapshot) => void;
type LogListener = (entry: AgentLogEntry) => void;

export interface AgentManagerOptions {
  workspaceRoot: string;
  provider?: ModelProvider;
  policy?: ToolPolicyConfig;
  ragEngine?: RagEngine;
  stepTimeoutMs?: number;
  runTimeoutMs?: number;
}

export class AgentManager {
  private readonly workspaceManager: WorkspaceManager;
  private readonly toolSystem: ToolSystem;
  private readonly agents = new Map<string, AgentCore>();
  private readonly logs: AgentLogEntry[] = [];
  private readonly stateListeners = new Set<StateListener>();
  private readonly logListeners = new Set<LogListener>();

  constructor(options: AgentManagerOptions) {
    this.workspaceManager = new WorkspaceManager(options.workspaceRoot);
    this.toolSystem = new ToolSystem(this.workspaceManager, options.ragEngine);

    const provider = options.provider ?? new SandboxProvider();
    const policy = options.policy ?? DEFAULT_TOOL_POLICY;

    this.seedDefaultAgents(provider, policy, options.stepTimeoutMs, options.runTimeoutMs);
  }

  private seedDefaultAgents(
    provider: ModelProvider,
    policy: ToolPolicyConfig,
    stepTimeoutMs?: number,
    runTimeoutMs?: number
  ): void {
    const hooks = {
      onStateChange: (snapshot: AgentSnapshot): void => {
        for (const listener of this.stateListeners) {
          listener(snapshot);
        }
      },
      onLog: (entry: AgentLogEntry): void => {
        this.logs.push(entry);
        if (this.logs.length > 300) {
          this.logs.shift();
        }
        for (const listener of this.logListeners) {
          listener(entry);
        }
      }
    };

    const seeds = [
      {
        id: 'coding',
        name: 'Coding Agent',
        role: 'TypeScript & Tool Runtime',
        model: 'sandbox / claude-3.7-sonnet',
        initialTokens: 18420
      },
      {
        id: 'workspace',
        name: 'Workspace Agent',
        role: 'Filesystem & Sandbox Guard',
        model: 'sandbox / gemini-2.5-flash',
        initialTokens: 5120
      },
      {
        id: 'knowledge',
        name: 'Knowledge Agent',
        role: 'RAG Indexer & Citations',
        model: 'sandbox / gemini-2.5-pro',
        initialTokens: 12090
      },
      {
        id: 'research',
        name: 'Research Agent',
        role: 'Spec Synthesis & Briefs',
        model: 'sandbox / gpt-4.1',
        initialTokens: 7210
      }
    ];

    for (const seed of seeds) {
      const isolatedRoot = this.workspaceManager.ensureIsolatedWorkspace(seed.id, {
        'README.md': `# ${seed.name} Isolated Workspace\n\nRole: ${seed.role}\nSandbox Root: ${seed.id}\n`
      });

      const core = new AgentCore(
        {
          ...seed,
          workspaceRoot: isolatedRoot,
          stepTimeoutMs,
          runTimeoutMs
        },
        provider,
        this.toolSystem,
        hooks,
        policy
      );
      this.agents.set(seed.id, core);
    }
  }

  listSnapshots(): AgentSnapshot[] {
    return Array.from(this.agents.values()).map((core) => core.getSnapshot());
  }

  getSnapshot(agentId: string): AgentSnapshot {
    const core = this.requireAgent(agentId);
    return core.getSnapshot();
  }

  sendInstruction(agentId: string, instruction: string): AgentSnapshot {
    const core = this.requireAgent(agentId);
    return core.startRun(instruction);
  }

  resolveApproval(
    agentId: string,
    approvalId: string,
    decision: ApprovalDecision
  ): AgentSnapshot {
    const core = this.requireAgent(agentId);
    return core.resolveApproval(approvalId, decision);
  }

  stopAgent(agentId: string): AgentSnapshot {
    const core = this.requireAgent(agentId);
    return core.stop();
  }

  clearAgentMessages(agentId: string): AgentSnapshot {
    const core = this.requireAgent(agentId);
    return core.clearMessages();
  }

  updateAgentModelLabel(agentId: string, modelLabel: string): AgentSnapshot {
    const core = this.requireAgent(agentId);
    core.setModelLabel(modelLabel);
    return core.getSnapshot();
  }

  setAgentWorkspaceRoot(agentId: string, directoryPath: string): AgentSnapshot {
    const core = this.requireAgent(agentId);
    const resolved = this.workspaceManager.setWorkspaceRoot(agentId, directoryPath);
    core.setWorkspaceRoot(resolved);
    return core.getSnapshot();
  }

  setPermissionMode(mode: PermissionMode): void {
    const nextPolicy = policyFromPermissionMode(mode);
    for (const core of this.agents.values()) {
      core.setPolicy(nextPolicy);
    }
  }

  readWorkspaceFile(agentId: string, relativePath: string): { path: string; content: string; lines: number } {
    this.requireAgent(agentId);
    return this.workspaceManager.readFile(agentId, relativePath);
  }

  writeWorkspaceFile(agentId: string, relativePath: string, content: string): { path: string; bytes: number } {
    this.requireAgent(agentId);
    this.workspaceManager.acquireWriteLock(agentId);
    try {
      return this.workspaceManager.writeFile(agentId, relativePath, content);
    } finally {
      this.workspaceManager.releaseWriteLock(agentId);
    }
  }

  async runTerminalCommand(agentId: string, command: string): Promise<{ ok: boolean; output: string }> {
    this.requireAgent(agentId);
    const result = await this.toolSystem.execute(
      'run_shell',
      { agentId, sandboxMode: false },
      { command }
    );
    return { ok: result.ok, output: result.output };
  }

  async waitForAgent(agentId: string): Promise<AgentSnapshot> {
    const core = this.requireAgent(agentId);
    return core.waitForCompletion();
  }

  getWorkspaceManager(): WorkspaceManager {
    return this.workspaceManager;
  }

  listWorkspaceFiles(agentId: string): WorkspaceFileEntry[] {
    this.requireAgent(agentId);
    return this.workspaceManager.listFiles(agentId, '.', 40);
  }

  getLogs(): AgentLogEntry[] {
    return [...this.logs];
  }

  clearLogs(): void {
    this.logs.length = 0;
  }

  subscribeState(listener: StateListener): () => void {
    this.stateListeners.add(listener);
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  subscribeLog(listener: LogListener): () => void {
    this.logListeners.add(listener);
    return () => {
      this.logListeners.delete(listener);
    };
  }

  private requireAgent(agentId: string): AgentCore {
    const core = this.agents.get(agentId);
    if (!core) {
      throw new Error(`Unknown agent id: "${agentId}"`);
    }
    return core;
  }
}
