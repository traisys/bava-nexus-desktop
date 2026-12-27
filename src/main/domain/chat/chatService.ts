import {
  sanitizeChatRegenerateInput,
  sanitizeChatSendInput,
  type ChatMessage,
  type ChatSession,
  type ChatTurnResult
} from '@shared/chatTypes';
import { getProviderCatalogEntry, isProviderId, type ProviderId } from '@shared/providerTypes';
import { ModelProviderGateway } from '../providers/modelProviderGateway';
import { ChatRepository } from '../../storage/chatRepo';

function deriveSessionTitle(firstPrompt: string): string {
  const cleaned = firstPrompt.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= 48) {
    return cleaned;
  }
  return `${cleaned.slice(0, 45)}...`;
}

export class ChatService {
  constructor(
    private readonly repo: ChatRepository,
    private readonly gateway: ModelProviderGateway
  ) {}

  listSessions(): ChatSession[] {
    const existing = this.repo.listSessions();
    if (existing.length === 0) {
      return [this.repo.createSession('sandbox', 'bavanexus-sandbox-v1', 'New Chat')];
    }
    return existing;
  }

  createSession(providerId?: unknown, model?: unknown): ChatSession {
    const validProvider: ProviderId = isProviderId(providerId) ? providerId : 'sandbox';
    const catalog = getProviderCatalogEntry(validProvider);
    const validModel =
      typeof model === 'string' && model.trim().length > 0 ? model.trim() : catalog.defaultModel;
    return this.repo.createSession(validProvider, validModel, 'New Chat');
  }

  deleteSession(sessionId: string): void {
    this.repo.deleteSession(sessionId);
  }

  getMessages(sessionId: string): ChatMessage[] {
    return this.repo.getMessages(sessionId);
  }

  clearSession(sessionId: string): ChatTurnResult {
    const session = this.repo.getSession(sessionId);
    if (!session) {
      throw new Error(`Chat session not found: ${sessionId}`);
    }
    this.repo.clearMessages(sessionId);
    const updated = this.repo.updateSessionMeta(sessionId, { title: 'New Chat' });
    return { session: updated, messages: [] };
  }

  async sendMessage(input: unknown): Promise<ChatTurnResult> {
    const valid = sanitizeChatSendInput(input);
    const session = this.repo.getSession(valid.sessionId);
    if (!session) {
      throw new Error(`Chat session not found: ${valid.sessionId}`);
    }

    const priorMessages = this.repo.getMessages(valid.sessionId);
    const isFirstMessage = priorMessages.length === 0;

    this.repo.appendMessage(
      valid.sessionId,
      'user',
      valid.content,
      valid.providerId,
      valid.model,
      0
    );

    if (isFirstMessage) {
      this.repo.updateSessionMeta(valid.sessionId, {
        title: deriveSessionTitle(valid.content),
        providerId: valid.providerId,
        model: valid.model
      });
    }

    const history = this.repo
      .getMessages(valid.sessionId)
      .map((m) => ({ role: m.role, content: m.content }));

    const reply = await this.gateway.completeChat(valid.providerId, valid.model, history);
    this.repo.appendMessage(
      valid.sessionId,
      'assistant',
      reply.content,
      valid.providerId,
      valid.model,
      reply.tokensUsed
    );

    const updatedSession = this.repo.getSession(valid.sessionId) ?? session;
    return {
      session: updatedSession,
      messages: this.repo.getMessages(valid.sessionId)
    };
  }

  async regenerateLast(input: unknown): Promise<ChatTurnResult> {
    const valid = sanitizeChatRegenerateInput(input);
    const session = this.repo.getSession(valid.sessionId);
    if (!session) {
      throw new Error(`Chat session not found: ${valid.sessionId}`);
    }

    const currentMessages = this.repo.getMessages(valid.sessionId);
    if (currentMessages.length === 0) {
      return { session, messages: [] };
    }

    const lastMsg = currentMessages[currentMessages.length - 1];
    if (lastMsg.role === 'assistant') {
      this.repo.deleteMessage(lastMsg.id);
    }

    const history = this.repo
      .getMessages(valid.sessionId)
      .map((m) => ({ role: m.role, content: m.content }));

    if (history.length === 0) {
      return { session, messages: [] };
    }

    const reply = await this.gateway.completeChat(valid.providerId, valid.model, history);
    this.repo.appendMessage(
      valid.sessionId,
      'assistant',
      reply.content,
      valid.providerId,
      valid.model,
      reply.tokensUsed
    );

    const updatedSession = this.repo.getSession(valid.sessionId) ?? session;
    return {
      session: updatedSession,
      messages: this.repo.getMessages(valid.sessionId)
    };
  }
}
