import type {
  AgentModelAssignment,
  ProviderConfigView,
  ProviderConnectionResult,
  ProviderId
} from '@shared/providerTypes';
import { redactSecrets } from '../security/sandboxGuard';
import { ProvidersRepository } from '../../storage/providersRepo';
import { runAnthropicStep, testAnthropicConnection } from './adapters/anthropicAdapter';
import { runGeminiStep, testGeminiConnection } from './adapters/geminiAdapter';
import type { AdapterCallContext, FetchLike } from './adapters/httpClient';
import {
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
