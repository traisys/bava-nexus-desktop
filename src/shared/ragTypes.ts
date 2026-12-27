export interface RagCollection {
  id: string;
  name: string;
  description: string;
  documentCount: number;
  chunkCount: number;
  updatedAt: string;
}

export interface RagDocument {
  id: string;
  collectionId: string;
  fileName: string;
  sourcePath: string;
  sizeBytes: number;
  chunkCount: number;
  indexedAt: string;
}

export interface RagSearchHit {
  chunkId: string;
  documentId: string;
  collectionId: string;
  fileName: string;
  chunkIndex: number;
  score: number;
  content: string;
}

export interface RagSearchInput {
  query: string;
  collectionId?: string;
  topK?: number;
}

export interface RagAPI {
  listCollections: () => Promise<RagCollection[]>;
  createCollection: (name: string, description?: string) => Promise<RagCollection>;
  deleteCollection: (collectionId: string) => Promise<void>;
  listDocuments: (collectionId: string) => Promise<RagDocument[]>;
  addDocumentsDialog: (collectionId: string) => Promise<RagDocument[]>;
  deleteDocument: (documentId: string) => Promise<void>;
  reindexCollection: (collectionId: string) => Promise<RagCollection>;
  search: (input: RagSearchInput) => Promise<RagSearchHit[]>;
}

export function sanitizeCollectionCreate(
  name: unknown,
  description?: unknown
): { name: string; description: string } {
  if (typeof name !== 'string' || name.trim().length === 0) {
    throw new Error('Collection name must be a non-empty string');
  }
  const cleanName = name.trim().slice(0, 80);
  const cleanDesc = typeof description === 'string' ? description.trim().slice(0, 240) : '';
  return { name: cleanName, description: cleanDesc };
}

export function sanitizeRagSearchInput(input: unknown): Required<Pick<RagSearchInput, 'query' | 'topK'>> & {
  collectionId?: string;
} {
  if (typeof input !== 'object' || input === null) {
    throw new Error('Invalid RAG search input: expected object');
  }
  const record = input as Record<string, unknown>;
  if (typeof record.query !== 'string' || record.query.trim().length === 0) {
    throw new Error('Invalid RAG search query: expected non-empty string');
  }
  const topK =
    typeof record.topK === 'number' && Number.isFinite(record.topK)
      ? Math.max(1, Math.min(20, Math.round(record.topK)))
      : 6;
  const collectionId =
    typeof record.collectionId === 'string' && record.collectionId.trim().length > 0
      ? record.collectionId.trim()
      : undefined;

  return {
    query: record.query.trim(),
    collectionId,
    topK
  };
}
