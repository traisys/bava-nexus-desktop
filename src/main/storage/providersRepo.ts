import {
  getProviderCatalogEntry,
  isProviderId,
  PROVIDER_CATALOG,
  sanitizeAgentModelAssignment,
  sanitizeProviderConfigUpdate,
  type AgentModelAssignment,
  type ProviderConfigView,
  type ProviderId
} from '@shared/providerTypes';
import { maskApiKey, type SecretCipher } from '../domain/security/secretStore';
import { BavaDatabase } from './database';

interface StoredProviderRow {
  provider_id: string;
  enabled: number;
  model: string;
  base_url: string;
  encrypted_key: string | null;
  masked_key: string | null;
  updated_at: string | null;
}

const DEFAULT_AGENT_ASSIGNMENTS: readonly AgentModelAssignment[] = [
  { agentId: 'coding', providerId: 'sandbox', model: 'bavanexus-sandbox-v1' },
  { agentId: 'workspace', providerId: 'sandbox', model: 'bavanexus-sandbox-v1' },
  { agentId: 'knowledge', providerId: 'sandbox', model: 'bavanexus-sandbox-v1' },
  { agentId: 'research', providerId: 'sandbox', model: 'bavanexus-sandbox-v1' }
] as const;

export class ProvidersRepository {
  constructor(
    private readonly db: BavaDatabase,
    private readonly cipher: SecretCipher
  ) {}

  private readStoredMap(): Map<ProviderId, StoredProviderRow> {
    const rows = this.db.getAllRows(
      'SELECT provider_id, enabled, model, base_url, encrypted_key, masked_key, updated_at FROM provider_configs'
    );
    const map = new Map<ProviderId, StoredProviderRow>();
    for (const row of rows) {
      if (isProviderId(row.provider_id)) {
        map.set(row.provider_id, {
          provider_id: row.provider_id,
          enabled: Number(row.enabled ?? 0),
          model: typeof row.model === 'string' ? row.model : '',
          base_url: typeof row.base_url === 'string' ? row.base_url : '',
          encrypted_key: typeof row.encrypted_key === 'string' ? row.encrypted_key : null,
          masked_key: typeof row.masked_key === 'string' ? row.masked_key : null,
          updated_at: typeof row.updated_at === 'string' ? row.updated_at : null
        });
      }
    }
    return map;
  }

  listConfigs(): ProviderConfigView[] {
    const stored = this.readStoredMap();
    return PROVIDER_CATALOG.map((catalog) => {
      const row = stored.get(catalog.id);
      const isSandbox = catalog.id === 'sandbox';
      return {
        id: catalog.id,
        name: catalog.name,
        pricingTier: catalog.pricingTier,
        requiresApiKey: catalog.requiresApiKey,
        editableBaseUrl: catalog.editableBaseUrl,
        enabled: isSandbox ? true : Boolean(row?.enabled),
        model: row?.model || catalog.defaultModel,
        availableModels: catalog.availableModels,
        baseUrl: row?.base_url || catalog.defaultBaseUrl,
        hasApiKey: Boolean(row?.encrypted_key),
        maskedKey: row?.masked_key ?? null,
        updatedAt: row?.updated_at ?? null
      };
    });
  }

  getConfig(providerId: ProviderId): ProviderConfigView {
    const found = this.listConfigs().find((item) => item.id === providerId);
    if (!found) {
      throw new Error(`Unknown provider id: ${providerId}`);
    }
    return found;
  }

  getDecryptedApiKey(providerId: ProviderId): string | null {
    const stored = this.readStoredMap().get(providerId);
    if (!stored?.encrypted_key) {
      return null;
    }
    return this.cipher.decrypt(stored.encrypted_key);
  }

  updateConfig(input: unknown): ProviderConfigView {
    const patch = sanitizeProviderConfigUpdate(input);
    const catalog = getProviderCatalogEntry(patch.providerId);
    const existingRow = this.readStoredMap().get(patch.providerId);

    const enabled =
      patch.providerId === 'sandbox'
        ? 1
        : patch.enabled !== undefined
          ? patch.enabled
            ? 1
            : 0
          : existingRow?.enabled ?? 0;

    const model = patch.model ?? existingRow?.model ?? catalog.defaultModel;
    const baseUrl =
      patch.baseUrl !== undefined && catalog.editableBaseUrl
        ? patch.baseUrl
        : existingRow?.base_url ?? catalog.defaultBaseUrl;

    let encryptedKey = existingRow?.encrypted_key ?? null;
    let maskedKey = existingRow?.masked_key ?? null;

    if (patch.apiKey !== undefined && patch.providerId !== 'sandbox') {
      encryptedKey = this.cipher.encrypt(patch.apiKey);
      maskedKey = maskApiKey(patch.apiKey);
    }

    const updatedAt = new Date().toISOString();

    this.db.run(
      `INSERT INTO provider_configs (provider_id, enabled, model, base_url, encrypted_key, masked_key, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(provider_id) DO UPDATE SET
         enabled = excluded.enabled,
         model = excluded.model,
         base_url = excluded.base_url,
         encrypted_key = excluded.encrypted_key,
         masked_key = excluded.masked_key,
         updated_at = excluded.updated_at`,
      [patch.providerId, enabled, model, baseUrl, encryptedKey, maskedKey, updatedAt]
    );

    return this.getConfig(patch.providerId);
  }

  clearApiKey(providerId: ProviderId): ProviderConfigView {
    const existing = this.getConfig(providerId);
    const updatedAt = new Date().toISOString();
    this.db.run(
      `INSERT INTO provider_configs (provider_id, enabled, model, base_url, encrypted_key, masked_key, updated_at)
       VALUES (?, ?, ?, ?, NULL, NULL, ?)
       ON CONFLICT(provider_id) DO UPDATE SET
         encrypted_key = NULL,
         masked_key = NULL,
         updated_at = excluded.updated_at`,
      [providerId, existing.enabled ? 1 : 0, existing.model, existing.baseUrl, updatedAt]
    );
    return this.getConfig(providerId);
  }

  listAssignments(): AgentModelAssignment[] {
    const rows = this.db.getAllRows(
      'SELECT agent_id, provider_id, model FROM agent_model_assignments'
    );
    const stored = new Map<string, AgentModelAssignment>();
    for (const row of rows) {
      if (
        typeof row.agent_id === 'string' &&
        isProviderId(row.provider_id) &&
        typeof row.model === 'string' &&
        row.model.trim().length > 0
      ) {
        stored.set(row.agent_id, {
          agentId: row.agent_id,
          providerId: row.provider_id,
          model: row.model
        });
      }
    }

    return DEFAULT_AGENT_ASSIGNMENTS.map(
      (def) => stored.get(def.agentId) ?? { ...def }
    );
  }

  getAssignment(agentId: string): AgentModelAssignment {
    const found = this.listAssignments().find((a) => a.agentId === agentId);
    return found ?? { agentId, providerId: 'sandbox', model: 'bavanexus-sandbox-v1' };
  }

  setAssignment(input: unknown): AgentModelAssignment {
    const assignment = sanitizeAgentModelAssignment(input);
    this.db.run(
      `INSERT INTO agent_model_assignments (agent_id, provider_id, model)
       VALUES (?, ?, ?)
       ON CONFLICT(agent_id) DO UPDATE SET
         provider_id = excluded.provider_id,
         model = excluded.model`,
      [assignment.agentId, assignment.providerId, assignment.model]
    );
    return assignment;
  }
}
