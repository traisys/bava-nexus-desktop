import fs from 'fs';
import path from 'path';
import {
  sanitizeCollectionCreate,
  sanitizeRagSearchInput,
  type RagCollection,
  type RagDocument,
  type RagSearchHit
} from '@shared/ragTypes';
import { RagRepository } from '../../storage/ragRepo';

const MAX_INGEST_BYTES = 2 * 1024 * 1024; // 2 MB per document

export function tokenizeText(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}_-]+/gu, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 2);
}

export function computeTermFrequency(text: string): Record<string, number> {
  const tokens = tokenizeText(text);
  const counts: Record<string, number> = {};
  for (const token of tokens) {
    counts[token] = (counts[token] ?? 0) + 1;
  }
  return counts;
}

export function chunkDocumentText(text: string, chunkSize = 600, overlap = 100): string[] {
  const normalized = text.replace(/\r\n/g, '\n').trim();
  if (!normalized) {
    return [];
  }
  if (normalized.length <= chunkSize) {
    return [normalized];
  }

  const chunks: string[] = [];
  let start = 0;
  const step = Math.max(100, chunkSize - overlap);

  while (start < normalized.length) {
    let end = Math.min(normalized.length, start + chunkSize);
    if (end < normalized.length) {
      const breakIdx = normalized.lastIndexOf('\n', end);
      const spaceIdx = normalized.lastIndexOf(' ', end);
      if (breakIdx > start + chunkSize * 0.55) {
        end = breakIdx;
      } else if (spaceIdx > start + chunkSize * 0.65) {
        end = spaceIdx;
      }
    }

    const slice = normalized.slice(start, end).trim();
    if (slice.length > 0) {
      chunks.push(slice);
    }
    if (end >= normalized.length) {
      break;
    }
    start = Math.max(start + 1, end - overlap);
    if (chunks.length >= 400) {
      break;
    }
    if (start >= normalized.length) {
      break;
    }
    void step;
  }

  return chunks;
}

function extractReadableTextFromBuffer(filePath: string, buf: Buffer): string {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.pdf') {
    const raw = buf.toString('latin1');
    const matches = raw.match(/\(([^()]{4,240})\)/g) ?? [];
    const cleaned = matches
      .map((m) => m.slice(1, -1).replace(/\\[nrt]/g, ' ').replace(/[^\x20-\x7E]/g, ' '))
      .join('\n')
      .replace(/\s+/g, ' ')
      .trim();
    const readableTokens = tokenizeText(cleaned);
    if (cleaned.length < 30 || readableTokens.length < 4) {
      throw new Error(
        `Unable to extract readable text from PDF "${path.basename(filePath)}". Compressed or scanned PDFs require exporting to .txt/.md first.`
      );
    }
    return cleaned;
  }
  return buf.toString('utf-8');
}

const STARTER_DOCS: ReadonlyArray<{ fileName: string; content: string }> = [
  {
    fileName: 'BavaNexus_Security_Guardrails.md',
    content: [
      '# BavaNexus Security Guardrails',
      '',
      'BavaNexus Desktop executes real tools against local workspaces. Every agent run enforces:',
      '1. Workspace Sandboxing: SandboxGuard resolves canonical paths and blocks ../ path traversal and symlink escapes.',
      '2. Explicit Approval Gate: Risky shell commands (run_shell) and destructive deletions pause for operator Approve / Deny unless configured via PermissionMode.',
      '3. Encrypted Credentials: API keys are encrypted via Electron safeStorage in the Main process and never saved in plaintext SQLite or logs.',
      '4. No Silent Paid Fallback: Sandbox and local Ollama/LM Studio models never silently switch to paid cloud APIs.'
    ].join('\n')
  },
  {
    fileName: 'BavaNexus_Architecture_Summary.md',
    content: [
      '# BavaNexus Modular Monolith Architecture',
      '',
      'BavaNexus Desktop separates the Electron Main process (SQLite, safeStorage, AgentCore, ToolSystem, WorkspaceManager, ModelProviderGateway, RagEngine) from the React + MUI Renderer process via a strictly typed preload bridge.',
      '',
      'Supported providers include Sandbox Mode, OpenAI, Google Gemini, Anthropic Claude, NVIDIA NIM, OpenRouter, and Custom OpenAI-compatible endpoints (Ollama, LM Studio).',
      'Local RAG indexes Markdown, TXT, JSON, source code, CSV, and PDF text completely locally without external Python runtimes.'
    ].join('\n')
  }
];

export class RagEngine {
  constructor(private readonly repo: RagRepository) {}

  listCollections(): RagCollection[] {
    const existing = this.repo.listCollections();
    if (existing.length === 0) {
      const created = this.repo.createCollection(
        'BavaNexus Knowledge Base',
        'Built-in local architecture & security reference docs'
      );
      for (const doc of STARTER_DOCS) {
        this.ingestText(created.id, doc.fileName, doc.content, `builtin://${doc.fileName}`);
      }
      return this.repo.listCollections();
    }
    return existing;
  }

  createCollection(name: unknown, description?: unknown): RagCollection {
    const valid = sanitizeCollectionCreate(name, description);
    return this.repo.createCollection(valid.name, valid.description);
  }

  deleteCollection(collectionId: string): void {
    this.repo.deleteCollection(collectionId);
  }

  listDocuments(collectionId: string): RagDocument[] {
    return this.repo.listDocuments(collectionId);
  }

  deleteDocument(documentId: string): void {
    this.repo.deleteDocument(documentId);
  }

  ingestText(
    collectionId: string,
    fileName: string,
    content: string,
    sourcePath = ''
  ): RagDocument {
    const col = this.repo.getCollection(collectionId);
    if (!col) {
      throw new Error(`RAG collection not found: ${collectionId}`);
    }
    const rawChunks = chunkDocumentText(content);
    const prepared = rawChunks.map((chunk) => ({
      content: chunk,
      terms: computeTermFrequency(chunk)
    }));
    return this.repo.saveDocumentWithChunks(
      collectionId,
      fileName,
      sourcePath,
      Buffer.byteLength(content, 'utf-8'),
      prepared
    );
  }

  private prepareFilePayload(filePath: string): {
    fileName: string;
    resolvedPath: string;
    sizeBytes: number;
    chunks: Array<{ content: string; terms: Record<string, number> }>;
  } {
    const resolvedPath = path.resolve(filePath);
    if (!fs.existsSync(resolvedPath) || !fs.statSync(resolvedPath).isFile()) {
      throw new Error(`Document not found: ${filePath}`);
    }
    const stat = fs.statSync(resolvedPath);
    if (stat.size > MAX_INGEST_BYTES) {
      throw new Error(`File exceeds 2 MB local RAG limit: ${path.basename(resolvedPath)}`);
    }
    const buf = fs.readFileSync(resolvedPath);
    const text = extractReadableTextFromBuffer(resolvedPath, buf);
    const rawChunks = chunkDocumentText(text);
    if (rawChunks.length === 0) {
      throw new Error(`Document "${path.basename(resolvedPath)}" contains no indexable text.`);
    }
    return {
      fileName: path.basename(resolvedPath),
      resolvedPath,
      sizeBytes: Buffer.byteLength(text, 'utf-8'),
      chunks: rawChunks.map((chunk) => ({
        content: chunk,
        terms: computeTermFrequency(chunk)
      }))
    };
  }

  ingestFile(collectionId: string, filePath: string): RagDocument {
    const col = this.repo.getCollection(collectionId);
    if (!col) {
      throw new Error(`RAG collection not found: ${collectionId}`);
    }
    const prepared = this.prepareFilePayload(filePath);
    return this.repo.saveDocumentWithChunks(
      collectionId,
      prepared.fileName,
      prepared.resolvedPath,
      prepared.sizeBytes,
      prepared.chunks
    );
  }

  reindexCollection(collectionId: string): RagCollection {
    const col = this.repo.getCollection(collectionId);
    if (!col) {
      throw new Error(`RAG collection not found: ${collectionId}`);
    }
    const docs = this.repo.listDocuments(collectionId);
    for (const doc of docs) {
      if (
        doc.sourcePath &&
        !doc.sourcePath.startsWith('builtin://') &&
        fs.existsSync(doc.sourcePath)
      ) {
        try {
          // Prepare new chunks first; only replace old document atomically if parsing succeeds
          const prepared = this.prepareFilePayload(doc.sourcePath);
          this.repo.replaceDocumentWithChunks(
            doc.id,
            collectionId,
            prepared.fileName,
            prepared.resolvedPath,
            prepared.sizeBytes,
            prepared.chunks
          );
        } catch {
          // Preserve existing indexed document when re-reading or parsing fails
        }
      }
    }
    return this.repo.getCollection(collectionId) ?? col;
  }

  search(input: unknown): RagSearchHit[] {
    const { query, collectionId, topK } = sanitizeRagSearchInput(input);
    const chunks = this.repo.listChunks(collectionId);
    if (chunks.length === 0) {
      return [];
    }

    const queryTokens = tokenizeText(query);
    if (queryTokens.length === 0) {
      return [];
    }

    const queryTf = computeTermFrequency(query);
    const totalDocs = chunks.length;

    // Document frequency per query term
    const df: Record<string, number> = {};
    for (const term of Object.keys(queryTf)) {
      let count = 0;
      for (const chunk of chunks) {
        if ((chunk.terms[term] ?? 0) > 0) {
          count += 1;
        }
      }
      df[term] = count;
    }

    const lowerQuery = query.toLowerCase();
    const scored: RagSearchHit[] = [];

    for (const chunk of chunks) {
      let dot = 0;
      let queryNormSq = 0;
      let chunkNormSq = 0;

      for (const [term, qFreq] of Object.entries(queryTf)) {
        const idf = Math.log((totalDocs + 1) / ((df[term] ?? 0) + 1)) + 1;
        const qWeight = qFreq * idf;
        const cWeight = (chunk.terms[term] ?? 0) * idf;
        dot += qWeight * cWeight;
        queryNormSq += qWeight * qWeight;
      }

      for (const freq of Object.values(chunk.terms)) {
        chunkNormSq += freq * freq;
      }

      const denom = Math.sqrt(queryNormSq) * Math.sqrt(chunkNormSq);
      let score = denom > 0 ? dot / denom : 0;

      // Boost exact phrase matches for high precision
      if (chunk.content.toLowerCase().includes(lowerQuery)) {
        score = Math.min(1, score + 0.35);
      }

      if (score > 0) {
        scored.push({
          chunkId: chunk.id,
          documentId: chunk.documentId,
          collectionId: chunk.collectionId,
          fileName: chunk.fileName,
          chunkIndex: chunk.chunkIndex,
          score: Math.round(Math.min(1, score) * 1000) / 1000,
          content: chunk.content
        });
      }
    }

    return scored.sort((a, b) => b.score - a.score).slice(0, topK);
  }
}
