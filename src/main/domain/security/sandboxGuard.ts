import fs from 'fs';
import path from 'path';
import type { ToolRiskTier } from '@shared/agentTypes';
import type { PermissionMode } from '@shared/types';

export class SandboxViolationError extends Error {
  constructor(
    message: string,
    public readonly requestedPath: string,
    public readonly workspaceRoot: string
  ) {
    super(message);
    this.name = 'SandboxViolationError';
  }
}

export interface ToolPolicyConfig {
  autoApproveReadOnly: boolean;
  autoApproveWrite: boolean;
  requireShellApproval: boolean;
  enforceWorkspaceSandbox: boolean;
}

export const DEFAULT_TOOL_POLICY: ToolPolicyConfig = {
  autoApproveReadOnly: true,
  autoApproveWrite: false,
  requireShellApproval: true,
  enforceWorkspaceSandbox: true
};

export function policyFromPermissionMode(mode: PermissionMode): ToolPolicyConfig {
  switch (mode) {
    case 'strict':
      return {
        autoApproveReadOnly: true,
        autoApproveWrite: false,
        requireShellApproval: true,
        enforceWorkspaceSandbox: true
      };
    case 'auto-edit':
      return {
        autoApproveReadOnly: true,
        autoApproveWrite: true,
        requireShellApproval: true,
        enforceWorkspaceSandbox: true
      };
    case 'full-auto':
      return {
        autoApproveReadOnly: true,
        autoApproveWrite: true,
        requireShellApproval: false,
        enforceWorkspaceSandbox: true
      };
  }
}

const SECRET_PATTERNS: RegExp[] = [
  /\bsk-ant-[A-Za-z0-9_-]{10,}\b/g,
  /\bsk-or-v1-[A-Za-z0-9_-]{10,}\b/g,
  /\bnvapi-[A-Za-z0-9_-]{10,}\b/g,
  /\bsk-(?:proj-|test-)?[A-Za-z0-9_-]{12,}\b/g,
  /\bAIza[0-9A-Za-z_-]{20,}\b/g,
  /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/g,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g,
  /(Bearer\s+)[A-Za-z0-9._~+/=-]{12,}/gi
];

export function redactSecrets(input: string): string {
  let sanitized = input;
  for (const pattern of SECRET_PATTERNS) {
    sanitized = sanitized.replace(pattern, (_match, prefix: string | undefined) => {
      if (typeof prefix === 'string' && prefix.toLowerCase().startsWith('bearer')) {
        return `${prefix}[REDACTED]`;
      }
      return '[REDACTED]';
    });
  }
  return sanitized;
}

export function requiresToolApproval(
  riskTier: ToolRiskTier,
  policy: ToolPolicyConfig = DEFAULT_TOOL_POLICY,
  toolName?: string
): boolean {
  if (riskTier === 'read-only') {
    return !policy.autoApproveReadOnly;
  }
  if (riskTier === 'exec') {
    return policy.requireShellApproval;
  }
  if (toolName === 'delete_file') {
    return policy.requireShellApproval;
  }
  return !policy.autoApproveWrite;
}

export class SandboxGuard {
  static resolveSafePath(workspaceRoot: string, targetPath: string): string {
    if (!workspaceRoot || workspaceRoot.includes('\0')) {
      throw new SandboxViolationError('Invalid workspace root', targetPath, workspaceRoot);
    }
    if (targetPath.includes('\0')) {
      throw new SandboxViolationError(
        'Null byte detected in requested path',
        targetPath,
        workspaceRoot
      );
    }

    const canonicalRoot = path.resolve(workspaceRoot);
    const resolvedTarget = path.resolve(canonicalRoot, targetPath);

    if (!SandboxGuard.isWithinRoot(canonicalRoot, resolvedTarget)) {
      throw new SandboxViolationError(
        `Path traversal blocked: "${targetPath}" escapes workspace root`,
        targetPath,
        canonicalRoot
      );
    }

    // If the root and target (or its parent) exist on disk, verify realpath against symlinks
    if (fs.existsSync(canonicalRoot)) {
      const realRoot = fs.realpathSync(canonicalRoot);
      const existingPath = SandboxGuard.findNearestExistingPath(resolvedTarget);
      if (existingPath) {
        const realExisting = fs.realpathSync(existingPath);
        if (!SandboxGuard.isWithinRoot(realRoot, realExisting)) {
          throw new SandboxViolationError(
            `Symlink escape blocked: "${targetPath}" resolves outside workspace root`,
            targetPath,
            realRoot
          );
        }
      }
    }

    return resolvedTarget;
  }

  private static isWithinRoot(root: string, candidate: string): boolean {
    const normalizedRoot = process.platform === 'win32' ? root.toLowerCase() : root;
    const normalizedCandidate =
      process.platform === 'win32' ? candidate.toLowerCase() : candidate;
    const relative = path.relative(normalizedRoot, normalizedCandidate);
    return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
  }

  private static findNearestExistingPath(candidate: string): string | null {
    let current = candidate;
    for (let depth = 0; depth < 32; depth += 1) {
      if (fs.existsSync(current)) {
        return current;
      }
      const parent = path.dirname(current);
      if (parent === current) {
        return null;
      }
      current = parent;
    }
    return null;
  }
}
