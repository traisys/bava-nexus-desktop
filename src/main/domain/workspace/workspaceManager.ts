import fs from 'fs';
import path from 'path';
import type { WorkspaceFileEntry } from '@shared/agentTypes';
import { SandboxGuard } from '../security/sandboxGuard';

const IGNORED_DIRS = new Set(['.git', 'node_modules', 'out', 'dist', 'test-results']);
const MAX_READ_BYTES = 256 * 1024;

export class WorkspaceManager {
  private readonly roots = new Map<string, string>();
  private readonly defaultRoot: string;

  constructor(defaultRoot: string) {
    this.defaultRoot = path.resolve(defaultRoot);
  }

  getWorkspaceRoot(agentId: string): string {
    return this.roots.get(agentId) ?? this.defaultRoot;
  }

  setWorkspaceRoot(agentId: string, directoryPath: string): string {
    const resolved = path.resolve(directoryPath);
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
}
