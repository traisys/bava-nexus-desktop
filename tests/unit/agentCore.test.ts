import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { AgentManager } from '../../src/main/domain/agent-manager/agentManager';
import { SandboxProvider } from '../../src/main/domain/providers/sandboxProvider';
import type { ModelProvider } from '../../src/main/domain/providers/types';
import { SandboxViolationError } from '../../src/main/domain/security/sandboxGuard';

async function waitForStatus(
  manager: AgentManager,
  agentId: string,
  expected: string,
  timeoutMs = 2000
): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (manager.getSnapshot(agentId).status === expected) {
      return;
    }
    await new Promise((r) => setTimeout(r, 10));
  }
  throw new Error(
    `Timed out waiting for agent "${agentId}" status "${expected}", got "${manager.getSnapshot(agentId).status}"`
  );
}

describe('AgentCore & AgentManager lifecycle (Sandbox Mode)', () => {
  it('pauses on guarded run_shell, executes after Approve, and completes', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bavanexus-core-'));
    fs.writeFileSync(path.join(tmpDir, 'README.md'), '# Sample Workspace\n', 'utf-8');

    try {
      const manager = new AgentManager({
        workspaceRoot: tmpDir,
        provider: new SandboxProvider(0)
      });

      manager.sendInstruction('coding', 'Run Playwright security audit');
      await waitForStatus(manager, 'coding', 'awaiting_approval');

      const paused = manager.getSnapshot('coding');
      expect(paused.pendingApproval?.toolName).toBe('run_shell');

      manager.resolveApproval('coding', paused.pendingApproval!.id, 'approve');
      const done = await manager.waitForAgent('coding');

      expect(done.status).toBe('completed');
      expect(done.pendingApproval).toBeNull();
      expect(
        done.messages.some(
          (m) => m.toolCall?.toolName === 'run_shell' && m.toolCall.status === 'approved'
        )
      ).toBe(true);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('handles Deny and Stop / Kill cleanly without executing guarded shell', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bavanexus-deny-'));
    try {
      const manager = new AgentManager({
        workspaceRoot: tmpDir,
        provider: new SandboxProvider(0)
      });

      // 1. Deny flow
      manager.sendInstruction('coding', 'Run shell check');
      await waitForStatus(manager, 'coding', 'awaiting_approval');
      const paused = manager.getSnapshot('coding');
      manager.resolveApproval('coding', paused.pendingApproval!.id, 'deny');
      const afterDeny = await manager.waitForAgent('coding');
      expect(afterDeny.status).toBe('completed');
      expect(afterDeny.messages.some((m) => m.toolCall?.status === 'denied')).toBe(true);

      // 2. Stop / Kill flow
      manager.sendInstruction('coding', 'Run Playwright verification');
      await waitForStatus(manager, 'coding', 'awaiting_approval');
      const stopped = manager.stopAgent('coding');
      expect(stopped.status).toBe('stopped');
      expect(stopped.pendingApproval).toBeNull();
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('redacts secrets in emitted logs and isolates concurrent agents', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bavanexus-multi-'));
    fs.writeFileSync(path.join(tmpDir, 'README.md'), '# Docs\n', 'utf-8');

    try {
      const manager = new AgentManager({
        workspaceRoot: tmpDir,
        provider: new SandboxProvider(0)
      });

      manager.sendInstruction('research', 'Inspect docs with token sk-test-1234567890abcdef');
      manager.sendInstruction('coding', 'Run audit check');

      const researchDone = await manager.waitForAgent('research');
      await waitForStatus(manager, 'coding', 'awaiting_approval');

      expect(researchDone.status).toBe('completed');
      expect(manager.getSnapshot('coding').status).toBe('awaiting_approval');

      const allLogText = manager
        .getLogs()
        .map((l) => l.message)
        .join('\n');
      expect(allLogText).not.toContain('sk-test-1234567890abcdef');
      expect(allLogText).toContain('[REDACTED]');

      manager.stopAgent('coding');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('assigns physically isolated workspace directories per agent and blocks cross-agent traversal', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bavanexus-iso-'));
    try {
      const manager = new AgentManager({
        workspaceRoot: tmpDir,
        provider: new SandboxProvider(0)
      });

      const codingRoot = manager.getSnapshot('coding').workspaceRoot;
      const researchRoot = manager.getSnapshot('research').workspaceRoot;
      const workspaceRoot = manager.getSnapshot('workspace').workspaceRoot;
      const knowledgeRoot = manager.getSnapshot('knowledge').workspaceRoot;

      const uniqueRoots = new Set([codingRoot, researchRoot, workspaceRoot, knowledgeRoot]);
      expect(uniqueRoots.size).toBe(4);
      expect(codingRoot).toBe(path.join(path.resolve(tmpDir), 'coding'));
      expect(researchRoot).toBe(path.join(path.resolve(tmpDir), 'research'));

      const wm = manager.getWorkspaceManager();
      wm.writeFile('coding', 'private.txt', 'coding-only secret');

      expect(wm.listFiles('coding').some((f) => f.relativePath === 'private.txt')).toBe(true);
      expect(wm.listFiles('research').some((f) => f.relativePath === 'private.txt')).toBe(false);

      expect(() => wm.readFile('research', '../coding/private.txt')).toThrow(
        SandboxViolationError
      );
      expect(() => wm.getWorkspaceRoot('unregistered-agent')).toThrow(SandboxViolationError);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('aborts hung provider runs when stepTimeoutMs is exceeded', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bavanexus-timeout-'));
    const hangingProvider: ModelProvider = {
      id: 'hanging-mock',
      label: 'Hanging Mock Provider',
      isSandbox: true,
      planNextStep: (_input, signal) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener('abort', () => reject(new Error('Aborted')), { once: true });
        })
    };

    try {
      const manager = new AgentManager({
        workspaceRoot: tmpDir,
        provider: hangingProvider,
        stepTimeoutMs: 50,
        runTimeoutMs: 500
      });

      manager.sendInstruction('research', 'Trigger timeout test');
      const result = await manager.waitForAgent('research');

      expect(result.status).toBe('error');
      expect(result.messages.some((m) => m.text.includes('Execution timed out'))).toBe(true);
      expect(
        manager.getLogs().some((l) => l.level === 'ERROR' && l.message.includes('timed out'))
      ).toBe(true);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('tracks estimatedCostUsd strictly from actual provider requests, ignoring seeded demo tokens and provider switches', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bavanexus-cost-'));
    let activeProviderId = 'openai';

    const mockCloudProvider: ModelProvider = {
      id: 'gateway-mock',
      label: 'Gateway Mock',
      isSandbox: false,
      getAgentProviderId: () => activeProviderId,
      planNextStep: async () => ({
        assistantText: 'Done',
        done: true,
        tokensUsed: 100_000
      })
    };

    try {
      const manager = new AgentManager({
        workspaceRoot: tmpDir,
        provider: mockCloudProvider
      });

      // Before any real request, cost must be $0.00 despite seeded demo tokens
      expect(manager.getSnapshot('coding').tokensUsed).toBeGreaterThan(0);
      expect(manager.getSnapshot('coding').estimatedCostUsd).toBe(0);

      // Run a real request on openai -> cost accumulates
      manager.sendInstruction('coding', 'Compute cost');
      const afterCloud = await manager.waitForAgent('coding');
      expect(afterCloud.estimatedCostUsd).toBeGreaterThan(0);
      const recordedCost = afterCloud.estimatedCostUsd;

      // Switching back to sandbox must NOT erase previously incurred cloud cost
      activeProviderId = 'sandbox';
      manager.sendInstruction('coding', 'Follow-up in sandbox');
      const afterSandbox = await manager.waitForAgent('coding');
      expect(afterSandbox.estimatedCostUsd).toBe(recordedCost);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
