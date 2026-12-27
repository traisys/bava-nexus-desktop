import type {
  AgentModelAssignment,
  ProviderConfigView,
  ProviderConnectionResult,
  ProviderId
} from '@shared/providerTypes';
import { redactSecrets } from '../security/sandboxGuard';
import { ProvidersRepository } from '../../storage/providersRepo';
import {
  fetchAnthropicModels,
  runAnthropicChat,
  runAnthropicStep,
  testAnthropicConnection
} from './adapters/anthropicAdapter';
import {
  fetchGeminiModels,
  runGeminiChat,
  runGeminiStep,
  testGeminiConnection
} from './adapters/geminiAdapter';
import type { AdapterCallContext, FetchLike } from './adapters/httpClient';
import {
  fetchOpenAiCompatibleModels,
  runOpenAiCompatibleChat,
  runOpenAiCompatibleStep,
  testOpenAiCompatibleConnection
} from './adapters/openAiCompatibleAdapter';
import { SandboxProvider } from './sandboxProvider';
import type { ModelProvider, ProviderStepInput, ProviderStepResult } from './types';

export class ProviderGatewayError extends Error {
  constructor(
    message: string,
    public readonly providerId: ProviderId
  ) {
    super(redactSecrets(message));
    this.name = 'ProviderGatewayError';
  }
}

export interface ModelProviderGatewayOptions {
  sandboxProvider?: SandboxProvider;
  fetchFn?: FetchLike;
  healthCheckTimeoutMs?: number;
}

export class ModelProviderGateway implements ModelProvider {
  readonly id = 'model-provider-gateway';
  readonly label = 'Model Provider Gateway';
  readonly isSandbox = true;

  private readonly sandboxProvider: SandboxProvider;
  private readonly fetchFn: FetchLike;
  private readonly healthCheckTimeoutMs: number;

  constructor(
    private readonly repo: ProvidersRepository,
    options: ModelProviderGatewayOptions = {}
  ) {
    this.sandboxProvider = options.sandboxProvider ?? new SandboxProvider();
    this.fetchFn = options.fetchFn ?? ((input, init) => globalThis.fetch(input, init));
    this.healthCheckTimeoutMs = options.healthCheckTimeoutMs ?? 10_000;
  }

  listConfigs(): ProviderConfigView[] {
    return this.repo.listConfigs();
  }

  updateConfig(input: unknown): ProviderConfigView {
    return this.repo.updateConfig(input);
  }

  clearApiKey(providerId: ProviderId): ProviderConfigView {
    return this.repo.clearApiKey(providerId);
  }

  listAssignments(): AgentModelAssignment[] {
    return this.repo.listAssignments();
  }

  setAssignment(input: unknown): AgentModelAssignment {
    return this.repo.setAssignment(input);
  }

  isAgentSandbox(agentId: string): boolean {
    return this.repo.getAssignment(agentId).providerId === 'sandbox';
  }

  getAgentProviderId(agentId: string): ProviderId {
    return this.repo.getAssignment(agentId).providerId;
  }

  /**
   * Routes an agent step strictly to its assigned provider.
   * Enforces No Silent Paid Fallback: if the assigned provider (e.g. sandbox or local custom)
   * is disabled, missing credentials, or unreachable, this throws a redacted ProviderGatewayError
   * and NEVER silently falls back to a paid cloud API.
   */
  async planNextStep(input: ProviderStepInput, signal: AbortSignal): Promise<ProviderStepResult> {
    const assignment = this.repo.getAssignment(input.agentId);
    if (assignment.providerId === 'sandbox') {
      return this.sandboxProvider.planNextStep(input, signal);
    }

    const config = this.repo.getConfig(assignment.providerId);
    if (!config.enabled) {
      throw new ProviderGatewayError(
        `Provider "${config.name}" is disabled. Enable it in Models & Providers or switch the agent back to Sandbox Mode (no silent fallback allowed).`,
        config.id
      );
    }

    const apiKey = this.repo.getDecryptedApiKey(config.id);
    if (config.requiresApiKey && !apiKey) {
      throw new ProviderGatewayError(
        `Provider "${config.name}" requires an API key. Configure it in Models & Providers (no silent fallback allowed).`,
        config.id
      );
    }

    if (!config.baseUrl) {
      throw new ProviderGatewayError(
        `Provider "${config.name}" has no base URL configured.`,
        config.id
      );
    }

    const ctx: AdapterCallContext = {
      baseUrl: config.baseUrl,
      model: assignment.model || config.model,
      apiKey,
      providerId: config.id,
      fetchFn: this.fetchFn
    };

    try {
      switch (config.id) {
        case 'gemini':
          return await runGeminiStep(ctx, input, signal);
        case 'claude':
          return await runAnthropicStep(ctx, input, signal);
        case 'openai':
        case 'nvidia':
        case 'openrouter':
        case 'custom':
          return await runOpenAiCompatibleStep(ctx, input, signal);
        default:
          return this.sandboxProvider.planNextStep(input, signal);
      }
    } catch (err) {
      if (signal.aborted) {
        throw err;
      }
      const msg = err instanceof Error ? err.message : String(err);
      throw new ProviderGatewayError(
        `${config.name} call failed (no silent fallback): ${msg}`,
        config.id
      );
    }
  }

  async completeChat(
    providerId: ProviderId,
    model: string,
    messages: Array<{ role: 'user' | 'assistant'; content: string }>,
    timeoutMs = 60_000
  ): Promise<{ content: string; tokensUsed: number }> {
    if (providerId === 'sandbox') {
      const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.content ?? '';
      const turnCount = messages.filter((m) => m.role === 'user').length;
      return {
        content: [
          `### Sandbox Chat Response *(Turn #${turnCount})*`,
          '',
          `Received your prompt: **${lastUser}**`,
          '',
          '- Running in **Sandbox Mode** (`$0.00` spend, zero API keys required).',
          '- Switch the provider selector below to **Google Gemini**, **OpenAI**, **Claude**, **NVIDIA NIM**, **OpenRouter**, or **Custom (Ollama)** to converse with a live model.'
        ].join('\n'),
        tokensUsed: 96 + Math.min(300, lastUser.length)
      };
    }

    const config = this.repo.getConfig(providerId);
    if (!config.enabled) {
      throw new ProviderGatewayError(
        `Provider "${config.name}" is disabled. Enable it in Models & Providers before sending live chat messages (no silent fallback allowed).`,
        config.id
      );
    }

    const apiKey = this.repo.getDecryptedApiKey(config.id);
    if (config.requiresApiKey && !apiKey) {
      throw new ProviderGatewayError(
        `Provider "${config.name}" requires an API key. Save an encrypted key in Models & Providers first.`,
        config.id
      );
    }

    if (!config.baseUrl) {
      throw new ProviderGatewayError(
        `Provider "${config.name}" has no base URL configured.`,
        config.id
      );
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    const ctx: AdapterCallContext = {
      baseUrl: config.baseUrl,
      model: model || config.model,
      apiKey,
      providerId: config.id,
      fetchFn: this.fetchFn
    };

    try {
      switch (config.id) {
        case 'gemini':
          return await runGeminiChat(ctx, messages, controller.signal);
        case 'claude':
          return await runAnthropicChat(ctx, messages, controller.signal);
        case 'openai':
        case 'nvidia':
        case 'openrouter':
        case 'custom':
          return await runOpenAiCompatibleChat(ctx, messages, controller.signal);
        default:
          return { content: 'Unsupported provider.', tokensUsed: 0 };
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new ProviderGatewayError(
        `${config.name} chat failed (no silent fallback): ${msg}`,
        config.id
      );
    } finally {
      clearTimeout(timer);
    }
  }

  async fetchModels(providerId: ProviderId): Promise<string[]> {
    const config = this.repo.getConfig(providerId);
    if (providerId === 'sandbox') {
      return [...config.availableModels];
    }

    const apiKey = this.repo.getDecryptedApiKey(providerId);
    if (config.requiresApiKey && !apiKey) {
      throw new ProviderGatewayError(
        `Missing API key for ${config.name}. Save an encrypted key before loading live models.`,
        providerId
      );
    }

    if (!config.baseUrl) {
      throw new ProviderGatewayError(`Missing endpoint URL for ${config.name}.`, providerId);
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.healthCheckTimeoutMs);

    const ctx: AdapterCallContext = {
      baseUrl: config.baseUrl,
      model: config.model,
      apiKey,
      providerId: config.id,
      fetchFn: this.fetchFn
    };

    try {
      const models =
        config.id === 'gemini'
          ? await fetchGeminiModels(ctx, controller.signal)
          : config.id === 'claude'
            ? await fetchAnthropicModels(ctx, controller.signal)
            : await fetchOpenAiCompatibleModels(ctx, controller.signal);

      return models.length > 0 ? models : [...config.availableModels];
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new ProviderGatewayError(`Failed to fetch models for ${config.name}: ${msg}`, providerId);
    } finally {
      clearTimeout(timer);
    }
  }

  async testConnection(providerId: ProviderId): Promise<ProviderConnectionResult> {
    const startedAt = Date.now();
    const checkedAt = new Date().toISOString();

    if (providerId === 'sandbox') {
      return {
        providerId,
        ok: true,
        latencyMs: Math.max(1, Date.now() - startedAt),
        message: 'Sandbox Mode online (offline deterministic simulation, $0.00 spend).',
        checkedAt
      };
    }

    const config = this.repo.getConfig(providerId);
    const apiKey = this.repo.getDecryptedApiKey(providerId);

    if (config.requiresApiKey && !apiKey) {
      return {
        providerId,
        ok: false,
        latencyMs: Date.now() - startedAt,
        message: `Missing API key for ${config.name}. Save an encrypted key before testing.`,
        checkedAt
      };
    }

    if (!config.baseUrl) {
      return {
        providerId,
        ok: false,
        latencyMs: Date.now() - startedAt,
        message: `Missing endpoint URL for ${config.name}.`,
        checkedAt
      };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.healthCheckTimeoutMs);

    const ctx: AdapterCallContext = {
      baseUrl: config.baseUrl,
      model: config.model,
      apiKey,
      providerId: config.id,
      fetchFn: this.fetchFn
    };

    try {
      const result =
        config.id === 'gemini'
          ? await testGeminiConnection(ctx, controller.signal)
          : config.id === 'claude'
            ? await testAnthropicConnection(ctx, controller.signal)
            : await testOpenAiCompatibleConnection(ctx, controller.signal);

      return {
        providerId,
        ok: result.ok,
        latencyMs: Math.max(1, Date.now() - startedAt),
        message: redactSecrets(result.message),
        checkedAt
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return {
        providerId,
        ok: false,
        latencyMs: Math.max(1, Date.now() - startedAt),
        message: redactSecrets(`Connection failed: ${msg}`),
        checkedAt
      };
    } finally {
      clearTimeout(timer);
    }
  }
}
