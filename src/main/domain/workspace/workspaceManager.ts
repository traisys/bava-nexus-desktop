import fs from 'fs';
import path from 'path';
import type { WorkspaceFileEntry } from '@shared/agentTypes';
import { SandboxGuard, SandboxViolationError } from '../security/sandboxGuard';

const IGNORED_DIRS = new Set(['.git', 'node_modules', 'out', 'dist', 'test-results']);
const MAX_READ_BYTES = 256 * 1024;

export class WorkspaceManager {
  private readonly roots = new Map<string, string>();
  private readonly writeLocks = new Map<string, string>();
  private readonly baseRoot: string;

  constructor(baseRoot: string) {
    this.baseRoot = path.resolve(baseRoot);
  }

  private normalizeLockKey(dirPath: string): string {
    const resolved = path.resolve(dirPath);
    return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
  }

  acquireWriteLock(agentId: string): void {
    const root = this.getWorkspaceRoot(agentId);
    const key = this.normalizeLockKey(root);
    const currentOwner = this.writeLocks.get(key);
    if (currentOwner && currentOwner !== agentId) {
      throw new SandboxViolationError(
        `Workspace "${root}" is currently locked for writing by agent "${currentOwner}".`,
        root,
        root
      );
    }
    this.writeLocks.set(key, agentId);
  }

  releaseWriteLock(agentId: string): void {
    for (const [key, owner] of this.writeLocks.entries()) {
      if (owner === agentId) {
        this.writeLocks.delete(key);
      }
    }
  }

  getWriteLockOwner(agentId: string): string | null {
    const root = this.getWorkspaceRoot(agentId);
    return this.writeLocks.get(this.normalizeLockKey(root)) ?? null;
  }

  getBaseRoot(): string {
    return this.baseRoot;
  }

  ensureIsolatedWorkspace(agentId: string, seedFiles?: Record<string, string>): string {
    const safeSegment = agentId.replace(/[^a-zA-Z0-9_-]/g, '_');
    if (!safeSegment) {
      throw new SandboxViolationError(
        'Invalid agent id for workspace isolation.',
        agentId,
        this.baseRoot
      );
    }

    const isolatedDir = SandboxGuard.resolveSafePath(this.baseRoot, safeSegment);
    if (!fs.existsSync(isolatedDir)) {
      fs.mkdirSync(isolatedDir, { recursive: true });
    }

    this.roots.set(agentId, isolatedDir);

    if (seedFiles) {
      for (const [relativePath, content] of Object.entries(seedFiles)) {
        const targetFile = SandboxGuard.resolveSafePath(isolatedDir, relativePath);
        if (!fs.existsSync(targetFile)) {
          const parent = path.dirname(targetFile);
          if (!fs.existsSync(parent)) {
            fs.mkdirSync(parent, { recursive: true });
          }
          fs.writeFileSync(targetFile, content, 'utf-8');
        }
      }
    }

    return isolatedDir;
  }

  getWorkspaceRoot(agentId: string): string {
    const assigned = this.roots.get(agentId);
    if (!assigned) {
      throw new SandboxViolationError(
        `Agent "${agentId}" does not have an assigned isolated workspace root.`,
        agentId,
        this.baseRoot
      );
    }
    return assigned;
  }

  setWorkspaceRoot(agentId: string, directoryPath: string): string {
    const resolved = path.resolve(directoryPath);
    if (!fs.existsSync(resolved)) {
      fs.mkdirSync(resolved, { recursive: true });
    }
    this.roots.set(agentId, resolved);
    return resolved;
  }

  listFiles(agentId: string, subPath = '.', maxEntries = 60): WorkspaceFileEntry[] {
    const root = this.getWorkspaceRoot(agentId);
    const targetDir = SandboxGuard.resolveSafePath(root, subPath);

    if (!fs.existsSync(targetDir) || !fs.statSync(targetDir).isDirectory()) {
      return [];
    }

    const results: WorkspaceFileEntry[] = [];
    const walk = (dir: string, depth: number): void => {
      if (results.length >= maxEntries || depth > 3) {
        return;
      }
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        if (results.length >= maxEntries) {
          return;
        }
        if (IGNORED_DIRS.has(entry.name)) {
          continue;
        }
        const fullPath = path.join(dir, entry.name);
        const relPath = path.relative(root, fullPath).replace(/\\/g, '/');

        if (entry.isDirectory()) {
          results.push({
            relativePath: relPath,
            name: entry.name,
            type: 'directory',
            sizeBytes: 0
          });
          walk(fullPath, depth + 1);
        } else if (entry.isFile()) {
          const stat = fs.statSync(fullPath);
          results.push({
            relativePath: relPath,
            name: entry.name,
            type: 'file',
            sizeBytes: stat.size
          });
        }
      }
    };

    walk(targetDir, 0);
    return results;
  }

  readFile(agentId: string, relativePath: string): { path: string; content: string; lines: number } {
    const root = this.getWorkspaceRoot(agentId);
    const safePath = SandboxGuard.resolveSafePath(root, relativePath);

    if (!fs.existsSync(safePath) || !fs.statSync(safePath).isFile()) {
      throw new Error(`File not found in workspace: ${relativePath}`);
    }

    const stat = fs.statSync(safePath);
    if (stat.size > MAX_READ_BYTES) {
      throw new Error(`File exceeds ${MAX_READ_BYTES} byte read limit: ${relativePath}`);
    }

    const content = fs.readFileSync(safePath, 'utf-8');
    const lines = content.split(/\r?\n/).length;
    return {
      path: path.relative(root, safePath).replace(/\\/g, '/'),
      content,
      lines
    };
  }

  writeFile(agentId: string, relativePath: string, content: string): { path: string; bytes: number } {
    const root = this.getWorkspaceRoot(agentId);
    const safePath = SandboxGuard.resolveSafePath(root, relativePath);
    const parent = path.dirname(safePath);

    if (!fs.existsSync(parent)) {
      fs.mkdirSync(parent, { recursive: true });
    }

    fs.writeFileSync(safePath, content, 'utf-8');
    return {
      path: path.relative(root, safePath).replace(/\\/g, '/'),
      bytes: Buffer.byteLength(content, 'utf-8')
    };
  }

  deleteFile(agentId: string, relativePath: string): { path: string } {
    const root = this.getWorkspaceRoot(agentId);
    const safePath = SandboxGuard.resolveSafePath(root, relativePath);
    if (path.resolve(safePath) === path.resolve(root)) {
      throw new SandboxViolationError('Cannot delete workspace root directory.', relativePath, root);
    }
    if (!fs.existsSync(safePath) || !fs.statSync(safePath).isFile()) {
      throw new Error(`File not found in workspace: ${relativePath}`);
    }
    fs.unlinkSync(safePath);
    return { path: path.relative(root, safePath).replace(/\\/g, '/') };
  }

  searchFiles(
    agentId: string,
    query: string,
    maxMatches = 30
  ): Array<{ path: string; line: number; preview: string }> {
    const root = this.getWorkspaceRoot(agentId);
    const needle = query.trim().toLowerCase();
    if (!needle) {
      return [];
    }

    const files = this.listFiles(agentId, '.', 120).filter((f) => f.type === 'file');
    const matches: Array<{ path: string; line: number; preview: string }> = [];

    for (const entry of files) {
      if (matches.length >= maxMatches) {
        break;
      }
      if (entry.sizeBytes > MAX_READ_BYTES) {
        continue;
      }
      try {
        const fullPath = SandboxGuard.resolveSafePath(root, entry.relativePath);
        const content = fs.readFileSync(fullPath, 'utf-8');
        if (content.includes('\0')) {
          continue;
        }
        const lines = content.split(/\r?\n/);
        for (let i = 0; i < lines.length && matches.length < maxMatches; i += 1) {
          if (lines[i].toLowerCase().includes(needle)) {
            matches.push({
              path: entry.relativePath,
              line: i + 1,
              preview: lines[i].trim().slice(0, 140)
            });
          }
        }
      } catch {
        // Skip unreadable files
      }
    }

    return matches;
  }
}
