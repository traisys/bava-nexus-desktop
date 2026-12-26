import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { AgentManager } from '../../src/main/domain/agent-manager/agentManager';
import { SandboxProvider } from '../../src/main/domain/providers/sandboxProvider';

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
});
