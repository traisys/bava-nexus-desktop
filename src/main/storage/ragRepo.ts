import crypto from 'crypto';
import type { RagCollection, RagDocument } from '@shared/ragTypes';
import { BavaDatabase } from './database';

export interface StoredRagChunk {
  id: string;
  documentId: string;
  collectionId: string;
  fileName: string;
  chunkIndex: number;
  content: string;
  terms: Record<string, number>;
}

export class RagRepository {
  constructor(private readonly db: BavaDatabase) {}

  listCollections(): RagCollection[] {
    const rows = this.db.getAllRows(
      `SELECT c.id, c.name, c.description, c.updated_at,
              (SELECT COUNT(*) FROM rag_documents d WHERE d.collection_id = c.id) AS doc_count,
              (SELECT COUNT(*) FROM rag_chunks k WHERE k.collection_id = c.id) AS chunk_count
       FROM rag_collections c
       ORDER BY c.updated_at DESC`
    );

    return rows
      .filter((row) => typeof row.id === 'string')
      .map((row) => ({
        id: row.id as string,
        name: typeof row.name === 'string' ? row.name : 'Collection',
        description: typeof row.description === 'string' ? row.description : '',
        documentCount: Number(row.doc_count ?? 0),
        chunkCount: Number(row.chunk_count ?? 0),
        updatedAt: typeof row.updated_at === 'string' ? row.updated_at : new Date().toISOString()
      }));
  }

  getCollection(collectionId: string): RagCollection | null {
    return this.listCollections().find((c) => c.id === collectionId) ?? null;
  }

  createCollection(name: string, description = ''): RagCollection {
    const id = crypto.randomUUID();
    const updatedAt = new Date().toISOString();
    this.db.run(
      `INSERT INTO rag_collections (id, name, description, updated_at)
       VALUES (?, ?, ?, ?)`,
      [id, name, description, updatedAt]
    );
    return {
      id,
      name,
      description,
      documentCount: 0,
      chunkCount: 0,
      updatedAt
    };
  }

  deleteCollection(collectionId: string): void {
    this.db.run('DELETE FROM rag_chunks WHERE collection_id = ?', [collectionId]);
    this.db.run('DELETE FROM rag_documents WHERE collection_id = ?', [collectionId]);
    this.db.run('DELETE FROM rag_collections WHERE id = ?', [collectionId]);
  }

  listDocuments(collectionId: string): RagDocument[] {
    const rows = this.db.getAllRows(
      `SELECT id, collection_id, file_name, source_path, size_bytes, chunk_count, indexed_at
       FROM rag_documents
       ORDER BY indexed_at DESC`
    );

    return rows
      .filter((row) => row.collection_id === collectionId && typeof row.id === 'string')
      .map((row) => ({
        id: row.id as string,
        collectionId: row.collection_id as string,
        fileName: typeof row.file_name === 'string' ? row.file_name : 'document',
        sourcePath: typeof row.source_path === 'string' ? row.source_path : '',
        sizeBytes: Number(row.size_bytes ?? 0),
        chunkCount: Number(row.chunk_count ?? 0),
        indexedAt: typeof row.indexed_at === 'string' ? row.indexed_at : new Date().toISOString()
      }));
  }

  saveDocumentWithChunks(
    collectionId: string,
    fileName: string,
    sourcePath: string,
    sizeBytes: number,
    chunks: Array<{ content: string; terms: Record<string, number> }>
  ): RagDocument {
    return this.db.transaction(() => {
      const docId = crypto.randomUUID();
      const indexedAt = new Date().toISOString();

      this.db.run(
        `INSERT INTO rag_documents (id, collection_id, file_name, source_path, size_bytes, chunk_count, indexed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [docId, collectionId, fileName, sourcePath, sizeBytes, chunks.length, indexedAt]
      );

      chunks.forEach((chunk, index) => {
        this.db.run(
          `INSERT INTO rag_chunks (id, document_id, collection_id, file_name, chunk_index, content, terms_json)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            crypto.randomUUID(),
            docId,
            collectionId,
            fileName,
            index,
            chunk.content,
            JSON.stringify(chunk.terms)
          ]
        );
      });

      this.db.run('UPDATE rag_collections SET updated_at = ? WHERE id = ?', [
        indexedAt,
        collectionId
      ]);

      return {
        id: docId,
        collectionId,
        fileName,
        sourcePath,
        sizeBytes,
        chunkCount: chunks.length,
        indexedAt
      };
    });
  }

  replaceDocumentWithChunks(
    oldDocumentId: string,
    collectionId: string,
    fileName: string,
    sourcePath: string,
    sizeBytes: number,
    chunks: Array<{ content: string; terms: Record<string, number> }>
  ): RagDocument {
    return this.db.transaction(() => {
      this.db.run('DELETE FROM rag_chunks WHERE document_id = ?', [oldDocumentId]);
      this.db.run('DELETE FROM rag_documents WHERE id = ?', [oldDocumentId]);
      return this.saveDocumentWithChunks(collectionId, fileName, sourcePath, sizeBytes, chunks);
    });
  }

  deleteDocument(documentId: string): void {
    this.db.transaction(() => {
      this.db.run('DELETE FROM rag_chunks WHERE document_id = ?', [documentId]);
      this.db.run('DELETE FROM rag_documents WHERE id = ?', [documentId]);
    });
  }

  listChunks(collectionId?: string): StoredRagChunk[] {
    const rows = this.db.getAllRows(
      `SELECT id, document_id, collection_id, file_name, chunk_index, content, terms_json
       FROM rag_chunks`
    );

    const results: StoredRagChunk[] = [];
    for (const row of rows) {
      if (collectionId && row.collection_id !== collectionId) {
        continue;
      }
      if (typeof row.id !== 'string' || typeof row.content !== 'string') {
        continue;
      }
      let terms: Record<string, number> = {};
      if (typeof row.terms_json === 'string') {
        try {
          terms = JSON.parse(row.terms_json) as Record<string, number>;
        } catch {
          terms = {};
        }
      }
      results.push({
        id: row.id,
        documentId: String(row.document_id ?? ''),
        collectionId: String(row.collection_id ?? ''),
        fileName: String(row.file_name ?? 'document'),
        chunkIndex: Number(row.chunk_index ?? 0),
        content: row.content,
        terms
      });
    }
    return results;
  }
}
