import fs from 'fs';
import path from 'path';
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';

let sqlModulePromise: Promise<SqlJsStatic> | null = null;

function getSqlModule(): Promise<SqlJsStatic> {
  if (!sqlModulePromise) {
    const wasmPath = require.resolve('sql.js/dist/sql-wasm.wasm');
    const wasmBuffer = fs.readFileSync(wasmPath);
    const wasmBinary = wasmBuffer.buffer.slice(
      wasmBuffer.byteOffset,
      wasmBuffer.byteOffset + wasmBuffer.byteLength
    );
    sqlModulePromise = initSqlJs({
      wasmBinary
    });
  }
  return sqlModulePromise;
}

export class BavaDatabase {
  private db: Database;
  private readonly filePath: string | null;
  private transactionDepth = 0;

  private constructor(db: Database, filePath: string | null) {
    this.db = db;
    this.filePath = filePath;
  }

  static async open(filePath: string | null): Promise<BavaDatabase> {
    const SQL = await getSqlModule();
    let db: Database;

    if (filePath && fs.existsSync(filePath)) {
      const fileBuffer = fs.readFileSync(filePath);
      db = new SQL.Database(fileBuffer);
    } else {
      db = new SQL.Database();
    }

    const instance = new BavaDatabase(db, filePath);
    instance.migrate();
    return instance;
  }

  private migrate(): void {
    this.db.run(`
      CREATE TABLE IF NOT EXISTS preferences (
        key   TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `);
    this.db.run(`
      CREATE TABLE IF NOT EXISTS provider_configs (
        provider_id   TEXT PRIMARY KEY,
        enabled       INTEGER NOT NULL DEFAULT 0,
        model         TEXT NOT NULL,
        base_url      TEXT NOT NULL DEFAULT '',
        encrypted_key TEXT,
        masked_key    TEXT,
        updated_at    TEXT
      );
    `);
    this.db.run(`
      CREATE TABLE IF NOT EXISTS agent_model_assignments (
        agent_id    TEXT PRIMARY KEY,
        provider_id TEXT NOT NULL,
        model       TEXT NOT NULL
      );
    `);
    this.db.run(`
      CREATE TABLE IF NOT EXISTS chat_sessions (
        id          TEXT PRIMARY KEY,
        title       TEXT NOT NULL,
        provider_id TEXT NOT NULL,
        model       TEXT NOT NULL,
        updated_at  TEXT NOT NULL
      );
    `);
    this.db.run(`
      CREATE TABLE IF NOT EXISTS chat_messages (
        id          TEXT PRIMARY KEY,
        session_id  TEXT NOT NULL,
        role        TEXT NOT NULL,
        content     TEXT NOT NULL,
        provider_id TEXT NOT NULL,
        model       TEXT NOT NULL,
        tokens_used INTEGER NOT NULL DEFAULT 0,
        created_at  TEXT NOT NULL
      );
    `);
    this.db.run(`
      CREATE TABLE IF NOT EXISTS rag_collections (
        id          TEXT PRIMARY KEY,
        name        TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        updated_at  TEXT NOT NULL
      );
    `);
    this.db.run(`
      CREATE TABLE IF NOT EXISTS rag_documents (
        id            TEXT PRIMARY KEY,
        collection_id TEXT NOT NULL,
        file_name     TEXT NOT NULL,
        source_path   TEXT NOT NULL DEFAULT '',
        size_bytes    INTEGER NOT NULL DEFAULT 0,
        chunk_count   INTEGER NOT NULL DEFAULT 0,
        indexed_at    TEXT NOT NULL
      );
    `);
    this.db.run(`
      CREATE TABLE IF NOT EXISTS rag_chunks (
        id            TEXT PRIMARY KEY,
        document_id   TEXT NOT NULL,
        collection_id TEXT NOT NULL,
        file_name     TEXT NOT NULL,
        chunk_index   INTEGER NOT NULL,
        content       TEXT NOT NULL,
        terms_json    TEXT NOT NULL
      );
    `);
    this.db.run(`
      CREATE TABLE IF NOT EXISTS orchestrator_runs (
        id            TEXT PRIMARY KEY,
        template_id   TEXT NOT NULL,
        status        TEXT NOT NULL,
        created_at    TEXT NOT NULL,
        payload_json  TEXT NOT NULL
      );
    `);
    this.persist();
  }

  getAllRows(sql: string): Array<Record<string, unknown>> {
    const stmt = this.db.prepare(sql);
    const rows: Array<Record<string, unknown>> = [];
    try {
      while (stmt.step()) {
        rows.push(stmt.getAsObject() as Record<string, unknown>);
      }
    } finally {
      stmt.free();
    }
    return rows;
  }

  run(sql: string, params: Array<string | number | null> = []): void {
    this.db.run(sql, params);
    if (this.transactionDepth === 0) {
      this.persist();
    }
  }

  transaction<T>(fn: () => T): T {
    const isOutermost = this.transactionDepth === 0;
    if (isOutermost) {
      this.db.run('BEGIN TRANSACTION');
    }
    this.transactionDepth += 1;
    try {
      const result = fn();
      this.transactionDepth -= 1;
      if (isOutermost) {
        this.db.run('COMMIT');
        this.persist();
      }
      return result;
    } catch (err) {
      this.transactionDepth -= 1;
      if (isOutermost) {
        try {
          this.db.run('ROLLBACK');
        } catch {
          // Ignore rollback error if no active transaction
        }
      }
      throw err;
    }
  }

  persist(): void {
    if (!this.filePath) {
      return;
    }
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const data = this.db.export();
    const tmpPath = `${this.filePath}.tmp`;
    fs.writeFileSync(tmpPath, Buffer.from(data));
    fs.renameSync(tmpPath, this.filePath);
  }

  close(): void {
    this.persist();
    this.db.close();
  }
}
