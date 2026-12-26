import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TOOL_POLICY,
  redactSecrets,
  requiresToolApproval,
  SandboxGuard,
  SandboxViolationError
} from '../../src/main/domain/security/sandboxGuard';

describe('SandboxGuard & secret redaction', () => {
  it('resolves valid paths within workspace root and blocks traversal escapes', () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'bavanexus-guard-'));
    try {
      const safe = SandboxGuard.resolveSafePath(tmpRoot, 'src/agent_core.ts');
      expect(safe).toBe(path.resolve(tmpRoot, 'src/agent_core.ts'));

      expect(() => SandboxGuard.resolveSafePath(tmpRoot, '../outside.txt')).toThrow(
        SandboxViolationError
      );
      expect(() => SandboxGuard.resolveSafePath(tmpRoot, '../../Windows/System32')).toThrow(
        SandboxViolationError
      );
      expect(() => SandboxGuard.resolveSafePath(tmpRoot, 'file\0.txt')).toThrow(
        SandboxViolationError
      );

      const outsideAbsolute = path.resolve(tmpRoot, '..', 'external-secret.env');
      expect(() => SandboxGuard.resolveSafePath(tmpRoot, outsideAbsolute)).toThrow(
        SandboxViolationError
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it('redacts OpenAI, Anthropic, Gemini, GitHub, and Bearer tokens from log strings', () => {
    const raw =
      'Keys: sk-test-1234567890abcdef, sk-ant-api03-abcdef123456, AIzaSyD1234567890abcdefghijk, Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.payload';
    const clean = redactSecrets(raw);

    expect(clean).not.toContain('sk-test-1234567890abcdef');
    expect(clean).not.toContain('sk-ant-api03-abcdef123456');
    expect(clean).not.toContain('AIzaSyD1234567890abcdefghijk');
    expect(clean).not.toContain('eyJhbGciOiJIUzI1NiJ9');
    expect(clean).toContain('[REDACTED]');
    expect(clean).toContain('Bearer [REDACTED]');
  });

  it('enforces default risk-tier approval policy', () => {
    expect(requiresToolApproval('read-only', DEFAULT_TOOL_POLICY)).toBe(false);
    expect(requiresToolApproval('write', DEFAULT_TOOL_POLICY)).toBe(true);
    expect(requiresToolApproval('exec', DEFAULT_TOOL_POLICY)).toBe(true);
  });
});
