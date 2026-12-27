import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron';
import type {
  AgentLogEntry,
  AgentSnapshot,
  ApprovalDecision,
  WorkspaceFileEntry
} from '@shared/agentTypes';
import { IPC_CHANNELS } from '@shared/ipc';
import type {
  AgentModelAssignment,
  ProviderConfigUpdateInput,
  ProviderConfigView,
  ProviderConnectionResult,
  ProviderId
} from '@shared/providerTypes';
import type { AppPreferences, BavaNexusAPI, PlatformInfo } from '@shared/types';

const bavaNexusApi: BavaNexusAPI = {
  preferences: {
    get: (): Promise<AppPreferences> => ipcRenderer.invoke(IPC_CHANNELS.PREFERENCES_GET),
    update: (patch: Partial<AppPreferences>): Promise<AppPreferences> =>
      ipcRenderer.invoke(IPC_CHANNELS.PREFERENCES_UPDATE, patch)
  },
  app: {
    getVersion: (): Promise<string> => ipcRenderer.invoke(IPC_CHANNELS.APP_GET_VERSION),
    getPlatformInfo: (): Promise<PlatformInfo> =>
      ipcRenderer.invoke(IPC_CHANNELS.APP_GET_PLATFORM_INFO)
  },
  agents: {
    list: (): Promise<AgentSnapshot[]> => ipcRenderer.invoke(IPC_CHANNELS.AGENTS_LIST),
    sendInstruction: (agentId: string, instruction: string): Promise<AgentSnapshot> =>
      ipcRenderer.invoke(IPC_CHANNELS.AGENTS_SEND_INSTRUCTION, agentId, instruction),
    resolveApproval: (
      agentId: string,
      approvalId: string,
      decision: ApprovalDecision
    ): Promise<AgentSnapshot> =>
      ipcRenderer.invoke(IPC_CHANNELS.AGENTS_RESOLVE_APPROVAL, agentId, approvalId, decision),
    stop: (agentId: string): Promise<AgentSnapshot> =>
      ipcRenderer.invoke(IPC_CHANNELS.AGENTS_STOP, agentId),
    getLogs: (): Promise<AgentLogEntry[]> => ipcRenderer.invoke(IPC_CHANNELS.AGENTS_GET_LOGS),
    clearLogs: (): Promise<void> => ipcRenderer.invoke(IPC_CHANNELS.AGENTS_CLEAR_LOGS),
    listFiles: (agentId: string): Promise<WorkspaceFileEntry[]> =>
      ipcRenderer.invoke(IPC_CHANNELS.AGENTS_LIST_FILES, agentId),
    onStateChanged: (listener: (snapshot: AgentSnapshot) => void): (() => void) => {
      const handler = (_event: IpcRendererEvent, snapshot: AgentSnapshot): void => {
        listener(snapshot);
      };
      ipcRenderer.on(IPC_CHANNELS.AGENTS_STATE_EVENT, handler);
      return () => {
        ipcRenderer.removeListener(IPC_CHANNELS.AGENTS_STATE_EVENT, handler);
      };
    },
    onLog: (listener: (entry: AgentLogEntry) => void): (() => void) => {
      const handler = (_event: IpcRendererEvent, entry: AgentLogEntry): void => {
        listener(entry);
      };
      ipcRenderer.on(IPC_CHANNELS.AGENTS_LOG_EVENT, handler);
      return () => {
        ipcRenderer.removeListener(IPC_CHANNELS.AGENTS_LOG_EVENT, handler);
      };
    }
  },
  providers: {
    list: (): Promise<ProviderConfigView[]> => ipcRenderer.invoke(IPC_CHANNELS.PROVIDERS_LIST),
    update: (input: ProviderConfigUpdateInput): Promise<ProviderConfigView> =>
      ipcRenderer.invoke(IPC_CHANNELS.PROVIDERS_UPDATE, input),
    clearKey: (providerId: ProviderId): Promise<ProviderConfigView> =>
      ipcRenderer.invoke(IPC_CHANNELS.PROVIDERS_CLEAR_KEY, providerId),
    testConnection: (providerId: ProviderId): Promise<ProviderConnectionResult> =>
      ipcRenderer.invoke(IPC_CHANNELS.PROVIDERS_TEST_CONNECTION, providerId),
    getAssignments: (): Promise<AgentModelAssignment[]> =>
      ipcRenderer.invoke(IPC_CHANNELS.PROVIDERS_GET_ASSIGNMENTS),
    setAssignment: (assignment: AgentModelAssignment): Promise<AgentModelAssignment> =>
      ipcRenderer.invoke(IPC_CHANNELS.PROVIDERS_SET_ASSIGNMENT, assignment)
  }
};

contextBridge.exposeInMainWorld('bavaNexus', bavaNexusApi);
