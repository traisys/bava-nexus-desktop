import { isProviderId, type ProviderId } from './providerTypes';

export type ChatRole = 'user' | 'assistant';

export interface ChatSession {
  id: string;
  title: string;
  providerId: ProviderId;
  model: string;
  updatedAt: string;
  messageCount: number;
}

export interface ChatMessage {
  id: string;
  sessionId: string;
  role: ChatRole;
  content: string;
  providerId: ProviderId;
  model: string;
  tokensUsed: number;
  createdAt: string;
}

export interface ChatSendInput {
  sessionId: string;
  content: string;
  providerId: ProviderId;
  model: string;
}

export interface ChatRegenerateInput {
  sessionId: string;
  providerId: ProviderId;
  model: string;
}

export interface ChatTurnResult {
  session: ChatSession;
  messages: ChatMessage[];
}

export interface ChatAPI {
  listSessions: () => Promise<ChatSession[]>;
  createSession: (providerId?: ProviderId, model?: string) => Promise<ChatSession>;
  deleteSession: (sessionId: string) => Promise<void>;
  getMessages: (sessionId: string) => Promise<ChatMessage[]>;
  sendMessage: (input: ChatSendInput) => Promise<ChatTurnResult>;
  regenerateLast: (input: ChatRegenerateInput) => Promise<ChatTurnResult>;
  clearSession: (sessionId: string) => Promise<ChatTurnResult>;
}

export function sanitizeChatSendInput(input: unknown): ChatSendInput {
  if (typeof input !== 'object' || input === null) {
    throw new Error('Invalid chat send payload: expected an object');
  }
  const record = input as Record<string, unknown>;
  if (typeof record.sessionId !== 'string' || record.sessionId.trim().length === 0) {
    throw new Error('Invalid sessionId: expected non-empty string');
  }
  if (typeof record.content !== 'string' || record.content.trim().length === 0) {
    throw new Error('Invalid message content: expected non-empty string');
  }
  if (!isProviderId(record.providerId)) {
    throw new Error(`Invalid providerId: ${String(record.providerId)}`);
  }
  if (typeof record.model !== 'string' || record.model.trim().length === 0) {
    throw new Error('Invalid model: expected non-empty string');
  }

  return {
    sessionId: record.sessionId.trim(),
    content: record.content.trim(),
    providerId: record.providerId,
    model: record.model.trim()
  };
}

export function sanitizeChatRegenerateInput(input: unknown): ChatRegenerateInput {
  if (typeof input !== 'object' || input === null) {
    throw new Error('Invalid chat regenerate payload: expected an object');
  }
  const record = input as Record<string, unknown>;
  if (typeof record.sessionId !== 'string' || record.sessionId.trim().length === 0) {
    throw new Error('Invalid sessionId: expected non-empty string');
  }
  if (!isProviderId(record.providerId)) {
    throw new Error(`Invalid providerId: ${String(record.providerId)}`);
  }
  if (typeof record.model !== 'string' || record.model.trim().length === 0) {
    throw new Error('Invalid model: expected non-empty string');
  }

  return {
    sessionId: record.sessionId.trim(),
    providerId: record.providerId,
    model: record.model.trim()
  };
}
