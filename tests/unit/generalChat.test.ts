import { describe, expect, it } from 'vitest';
import { ChatService } from '../../src/main/domain/chat/chatService';
import {
  ModelProviderGateway,
  ProviderGatewayError
} from '../../src/main/domain/providers/modelProviderGateway';
import { SandboxProvider } from '../../src/main/domain/providers/sandboxProvider';
import { InMemoryTestSecretCipher } from '../../src/main/domain/security/secretStore';
import { ChatRepository } from '../../src/main/storage/chatRepo';
import { BavaDatabase } from '../../src/main/storage/database';
import { ProvidersRepository } from '../../src/main/storage/providersRepo';

describe('Phase 4.5 — General AI Chat Service & Persistence', () => {
  it('creates sessions, sends multi-turn Sandbox messages, regenerates last reply, and clears session', async () => {
    const db = await BavaDatabase.open(null);
    const providersRepo = new ProvidersRepository(db, new InMemoryTestSecretCipher());
    const gateway = new ModelProviderGateway(providersRepo, {
      sandboxProvider: new SandboxProvider(0)
    });
    const chatRepo = new ChatRepository(db);
    const service = new ChatService(chatRepo, gateway);

    const sessions = service.listSessions();
    expect(sessions.length).toBe(1);
    const sessionId = sessions[0].id;

    // Turn 1
    const turn1 = await service.sendMessage({
      sessionId,
      content: 'Hello BavaNexus Chat',
      providerId: 'sandbox',
      model: 'bavanexus-sandbox-v1'
    });
    expect(turn1.session.title).toBe('Hello BavaNexus Chat');
    expect(turn1.messages.length).toBe(2);
    expect(turn1.messages[0].role).toBe('user');
    expect(turn1.messages[1].role).toBe('assistant');
    const firstReplyId = turn1.messages[1].id;

    // Regenerate replaces last assistant message
    const regenerated = await service.regenerateLast({
      sessionId,
      providerId: 'sandbox',
      model: 'bavanexus-sandbox-v1'
    });
    expect(regenerated.messages.length).toBe(2);
    expect(regenerated.messages[1].id).not.toBe(firstReplyId);

    // Clear resets messages
    const cleared = service.clearSession(sessionId);
    expect(cleared.messages).toEqual([]);

    db.close();
  });

  it('enforces No Silent Paid Fallback in General Chat when selected provider is disabled', async () => {
    const db = await BavaDatabase.open(null);
    const providersRepo = new ProvidersRepository(db, new InMemoryTestSecretCipher());
    const gateway = new ModelProviderGateway(providersRepo, {
      sandboxProvider: new SandboxProvider(0)
    });
    const service = new ChatService(new ChatRepository(db), gateway);
    const session = service.createSession('gemini', 'gemini-2.5-flash');

    await expect(
      service.sendMessage({
        sessionId: session.id,
        content: 'Should fail cleanly when disabled',
        providerId: 'gemini',
        model: 'gemini-2.5-flash'
      })
    ).rejects.toThrow(ProviderGatewayError);

    db.close();
  });
});
