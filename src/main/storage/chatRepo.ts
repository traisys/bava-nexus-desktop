import crypto from 'crypto';
import type { ChatMessage, ChatRole, ChatSession } from '@shared/chatTypes';
import { isProviderId, type ProviderId } from '@shared/providerTypes';
import { BavaDatabase } from './database';

export class ChatRepository {
  constructor(private readonly db: BavaDatabase) {}

  listSessions(): ChatSession[] {
    const rows = this.db.getAllRows(
      `SELECT s.id, s.title, s.provider_id, s.model, s.updated_at,
              (SELECT COUNT(*) FROM chat_messages m WHERE m.session_id = s.id) AS message_count
       FROM chat_sessions s
       ORDER BY s.updated_at DESC`
    );

    return rows
      .filter((row) => typeof row.id === 'string' && isProviderId(row.provider_id))
      .map((row) => ({
        id: row.id as string,
        title: typeof row.title === 'string' ? row.title : 'New Chat',
        providerId: row.provider_id as ProviderId,
        model: typeof row.model === 'string' ? row.model : 'bavanexus-sandbox-v1',
        updatedAt: typeof row.updated_at === 'string' ? row.updated_at : new Date().toISOString(),
        messageCount: Number(row.message_count ?? 0)
      }));
  }

  getSession(sessionId: string): ChatSession | null {
    return this.listSessions().find((s) => s.id === sessionId) ?? null;
  }

  createSession(
    providerId: ProviderId = 'sandbox',
    model = 'bavanexus-sandbox-v1',
    title = 'New Chat'
  ): ChatSession {
    const id = crypto.randomUUID();
    const updatedAt = new Date().toISOString();
    this.db.run(
      `INSERT INTO chat_sessions (id, title, provider_id, model, updated_at)
       VALUES (?, ?, ?, ?, ?)`,
      [id, title, providerId, model, updatedAt]
    );
    return {
      id,
      title,
      providerId,
      model,
      updatedAt,
      messageCount: 0
    };
  }

  updateSessionMeta(
    sessionId: string,
    patch: { title?: string; providerId?: ProviderId; model?: string }
  ): ChatSession {
    const existing = this.getSession(sessionId);
    if (!existing) {
      throw new Error(`Chat session not found: ${sessionId}`);
    }
    const title = patch.title ?? existing.title;
    const providerId = patch.providerId ?? existing.providerId;
    const model = patch.model ?? existing.model;
    const updatedAt = new Date().toISOString();

    this.db.run(
      `UPDATE chat_sessions
       SET title = ?, provider_id = ?, model = ?, updated_at = ?
       WHERE id = ?`,
      [title, providerId, model, updatedAt, sessionId]
    );
    return this.getSession(sessionId) ?? { ...existing, title, providerId, model, updatedAt };
  }

  deleteSession(sessionId: string): void {
    this.db.run('DELETE FROM chat_messages WHERE session_id = ?', [sessionId]);
    this.db.run('DELETE FROM chat_sessions WHERE id = ?', [sessionId]);
  }

  clearMessages(sessionId: string): void {
    this.db.run('DELETE FROM chat_messages WHERE session_id = ?', [sessionId]);
    this.db.run('UPDATE chat_sessions SET updated_at = ? WHERE id = ?', [
      new Date().toISOString(),
      sessionId
    ]);
  }

  getMessages(sessionId: string): ChatMessage[] {
    const rows = this.db.getAllRows(
      `SELECT id, session_id, role, content, provider_id, model, tokens_used, created_at
       FROM chat_messages
       ORDER BY rowid ASC`
    );

    return rows
      .filter(
        (row) =>
          row.session_id === sessionId &&
          typeof row.id === 'string' &&
          (row.role === 'user' || row.role === 'assistant') &&
          isProviderId(row.provider_id)
      )
      .map((row) => ({
        id: row.id as string,
        sessionId: row.session_id as string,
        role: row.role as ChatRole,
        content: typeof row.content === 'string' ? row.content : '',
        providerId: row.provider_id as ProviderId,
        model: typeof row.model === 'string' ? row.model : 'bavanexus-sandbox-v1',
        tokensUsed: Number(row.tokens_used ?? 0),
        createdAt: typeof row.created_at === 'string' ? row.created_at : new Date().toISOString()
      }));
  }

  appendMessage(
    sessionId: string,
    role: ChatRole,
    content: string,
    providerId: ProviderId,
    model: string,
    tokensUsed = 0
  ): ChatMessage {
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    this.db.run(
      `INSERT INTO chat_messages (id, session_id, role, content, provider_id, model, tokens_used, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, sessionId, role, content, providerId, model, Math.max(0, Math.round(tokensUsed)), createdAt]
    );
    this.db.run('UPDATE chat_sessions SET provider_id = ?, model = ?, updated_at = ? WHERE id = ?', [
      providerId,
      model,
      createdAt,
      sessionId
    ]);
    return {
      id,
      sessionId,
      role,
      content,
      providerId,
      model,
      tokensUsed: Math.max(0, Math.round(tokensUsed)),
      createdAt
    };
  }

  deleteMessage(messageId: string): void {
    this.db.run('DELETE FROM chat_messages WHERE id = ?', [messageId]);
  }
}
