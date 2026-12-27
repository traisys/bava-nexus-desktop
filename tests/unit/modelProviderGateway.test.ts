import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  estimateProviderCostUsd,
  formatUsdCost,
  validateProviderBaseUrl
} from '@shared/providerTypes';
import {
  ModelProviderGateway,
  ProviderGatewayError
} from '../../src/main/domain/providers/modelProviderGateway';
import { SandboxProvider } from '../../src/main/domain/providers/sandboxProvider';
import { InMemoryTestSecretCipher } from '../../src/main/domain/security/secretStore';
import { BavaDatabase } from '../../src/main/storage/database';
import { ProvidersRepository } from '../../src/main/storage/providersRepo';

function mockJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

describe('Phase 4 — SecretStore, ProvidersRepository & ModelProviderGateway', () => {
  it('encrypts API keys at rest in SQLite and never exposes plaintext in renderer views', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bavanexus-p4-sec-'));
    const dbPath = path.join(tmpDir, 'bavanexus.db');
    const secretKey = 'nvapi-super-secret-nvidia-key-987654321';

    try {
      const db = await BavaDatabase.open(dbPath);
      const cipher = new InMemoryTestSecretCipher();
      const repo = new ProvidersRepository(db, cipher);

      const updated = repo.updateConfig({
        providerId: 'nvidia',
        enabled: true,
        model: 'meta/llama-3.3-70b-instruct',
        apiKey: secretKey
      });

      expect(updated.hasApiKey).toBe(true);
      expect(updated.maskedKey).toBe('nvap••••4321');
      expect(JSON.stringify(updated)).not.toContain(secretKey);

      // Raw SQLite row and on-disk database file must never contain plaintext key
      const rawRows = db.getAllRows('SELECT encrypted_key, masked_key FROM provider_configs');
      expect(JSON.stringify(rawRows)).not.toContain(secretKey);
      const diskBytes = fs.readFileSync(dbPath).toString('utf8');
      expect(diskBytes).not.toContain(secretKey);

      // Main-process decryption works and clearApiKey removes it
      expect(repo.getDecryptedApiKey('nvidia')).toBe(secretKey);
      const cleared = repo.clearApiKey('nvidia');
      expect(cleared.hasApiKey).toBe(false);
      expect(cleared.maskedKey).toBeNull();
      expect(repo.getDecryptedApiKey('nvidia')).toBeNull();

      db.close();
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('routes OpenAI-compatible (NVIDIA/OpenRouter), Gemini, and Claude adapters with proper headers', async () => {
    const db = await BavaDatabase.open(null);
    const repo = new ProvidersRepository(db, new InMemoryTestSecretCipher());
    const calls: Array<{ url: string; headers: Record<string, string> }> = [];

    const gateway = new ModelProviderGateway(repo, {
      sandboxProvider: new SandboxProvider(0),
      fetchFn: async (url, init) => {
        const headers = (init?.headers ?? {}) as Record<string, string>;
        calls.push({ url, headers });

        if (url.includes('openrouter.ai')) {
          return mockJsonResponse({
            choices: [{ message: { content: 'OpenRouter answer' } }],
            usage: { total_tokens: 123 }
          });
        }
        if (url.includes('generativelanguage.googleapis.com')) {
          return mockJsonResponse({
            candidates: [{ content: { parts: [{ text: 'Gemini answer' }] } }],
            usageMetadata: { totalTokenCount: 234 }
          });
        }
        if (url.includes('api.anthropic.com')) {
          return mockJsonResponse({
            content: [{ type: 'text', text: 'Claude answer' }],
            usage: { input_tokens: 100, output_tokens: 50 }
          });
        }
        return mockJsonResponse({}, 404);
      }
    });

    repo.updateConfig({
      providerId: 'openrouter',
      enabled: true,
      model: 'google/gemini-2.5-flash',
      apiKey: 'sk-or-v1-testkey1234567890abcdef'
    });
    repo.updateConfig({
      providerId: 'gemini',
      enabled: true,
      model: 'gemini-2.5-flash',
      apiKey: 'AIzaSyTestGeminiKey123456789012345'
    });
    repo.updateConfig({
      providerId: 'claude',
      enabled: true,
      model: 'claude-3-7-sonnet-latest',
      apiKey: 'sk-ant-testkey1234567890abcdef'
    });

    const controller = new AbortController();

    // 1. OpenRouter
    repo.setAssignment({ agentId: 'coding', providerId: 'openrouter', model: 'google/gemini-2.5-flash' });
    const orRes = await gateway.planNextStep(
      {
        agentId: 'coding',
        agentName: 'Coding Agent',
        role: 'TypeScript',
        instruction: 'Ping',
        stepIndex: 0,
        observations: []
      },
      controller.signal
    );
    expect(orRes.assistantText).toBe('OpenRouter answer');
    expect(orRes.tokensUsed).toBe(123);
    expect(calls[0].headers['X-Title']).toBe('BavaNexus Desktop');

    // 2. Gemini (key must be in x-goog-api-key header, never in URL query string)
    repo.setAssignment({ agentId: 'research', providerId: 'gemini', model: 'gemini-2.5-flash' });
    const gemRes = await gateway.planNextStep(
      {
        agentId: 'research',
        agentName: 'Research Agent',
        role: 'Specs',
        instruction: 'Ping',
        stepIndex: 0,
        observations: []
      },
      controller.signal
    );
    expect(gemRes.assistantText).toBe('Gemini answer');
    expect(calls[1].url).not.toContain('AIzaSy');
    expect(calls[1].headers['x-goog-api-key']).toBe('AIzaSyTestGeminiKey123456789012345');

    // 3. Claude
    repo.setAssignment({ agentId: 'workspace', providerId: 'claude', model: 'claude-3-7-sonnet-latest' });
    const claudeRes = await gateway.planNextStep(
      {
        agentId: 'workspace',
        agentName: 'Workspace Agent',
        role: 'FS',
        instruction: 'Ping',
        stepIndex: 0,
        observations: []
      },
      controller.signal
    );
    expect(claudeRes.assistantText).toBe('Claude answer');
    expect(claudeRes.tokensUsed).toBe(150);
    expect(calls[2].headers['anthropic-version']).toBe('2023-06-01');

    db.close();
  });

  it('enforces No Silent Paid Fallback when local custom provider fails and redacts secrets in errors', async () => {
    const db = await BavaDatabase.open(null);
    const repo = new ProvidersRepository(db, new InMemoryTestSecretCipher());
    let paidProviderCalled = false;

    const gateway = new ModelProviderGateway(repo, {
      sandboxProvider: new SandboxProvider(0),
      fetchFn: async (url) => {
        if (url.includes('api.openai.com')) {
          paidProviderCalled = true;
          return mockJsonResponse({ choices: [{ message: { content: 'Should never run' } }] });
        }
        throw new Error('ECONNREFUSED localhost:11434 with leaked token nvapi-leak-1234567890abcd');
      }
    });

    // Enable paid OpenAI provider AND local custom provider
    repo.updateConfig({
      providerId: 'openai',
      enabled: true,
      model: 'gpt-4.1',
      apiKey: 'sk-proj-paidkey1234567890abcdef'
    });
    repo.updateConfig({
      providerId: 'custom',
      enabled: true,
      model: 'llama3.2',
      baseUrl: 'http://localhost:11434/v1'
    });
    repo.setAssignment({ agentId: 'coding', providerId: 'custom', model: 'llama3.2' });

    const controller = new AbortController();
    await expect(
      gateway.planNextStep(
        {
          agentId: 'coding',
          agentName: 'Coding Agent',
          role: 'TypeScript',
          instruction: 'Local run',
          stepIndex: 0,
          observations: []
        },
        controller.signal
      )
    ).rejects.toThrow(ProviderGatewayError);

    expect(paidProviderCalled).toBe(false);

    // Health check redacts leaked tokens in error message
    const health = await gateway.testConnection('custom');
    expect(health.ok).toBe(false);
    expect(health.message).not.toContain('nvapi-leak-1234567890abcd');
    expect(health.message).toContain('[REDACTED]');

    // Sandbox health check succeeds offline
    const sandboxHealth = await gateway.testConnection('sandbox');
    expect(sandboxHealth.ok).toBe(true);

    // Per-agent sandbox mode accuracy
    expect(gateway.isAgentSandbox('coding')).toBe(false);
    expect(gateway.isAgentSandbox('research')).toBe(true);

    db.close();
  });

  it('rejects insecure or secret-bearing provider baseUrls and calculates estimated cost telemetry', () => {
    expect(validateProviderBaseUrl('https://integrate.api.nvidia.com/v1/')).toBe(
      'https://integrate.api.nvidia.com/v1'
    );
    expect(validateProviderBaseUrl('http://localhost:11434/v1')).toBe('http://localhost:11434/v1');
    expect(validateProviderBaseUrl('http://127.0.0.1:1234/v1')).toBe('http://127.0.0.1:1234/v1');

    // Reject remote plain HTTP, embedded credentials, and query params/fragments
    expect(() => validateProviderBaseUrl('http://remote.example.com/v1')).toThrow(/HTTPS/i);
    expect(() => validateProviderBaseUrl('https://user:secret@api.openai.com/v1')).toThrow(
      /credentials/i
    );
    expect(() => validateProviderBaseUrl('https://api.openai.com/v1?api_key=sk-123')).toThrow(
      /query parameters/i
    );

    // Cost estimation telemetry
    expect(estimateProviderCostUsd('sandbox', 50_000)).toBe(0);
    expect(estimateProviderCostUsd('custom', 50_000)).toBe(0);
    expect(estimateProviderCostUsd('openai', 100_000)).toBeGreaterThan(0);
    expect(formatUsdCost(0)).toBe('$0.00');
    expect(formatUsdCost(0.25)).toBe('$0.25');
  });

  it('fetches live model lists dynamically from Gemini API and filters generateContent models', async () => {
    const db = await BavaDatabase.open(null);
    const repo = new ProvidersRepository(db, new InMemoryTestSecretCipher());
    repo.updateConfig({
      providerId: 'gemini',
      enabled: true,
      model: 'gemini-2.5-flash',
      apiKey: 'AIzaSyLiveModelsTestKey1234567890123'
    });

    const gateway = new ModelProviderGateway(repo, {
      fetchFn: async () =>
        mockJsonResponse({
          models: [
            { name: 'models/gemini-3.5-flash', supportedGenerationMethods: ['generateContent'] },
            { name: 'models/gemini-2.5-pro', supportedGenerationMethods: ['generateContent'] },
            { name: 'models/text-embedding-004', supportedGenerationMethods: ['embedContent'] }
          ]
        })
    });

    const models = await gateway.fetchModels('gemini');
    expect(models).toContain('gemini-3.5-flash');
    expect(models).toContain('gemini-2.5-pro');
    expect(models).not.toContain('text-embedding-004');
    db.close();
  });
});
