import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { AgentCore } from '../../src/main/domain/agent-core/agentCore';
import { buildUserPrompt } from '../../src/main/domain/providers/adapters/httpClient';
import { ModelProviderGateway } from '../../src/main/domain/providers/modelProviderGateway';
import type { ModelProvider } from '../../src/main/domain/providers/types';
import {
  policyFromPermissionMode,
  requiresToolApproval,
  SandboxViolationError
} from '../../src/main/domain/security/sandboxGuard';
import { InMemoryTestSecretCipher } from '../../src/main/domain/security/secretStore';
import { ToolSystem } from '../../src/main/domain/tools/toolSystem';
import { WorkspaceManager } from '../../src/main/domain/workspace/workspaceManager';
import { BavaDatabase } from '../../src/main/storage/database';
import { ProvidersRepository } from '../../src/main/storage/providersRepo';

describe('Phase 5 — Tool System, WorkspaceWriteLock, 3-tier PermissionMode & Gemini Tool Calling', () => {
  it('enforces 3-tier PermissionMode (strict, auto-edit, full-auto) while keeping sandbox always enabled', () => {
    const strict = policyFromPermissionMode('strict');
    expect(requiresToolApproval('read-only', strict)).toBe(false);
    expect(requiresToolApproval('write', strict, 'write_file')).toBe(true);
    expect(requiresToolApproval('write', strict, 'delete_file')).toBe(true);
    expect(requiresToolApproval('exec', strict, 'run_shell')).toBe(true);
    expect(strict.enforceWorkspaceSandbox).toBe(true);

    const autoEdit = policyFromPermissionMode('auto-edit');
    expect(requiresToolApproval('read-only', autoEdit)).toBe(false);
    expect(requiresToolApproval('write', autoEdit, 'write_file')).toBe(false);
    expect(requiresToolApproval('write', autoEdit, 'delete_file')).toBe(true);
    expect(requiresToolApproval('exec', autoEdit, 'run_shell')).toBe(true);
    expect(autoEdit.enforceWorkspaceSandbox).toBe(true);

    const fullAuto = policyFromPermissionMode('full-auto');
    expect(requiresToolApproval('write', fullAuto, 'write_file')).toBe(false);
    expect(requiresToolApproval('write', fullAuto, 'delete_file')).toBe(false);
    expect(requiresToolApproval('exec', fullAuto, 'run_shell')).toBe(false);
    expect(fullAuto.enforceWorkspaceSandbox).toBe(true);
  });

  it('enforces Single-Writer WorkspaceWriteLock on shared directory and allows concurrent writes on distinct dirs', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bavanexus-p5-lock-'));
    try {
      const wm = new WorkspaceManager(tmpDir);
      const sharedDir = path.join(tmpDir, 'shared');
      const otherDir = path.join(tmpDir, 'other');

      wm.setWorkspaceRoot('coding', sharedDir);
      wm.setWorkspaceRoot('research', sharedDir);
      wm.setWorkspaceRoot('workspace', otherDir);

      wm.acquireWriteLock('coding');
      expect(wm.getWriteLockOwner('coding')).toBe('coding');

      // Second agent on same directory is blocked while coding holds the write lock
      expect(() => wm.acquireWriteLock('research')).toThrow(SandboxViolationError);

      // Agent on a different directory acquires its own lock cleanly
      expect(() => wm.acquireWriteLock('workspace')).not.toThrow();

      wm.releaseWriteLock('coding');
      expect(() => wm.acquireWriteLock('research')).not.toThrow();

      wm.releaseWriteLock('research');
      wm.releaseWriteLock('workspace');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('executes search_files and delete_file safely inside workspace root', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bavanexus-p5-tools-'));
    try {
      const wm = new WorkspaceManager(tmpDir);
      wm.ensureIsolatedWorkspace('coding', {
        'index.html': '<!doctype html><html><body><h1>BavaNexus Demo</h1></body></html>',
        'temp.txt': 'remove me'
      });
      const tools = new ToolSystem(wm);

      const searchRes = await tools.execute(
        'search_files',
        { agentId: 'coding', sandboxMode: false },
        { query: 'BavaNexus Demo' }
      );
      expect(searchRes.ok).toBe(true);
      expect(searchRes.output).toContain('index.html:1:');

      const delRes = await tools.execute(
        'delete_file',
        { agentId: 'coding', sandboxMode: false },
        { path: 'temp.txt' }
      );
      expect(delRes.ok).toBe(true);
      expect(wm.listFiles('coding').some((f) => f.relativePath === 'temp.txt')).toBe(false);

      await expect(
        tools.execute('delete_file', { agentId: 'coding', sandboxMode: false }, { path: '../evil.txt' })
      ).rejects.toThrow(SandboxViolationError);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('parses native Gemini functionCall responses into AgentCore tool steps', async () => {
    const db = await BavaDatabase.open(null);
    const repo = new ProvidersRepository(db, new InMemoryTestSecretCipher());
    repo.updateConfig({
      providerId: 'gemini',
      enabled: true,
      model: 'gemini-2.5-flash',
      apiKey: 'AIzaSyToolCallTestKey123456789012345'
    });
    repo.setAssignment({ agentId: 'coding', providerId: 'gemini', model: 'gemini-2.5-flash' });

    let callIndex = 0;
    const gateway = new ModelProviderGateway(repo, {
      fetchFn: async () => {
        callIndex += 1;
        if (callIndex === 1) {
          return new Response(
            JSON.stringify({
              candidates: [
                {
                  content: {
                    parts: [
                      {
                        functionCall: {
                          name: 'write_file',
                          args: { path: 'index.html', content: '<h1>Hello</h1>' }
                        }
                      }
                    ]
                  }
                }
              ],
              usageMetadata: { totalTokenCount: 210 }
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [{ text: 'Created index.html successfully.' }]
                }
              }
            ],
            usageMetadata: { totalTokenCount: 90 }
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
    });

    const controller = new AbortController();
    const step1 = await gateway.planNextStep(
      {
        agentId: 'coding',
        agentName: 'Coding Agent',
        role: 'TypeScript',
        instruction: 'Create index.html',
        stepIndex: 0,
        observations: []
      },
      controller.signal
    );

    expect(step1.done).toBe(false);
    expect(step1.toolCall?.toolName).toBe('write_file');
    expect(step1.toolCall?.args).toEqual({ path: 'index.html', content: '<h1>Hello</h1>' });

    const step2 = await gateway.planNextStep(
      {
        agentId: 'coding',
        agentName: 'Coding Agent',
        role: 'TypeScript',
        instruction: 'Create index.html',
        stepIndex: 1,
        observations: [
          { toolName: 'write_file', status: 'executed', summary: 'Wrote index.html', output: 'Saved' }
        ]
      },
      controller.signal
    );

    expect(step2.done).toBe(true);
    expect(step2.assistantText).toContain('Created index.html');
    db.close();
  });

  it('includes real tool output in follow-up prompts, prevents duplicate read-only loops, and surfaces maxSteps in dialogue', async () => {
    const promptWithOutput = buildUserPrompt({
      agentId: 'coding',
      agentName: 'Coding Agent',
      role: 'TypeScript',
      instruction: 'Build site',
      stepIndex: 1,
      observations: [
        {
          toolName: 'list_dir',
          status: 'executed',
          summary: 'Listed 2 entries',
          output: '[FILE] README.md\n[FILE] style.css'
        }
      ]
    });
    expect(promptWithOutput).toContain('[FILE] style.css');

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bavanexus-p5-loop-'));
    try {
      const wm = new WorkspaceManager(tmpDir);
      const root = wm.ensureIsolatedWorkspace('coding', { 'README.md': '# Hello' });
      const tools = new ToolSystem(wm);
      const logs: string[] = [];

      const loopingProvider: ModelProvider = {
        id: 'loop-mock',
        label: 'Loop Mock',
        isSandbox: true,
        planNextStep: async () => ({
          assistantText: 'Listing directory again...',
          toolCall: { toolName: 'list_dir', args: { path: '.' } },
          done: false,
          tokensUsed: 10
        })
      };

      const core = new AgentCore(
        {
          id: 'coding',
          name: 'Coding Agent',
          role: 'TypeScript',
          model: 'mock',
          workspaceRoot: root,
          maxSteps: 3
        },
        loopingProvider,
        tools,
        {
          onStateChange: () => {},
          onLog: (entry) => logs.push(entry.message)
        }
      );

      core.startRun('Create site');
      const finalSnap = await core.waitForCompletion();

      expect(logs.some((l) => l.includes('Loop guard prevented duplicate list_dir call'))).toBe(true);
      expect(
        finalSnap.messages.some((m) => m.text.includes('Reached maximum step budget (3 steps)'))
      ).toBe(true);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('terminates a running run_shell process promptly when AbortSignal fires', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bavanexus-p5-abort-'));
    try {
      const wm = new WorkspaceManager(tmpDir);
      wm.ensureIsolatedWorkspace('coding');
      const tools = new ToolSystem(wm);

      const controller = new AbortController();
      const longCmd = process.platform === 'win32' ? 'Start-Sleep -Seconds 10' : 'sleep 10';
      const startedAt = Date.now();

      const timer = setTimeout(() => controller.abort(), 200);
      try {
        const res = await tools.execute(
          'run_shell',
          { agentId: 'coding', sandboxMode: false, signal: controller.signal },
          { command: longCmd }
        );
        const elapsedMs = Date.now() - startedAt;

        expect(res.ok).toBe(false);
        expect(res.summary).toContain('Aborted');
        expect(elapsedMs).toBeLessThan(5000);
      } finally {
        clearTimeout(timer);
      }
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
