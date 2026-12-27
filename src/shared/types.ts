import type {
  AgentLogEntry,
  AgentSnapshot,
  ApprovalDecision,
  WorkspaceFileEntry
} from './agentTypes';
import type { ChatAPI } from './chatTypes';
import type { ProvidersAPI } from './providerTypes';

export const THEME_IDS = ['cyber-emerald', 'deep-indigo', 'titanium-slate'] as const;
export type ThemeId = (typeof THEME_IDS)[number];

export const LOCALE_IDS = ['en', 'cs'] as const;
export type LocaleId = (typeof LOCALE_IDS)[number];

export const VIEW_IDS = [
  'dashboard',
  'workspace',
  'orchestrator',
  'knowledge',
  'providers',
  'settings',
  'help',
  'chat'
] as const;
export type ViewId = (typeof VIEW_IDS)[number];

export interface AppPreferences {
  theme: ThemeId;
  locale: LocaleId;
  activeView: ViewId;
  drawerOpen: boolean;
  sidebarSize: number;
  drawerSize: number;
}

export const DEFAULT_PREFERENCES: AppPreferences = {
  theme: 'cyber-emerald',
  locale: 'en',
  activeView: 'dashboard',
  drawerOpen: true,
  sidebarSize: 22,
  drawerSize: 30
};

export interface PlatformInfo {
  platform: string;
  arch: string;
  electron: string;
  node: string;
}

export interface AgentsAPI {
  list: () => Promise<AgentSnapshot[]>;
  sendInstruction: (agentId: string, instruction: string) => Promise<AgentSnapshot>;
  resolveApproval: (
    agentId: string,
    approvalId: string,
    decision: ApprovalDecision
  ) => Promise<AgentSnapshot>;
  stop: (agentId: string) => Promise<AgentSnapshot>;
  getLogs: () => Promise<AgentLogEntry[]>;
  clearLogs: () => Promise<void>;
  listFiles: (agentId: string) => Promise<WorkspaceFileEntry[]>;
  selectWorkspace: (agentId: string) => Promise<AgentSnapshot | null>;
  onStateChanged: (listener: (snapshot: AgentSnapshot) => void) => () => void;
  onLog: (listener: (entry: AgentLogEntry) => void) => () => void;
}

export interface BavaNexusAPI {
  preferences: {
    get: () => Promise<AppPreferences>;
    update: (patch: Partial<AppPreferences>) => Promise<AppPreferences>;
  };
  app: {
    getVersion: () => Promise<string>;
    getPlatformInfo: () => Promise<PlatformInfo>;
  };
  agents: AgentsAPI;
  providers: ProvidersAPI;
  chat: ChatAPI;
}

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && (THEME_IDS as readonly string[]).includes(value);
}

export function isLocaleId(value: unknown): value is LocaleId {
  return typeof value === 'string' && (LOCALE_IDS as readonly string[]).includes(value);
}

export function isViewId(value: unknown): value is ViewId {
  return typeof value === 'string' && (VIEW_IDS as readonly string[]).includes(value);
}

export function sanitizePreferencesPatch(input: unknown): Partial<AppPreferences> {
  if (typeof input !== 'object' || input === null) {
    throw new Error('Invalid preferences patch: expected an object');
  }

  const record = input as Record<string, unknown>;
  const patch: Partial<AppPreferences> = {};

  if ('theme' in record) {
    if (!isThemeId(record.theme)) {
      throw new Error(`Invalid theme id: ${String(record.theme)}`);
    }
    patch.theme = record.theme;
  }

  if ('locale' in record) {
    if (!isLocaleId(record.locale)) {
      throw new Error(`Invalid locale id: ${String(record.locale)}`);
    }
    patch.locale = record.locale;
  }

  if ('activeView' in record) {
    if (!isViewId(record.activeView)) {
      throw new Error(`Invalid view id: ${String(record.activeView)}`);
    }
    patch.activeView = record.activeView;
  }

  if ('drawerOpen' in record) {
    if (typeof record.drawerOpen !== 'boolean') {
      throw new Error('Invalid drawerOpen value: expected boolean');
    }
    patch.drawerOpen = record.drawerOpen;
  }

  if ('sidebarSize' in record) {
    if (
      typeof record.sidebarSize !== 'number' ||
      !Number.isFinite(record.sidebarSize) ||
      record.sidebarSize < 12 ||
      record.sidebarSize > 45
    ) {
      throw new Error('Invalid sidebarSize: expected finite number between 12 and 45');
    }
    patch.sidebarSize = Math.round(record.sidebarSize * 10) / 10;
  }

  if ('drawerSize' in record) {
    if (
      typeof record.drawerSize !== 'number' ||
      !Number.isFinite(record.drawerSize) ||
      record.drawerSize < 15 ||
      record.drawerSize > 60
    ) {
      throw new Error('Invalid drawerSize: expected finite number between 15 and 60');
    }
    patch.drawerSize = Math.round(record.drawerSize * 10) / 10;
  }

  return patch;
}
