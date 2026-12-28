import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import type { WorkspaceFileContent, WorkspaceFileEntry } from '@shared/agentTypes';
import { SandboxGuard, SandboxViolationError } from '../security/sandboxGuard';

const IGNORED_DIRS = new Set(['.git', 'node_modules', 'out', 'dist', 'release', 'test-results']);
const MAX_READ_BYTES = 2 * 1024 * 1024;
const BINARY_EXTENSIONS = new Set([
  '.doc',
  '.docx',
  '.pdf',
  '.xls',
  '.xlsx',
  '.ppt',
  '.pptx',
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.ico',
  '.bmp',
  '.zip',
  '.rar',
  '.7z',
  '.tar',
  '.gz',
  '.exe',
  '.dll',
  '.bin',
  '.wasm',
  '.db',
  '.sqlite',
  '.mp3',
  '.mp4',
  '.wav',
  '.avi'
]);

const OLE_NOISE_PATTERNS = [
  /^Root Entry$/i,
  /^WordDocument$/i,
  /^[01]Table$/i,
  /^SummaryInformation$/i,
  /^DocumentSummaryInformation$/i,
  /^CompObj$/i,
  /^Microsoft Word/i,
  /^Times New Roman$/i,
  /^Calibri$/i,
  /^Cambria$/i,
  /^Normal$/i,
  /^Default Paragraph Font$/i,
  /^bjbj/i
];

function isReadableWordChar(code: number): boolean {
  if (code === 0x09 || code === 0x0a || code === 0x0d) return true;
  if (code >= 0x20 && code <= 0x7e) return true;
  if (code >= 0x00a0 && code <= 0x024f) return true;
  if (code >= 0x0400 && code <= 0x04ff) return true;
  if (code >= 0x2010 && code <= 0x2026) return true;
  return false;
}

function isOleMetadataNoise(line: string): boolean {
  const trimmed = line.trim();
  if (trimmed.length < 4) return true;
  return OLE_NOISE_PATTERNS.some((re) => re.test(trimmed));
}

export function extractLegacyDocText(buf: Buffer): string {
  const utf16Runs: string[] = [];
  let current: number[] = [];

  const flushRun = (): void => {
    if (current.length >= 16) {
      const text = String.fromCharCode(...current)
        .replace(/\r\n?/g, '\n')
        .replace(/[ \t]{2,}/g, ' ')
        .trim();
      const hasLetters = /[A-Za-z\u00C0-\u024F\u0400-\u04FF]{3,}/.test(text);
      if (hasLetters && !isOleMetadataNoise(text)) {
        utf16Runs.push(text);
      }
    }
    current = [];
  };

  for (let i = 0; i + 1 < buf.length; i += 2) {
    const code = buf.readUInt16LE(i);
    if (isReadableWordChar(code)) {
      current.push(code);
    } else {
      flushRun();
    }
  }
  flushRun();

  const utf16Joined = utf16Runs.join('\n\n').trim();
  if (utf16Joined.length >= 40) {
    return utf16Joined.slice(0, 120_000);
  }

  try {
    const decoded = new TextDecoder('windows-1251').decode(buf);
    const cpRuns = decoded
      .split(/[\x00-\x08\x0b\x0c\x0e-\x1f\uFFFD]+/)
      .map((s) => s.replace(/\r\n?/g, '\n').replace(/[ \t]{2,}/g, ' ').trim())
      .filter((s) => {
        if (s.length < 32 || isOleMetadataNoise(s)) return false;
        const cleanChars = (
          s.match(/[A-Za-z0-9\u0400-\u04FF\s.,:;!?()"'\-—–/%+*=<>[\]{}]/g) ?? []
        ).length;
        const words = s.match(/[A-Za-z\u0400-\u04FF]{3,}/g) ?? [];
        return cleanChars / s.length >= 0.88 && words.length >= 4;
      });
    return cpRuns.join('\n\n').trim().slice(0, 120_000);
  } catch {
    return '';
  }
}

export function extractDocxText(buf: Buffer): string {
  let offset = 0;
  while (offset + 30 < buf.length) {
    if (buf.readUInt32LE(offset) !== 0x04034b50) {
      break;
    }
    const compressionMethod = buf.readUInt16LE(offset + 8);
    const compressedSize = buf.readUInt32LE(offset + 18);
    const fileNameLength = buf.readUInt16LE(offset + 26);
    const extraLength = buf.readUInt16LE(offset + 28);
    const nameStart = offset + 30;
    const fileName = buf.subarray(nameStart, nameStart + fileNameLength).toString('utf8');
    const dataStart = nameStart + fileNameLength + extraLength;
    const dataEnd = dataStart + compressedSize;

    if (fileName === 'word/document.xml' && compressedSize > 0 && dataEnd <= buf.length) {
      const payload = buf.subarray(dataStart, dataEnd);
      const xmlBuf =
        compressionMethod === 8
          ? zlib.inflateRawSync(payload)
          : compressionMethod === 0
            ? payload
            : null;
      if (!xmlBuf) return '';
      return xmlBuf
        .toString('utf8')
        .replace(/<\/w:p>/g, '\n')
        .replace(/<w:tab\/>/g, '\t')
        .replace(/<[^>]+>/g, '')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/\n{3,}/g, '\n\n')
        .trim()
        .slice(0, 120_000);
    }

    if (compressedSize === 0) break;
    offset = dataEnd;
  }
  return '';
}

function decodeTextBuffer(buf: Buffer): { content: string; encoding: string } {
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) {
    return { content: new TextDecoder('utf-16le').decode(buf.subarray(2)), encoding: 'utf-16le' };
  }
  if (buf.length >= 2 && buf[0] === 0xfe && buf[1] === 0xff) {
    return { content: new TextDecoder('utf-16be').decode(buf.subarray(2)), encoding: 'utf-16be' };
  }
  try {
    return { content: new TextDecoder('utf-8', { fatal: true }).decode(buf), encoding: 'utf-8' };
  } catch {
    try {
      return { content: new TextDecoder('windows-1251').decode(buf), encoding: 'windows-1251' };
    } catch {
      return { content: buf.toString('utf-8'), encoding: 'utf-8' };
    }
  }
}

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

  readFile(agentId: string, relativePath: string): WorkspaceFileContent {
    const root = this.getWorkspaceRoot(agentId);
    const safePath = SandboxGuard.resolveSafePath(root, relativePath);

    if (!fs.existsSync(safePath) || !fs.statSync(safePath).isFile()) {
      throw new Error(`File not found in workspace: ${relativePath}`);
    }

    const stat = fs.statSync(safePath);
    if (stat.size > MAX_READ_BYTES) {
      throw new Error(`File exceeds ${MAX_READ_BYTES} byte read limit: ${relativePath}`);
    }

    const relPath = path.relative(root, safePath).replace(/\\/g, '/');
    const ext = path.extname(safePath).toLowerCase();
    const buf = fs.readFileSync(safePath);

    if (ext === '.doc') {
      const extracted = extractLegacyDocText(buf);
      const content = extracted || '';
      return {
        path: relPath,
        content,
        lines: content ? content.split(/\r?\n/).length : 0,
        readOnly: true,
        isBinary: true,
        encoding: 'doc-preview',
        notice:
          'Binary Word document (.doc) — Read-Only Preview. Saving is disabled to protect the original file.'
      };
    }

    if (ext === '.docx') {
      const extracted = extractDocxText(buf);
      const content = extracted || '';
      return {
        path: relPath,
        content,
        lines: content ? content.split(/\r?\n/).length : 0,
        readOnly: true,
        isBinary: true,
        encoding: 'docx-preview',
        notice:
          'Word document (.docx) — Read-Only Preview. Saving is disabled to protect the original file.'
      };
    }

    const hasUtf16Bom =
      buf.length >= 2 &&
      ((buf[0] === 0xff && buf[1] === 0xfe) || (buf[0] === 0xfe && buf[1] === 0xff));
    const hasNullByte = !hasUtf16Bom && buf.subarray(0, Math.min(buf.length, 8192)).includes(0x00);

    if (BINARY_EXTENSIONS.has(ext) || hasNullByte) {
      return {
        path: relPath,
        content: '',
        lines: 0,
        readOnly: true,
        isBinary: true,
        encoding: 'binary',
        notice: `Binary file (${ext || 'binary'}, ${(stat.size / 1024).toFixed(1)} KB) — text editing is disabled to prevent file corruption.`
      };
    }

    const { content, encoding } = decodeTextBuffer(buf);
    const lines = content.split(/\r?\n/).length;
    return {
      path: relPath,
      content,
      lines,
      readOnly: false,
      isBinary: false,
      encoding
    };
  }

  writeFile(agentId: string, relativePath: string, content: string): { path: string; bytes: number } {
    const root = this.getWorkspaceRoot(agentId);
    const safePath = SandboxGuard.resolveSafePath(root, relativePath);
    const ext = path.extname(safePath).toLowerCase();
    if (BINARY_EXTENSIONS.has(ext)) {
      throw new Error(
        `Cannot overwrite binary file "${relativePath}" through the text editor (protected by WorkspaceManager).`
      );
    }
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
