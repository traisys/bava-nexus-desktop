export const PROVIDER_IDS = [
  'sandbox',
  'openai',
  'gemini',
  'claude',
  'nvidia',
  'openrouter',
  'custom'
] as const;

export type ProviderId = (typeof PROVIDER_IDS)[number];

export type ProviderPricingTier = 'free-sandbox' | 'local-or-custom' | 'paid-cloud';

export interface ProviderCatalogEntry {
  id: ProviderId;
  name: string;
  pricingTier: ProviderPricingTier;
  requiresApiKey: boolean;
  defaultModel: string;
  availableModels: readonly string[];
  defaultBaseUrl: string;
  editableBaseUrl: boolean;
}

export const PROVIDER_CATALOG: readonly ProviderCatalogEntry[] = [
  {
    id: 'sandbox',
    name: 'Demo / Sandbox Provider',
    pricingTier: 'free-sandbox',
    requiresApiKey: false,
    defaultModel: 'bavanexus-sandbox-v1',
    availableModels: ['bavanexus-sandbox-v1'],
    defaultBaseUrl: '',
    editableBaseUrl: false
  },
  {
    id: 'openai',
    name: 'OpenAI',
    pricingTier: 'paid-cloud',
    requiresApiKey: true,
    defaultModel: 'gpt-4.1',
    availableModels: ['gpt-4.1', 'gpt-4o', 'o3-mini'],
    defaultBaseUrl: 'https://api.openai.com/v1',
    editableBaseUrl: false
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    pricingTier: 'paid-cloud',
    requiresApiKey: true,
    defaultModel: 'gemini-2.5-flash',
    availableModels: ['gemini-2.5-pro', 'gemini-2.5-flash'],
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    editableBaseUrl: false
  },
  {
    id: 'claude',
    name: 'Anthropic Claude',
    pricingTier: 'paid-cloud',
    requiresApiKey: true,
    defaultModel: 'claude-3-7-sonnet-latest',
    availableModels: ['claude-3-7-sonnet-latest', 'claude-3-5-haiku-latest'],
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    editableBaseUrl: false
  },
  {
    id: 'nvidia',
    name: 'NVIDIA NIM',
    pricingTier: 'paid-cloud',
    requiresApiKey: true,
    defaultModel: 'meta/llama-3.3-70b-instruct',
    availableModels: [
      'meta/llama-3.3-70b-instruct',
      'deepseek-ai/deepseek-r1',
      'qwen/qwen2.5-coder-32b-instruct'
    ],
    defaultBaseUrl: 'https://integrate.api.nvidia.com/v1',
    editableBaseUrl: true
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    pricingTier: 'paid-cloud',
    requiresApiKey: true,
    defaultModel: 'google/gemini-2.5-flash',
    availableModels: [
      'google/gemini-2.5-flash',
      'anthropic/claude-3.7-sonnet',
      'openai/gpt-4.1',
      'deepseek/deepseek-r1'
    ],
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    editableBaseUrl: true
  },
  {
    id: 'custom',
    name: 'Custom OpenAI-Compatible',
    pricingTier: 'local-or-custom',
    requiresApiKey: false,
    defaultModel: 'llama3.2',
    availableModels: ['llama3.2', 'qwen2.5-coder:14b', 'deepseek-r1:8b'],
    defaultBaseUrl: 'http://localhost:11434/v1',
    editableBaseUrl: true
  }
] as const;

export interface ProviderConfigView {
  id: ProviderId;
  name: string;
  pricingTier: ProviderPricingTier;
  requiresApiKey: boolean;
  editableBaseUrl: boolean;
  enabled: boolean;
  model: string;
  availableModels: readonly string[];
  baseUrl: string;
  hasApiKey: boolean;
  maskedKey: string | null;
  updatedAt: string | null;
}

export interface ProviderConfigUpdateInput {
  providerId: ProviderId;
  enabled?: boolean;
  model?: string;
  baseUrl?: string;
  apiKey?: string;
}

export interface AgentModelAssignment {
  agentId: string;
  providerId: ProviderId;
  model: string;
}

export interface ProviderConnectionResult {
  providerId: ProviderId;
  ok: boolean;
  latencyMs: number;
  message: string;
  checkedAt: string;
}

export interface ProvidersAPI {
  list: () => Promise<ProviderConfigView[]>;
  update: (input: ProviderConfigUpdateInput) => Promise<ProviderConfigView>;
  clearKey: (providerId: ProviderId) => Promise<ProviderConfigView>;
  testConnection: (providerId: ProviderId) => Promise<ProviderConnectionResult>;
  getAssignments: () => Promise<AgentModelAssignment[]>;
  setAssignment: (assignment: AgentModelAssignment) => Promise<AgentModelAssignment>;
}

export function isProviderId(value: unknown): value is ProviderId {
  return typeof value === 'string' && (PROVIDER_IDS as readonly string[]).includes(value);
}

export function getProviderCatalogEntry(providerId: ProviderId): ProviderCatalogEntry {
  const entry = PROVIDER_CATALOG.find((item) => item.id === providerId);
  if (!entry) {
    throw new Error(`Unknown provider id: ${String(providerId)}`);
  }
  return entry;
}

export function sanitizeProviderConfigUpdate(input: unknown): ProviderConfigUpdateInput {
  if (typeof input !== 'object' || input === null) {
    throw new Error('Invalid provider update payload: expected an object');
  }

  const record = input as Record<string, unknown>;
  if (!isProviderId(record.providerId)) {
    throw new Error(`Invalid provider id: ${String(record.providerId)}`);
  }

  const patch: ProviderConfigUpdateInput = {
    providerId: record.providerId
  };

  if ('enabled' in record && record.enabled !== undefined) {
    if (typeof record.enabled !== 'boolean') {
      throw new Error('Invalid enabled flag: expected boolean');
    }
    patch.enabled = record.enabled;
  }

  if ('model' in record && record.model !== undefined) {
    if (typeof record.model !== 'string' || record.model.trim().length === 0) {
      throw new Error('Invalid model name: expected non-empty string');
    }
    if (record.model.trim().length > 160) {
      throw new Error('Invalid model name: exceeds 160 characters');
    }
    patch.model = record.model.trim();
  }

  if ('baseUrl' in record && record.baseUrl !== undefined) {
    if (typeof record.baseUrl !== 'string') {
      throw new Error('Invalid baseUrl: expected string');
    }
    const trimmed = record.baseUrl.trim();
    if (trimmed.length > 0 && !/^https?:\/\/.+/i.test(trimmed)) {
      throw new Error('Invalid baseUrl: must start with http:// or https://');
    }
    patch.baseUrl = trimmed.replace(/\/+$/, '');
  }

  if ('apiKey' in record && record.apiKey !== undefined) {
    if (typeof record.apiKey !== 'string') {
      throw new Error('Invalid apiKey: expected string');
    }
    const trimmedKey = record.apiKey.trim();
    if (trimmedKey.length > 0) {
      patch.apiKey = trimmedKey;
    }
  }

  return patch;
}

export function sanitizeAgentModelAssignment(input: unknown): AgentModelAssignment {
  if (typeof input !== 'object' || input === null) {
    throw new Error('Invalid agent model assignment: expected an object');
  }
  const record = input as Record<string, unknown>;
  if (typeof record.agentId !== 'string' || record.agentId.trim().length === 0) {
    throw new Error('Invalid agentId: expected non-empty string');
  }
  if (!isProviderId(record.providerId)) {
    throw new Error(`Invalid providerId: ${String(record.providerId)}`);
  }
  if (typeof record.model !== 'string' || record.model.trim().length === 0) {
    throw new Error('Invalid model: expected non-empty string');
  }

  return {
    agentId: record.agentId.trim(),
    providerId: record.providerId,
    model: record.model.trim()
  };
}
