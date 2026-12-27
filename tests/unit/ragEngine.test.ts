import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { chunkDocumentText, RagEngine } from '../../src/main/domain/rag/ragEngine';
import { ToolSystem } from '../../src/main/domain/tools/toolSystem';
import { WorkspaceManager } from '../../src/main/domain/workspace/workspaceManager';
import { BavaDatabase } from '../../src/main/storage/database';
import { RagRepository } from '../../src/main/storage/ragRepo';

describe('Phase 6 — Local Knowledge & RAG Engine', () => {
  it('chunks long documents with overlap without dropping content', () => {
    const longText = Array.from({ length: 18 }, (_, i) => `Paragraph ${i + 1}: BavaNexus local RAG indexing test content.`).join('\n\n');
    const chunks = chunkDocumentText(longText, 300, 60);
    expect(chunks.length).toBeGreaterThan(2);
    expect(chunks[0]).toContain('Paragraph 1');
    expect(chunks[chunks.length - 1]).toContain('Paragraph 18');
  });

  it('seeds default collection, ingests real disk files, supports EN/RU search, and powers rag_search tool', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bavanexus-p6-rag-'));
    const sampleDocPath = path.join(tmpDir, 'deployment_notes.md');
    fs.writeFileSync(
      sampleDocPath,
      [
        '# Deployment Notes',
        '',
        'BavaNexus packages into Windows NSIS and Portable executables via electron-builder.',
        'Безопасность: API ключи шифруются локально через safeStorage.'
      ].join('\n'),
      'utf-8'
    );

    try {
      const db = await BavaDatabase.open(path.join(tmpDir, 'rag.db'));
      const repo = new RagRepository(db);
      const engine = new RagEngine(repo);

      // 1. Starter collection seeded automatically
      const starterCols = engine.listCollections();
      expect(starterCols.length).toBe(1);
      expect(starterCols[0].documentCount).toBe(2);

      // 2. Create custom collection & ingest real file from disk
      const customCol = engine.createCollection('Release Notes', 'Packaging & security');
      const doc = engine.ingestFile(customCol.id, sampleDocPath);
      expect(doc.fileName).toBe('deployment_notes.md');
      expect(doc.chunkCount).toBeGreaterThanOrEqual(1);

      // 3. Multilingual search (English + Cyrillic)
      const enHits = engine.search({ query: 'electron-builder portable', collectionId: customCol.id });
      expect(enHits.length).toBeGreaterThan(0);
      expect(enHits[0].fileName).toBe('deployment_notes.md');

      const ruHits = engine.search({ query: 'шифруются локально', collectionId: customCol.id });
      expect(ruHits.length).toBeGreaterThan(0);
      expect(ruHits[0].content).toContain('safeStorage');

      // 4. Reusable rag_search tool inside ToolSystem
      const wm = new WorkspaceManager(tmpDir);
      wm.ensureIsolatedWorkspace('knowledge');
      const tools = new ToolSystem(wm, engine);

      const toolRes = await tools.execute(
        'rag_search',
        { agentId: 'knowledge', sandboxMode: false },
        { query: 'SandboxGuard' }
      );
      expect(toolRes.ok).toBe(true);
      expect(toolRes.output).toContain('BavaNexus_Security_Guardrails.md');

      db.close();
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
