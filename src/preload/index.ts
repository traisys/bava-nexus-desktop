import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron';
import type {
  AgentLogEntry,
  AgentSnapshot,
  ApprovalDecision,
  WorkspaceFileEntry
} from '@shared/agentTypes';
import type {
  ChatMessage,
  ChatRegenerateInput,
  ChatSendInput,
  ChatSession,
  ChatTurnResult
} from '@shared/chatTypes';
import { IPC_CHANNELS } from '@shared/ipc';
import type {
  OrchestratorPipelineRun,
  OrchestratorTemplate,
  StartOrchestratorRunPayload
} from '@shared/orchestratorTypes';
import type {
  AgentModelAssignment,
  ProviderConfigUpdateInput,
  ProviderConfigView,
  ProviderConnectionResult,
  ProviderId
} from '@shared/providerTypes';
import type { RagCollection, RagDocument, RagSearchHit, RagSearchInput } from '@shared/ragTypes';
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
    clearMessages: (agentId: string): Promise<AgentSnapshot> =>
      ipcRenderer.invoke(IPC_CHANNELS.AGENTS_CLEAR_MESSAGES, agentId),
    getLogs: (): Promise<AgentLogEntry[]> => ipcRenderer.invoke(IPC_CHANNELS.AGENTS_GET_LOGS),
    clearLogs: (): Promise<void> => ipcRenderer.invoke(IPC_CHANNELS.AGENTS_CLEAR_LOGS),
    listFiles: (agentId: string): Promise<WorkspaceFileEntry[]> =>
      ipcRenderer.invoke(IPC_CHANNELS.AGENTS_LIST_FILES, agentId),
    readFile: (
      agentId: string,
      relativePath: string
    ): Promise<{ path: string; content: string; lines: number }> =>
      ipcRenderer.invoke(IPC_CHANNELS.AGENTS_READ_FILE, agentId, relativePath),
    writeFile: (
      agentId: string,
      relativePath: string,
      content: string
    ): Promise<{ path: string; bytes: number }> =>
      ipcRenderer.invoke(IPC_CHANNELS.AGENTS_WRITE_FILE, agentId, relativePath, content),
    runTerminal: (agentId: string, command: string): Promise<{ ok: boolean; output: string }> =>
      ipcRenderer.invoke(IPC_CHANNELS.AGENTS_RUN_TERMINAL, agentId, command),
    selectWorkspace: (agentId: string): Promise<AgentSnapshot | null> =>
      ipcRenderer.invoke(IPC_CHANNELS.AGENTS_SELECT_WORKSPACE, agentId),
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
    fetchModels: (providerId: ProviderId): Promise<string[]> =>
      ipcRenderer.invoke(IPC_CHANNELS.PROVIDERS_FETCH_MODELS, providerId),
    getAssignments: (): Promise<AgentModelAssignment[]> =>
      ipcRenderer.invoke(IPC_CHANNELS.PROVIDERS_GET_ASSIGNMENTS),
    setAssignment: (assignment: AgentModelAssignment): Promise<AgentModelAssignment> =>
      ipcRenderer.invoke(IPC_CHANNELS.PROVIDERS_SET_ASSIGNMENT, assignment)
  },
  chat: {
    listSessions: (): Promise<ChatSession[]> => ipcRenderer.invoke(IPC_CHANNELS.CHAT_LIST_SESSIONS),
    createSession: (providerId?: ProviderId, model?: string): Promise<ChatSession> =>
      ipcRenderer.invoke(IPC_CHANNELS.CHAT_CREATE_SESSION, providerId, model),
    deleteSession: (sessionId: string): Promise<void> =>
      ipcRenderer.invoke(IPC_CHANNELS.CHAT_DELETE_SESSION, sessionId),
    getMessages: (sessionId: string): Promise<ChatMessage[]> =>
      ipcRenderer.invoke(IPC_CHANNELS.CHAT_GET_MESSAGES, sessionId),
    sendMessage: (input: ChatSendInput): Promise<ChatTurnResult> =>
      ipcRenderer.invoke(IPC_CHANNELS.CHAT_SEND_MESSAGE, input),
    regenerateLast: (input: ChatRegenerateInput): Promise<ChatTurnResult> =>
      ipcRenderer.invoke(IPC_CHANNELS.CHAT_REGENERATE_LAST, input),
    clearSession: (sessionId: string): Promise<ChatTurnResult> =>
      ipcRenderer.invoke(IPC_CHANNELS.CHAT_CLEAR_SESSION, sessionId)
  },
  rag: {
    listCollections: (): Promise<RagCollection[]> =>
      ipcRenderer.invoke(IPC_CHANNELS.RAG_LIST_COLLECTIONS),
    createCollection: (name: string, description?: string): Promise<RagCollection> =>
      ipcRenderer.invoke(IPC_CHANNELS.RAG_CREATE_COLLECTION, name, description),
    deleteCollection: (collectionId: string): Promise<void> =>
      ipcRenderer.invoke(IPC_CHANNELS.RAG_DELETE_COLLECTION, collectionId),
    listDocuments: (collectionId: string): Promise<RagDocument[]> =>
      ipcRenderer.invoke(IPC_CHANNELS.RAG_LIST_DOCUMENTS, collectionId),
    addDocumentsDialog: (collectionId: string): Promise<RagDocument[]> =>
      ipcRenderer.invoke(IPC_CHANNELS.RAG_ADD_DOCUMENTS_DIALOG, collectionId),
    deleteDocument: (documentId: string): Promise<void> =>
      ipcRenderer.invoke(IPC_CHANNELS.RAG_DELETE_DOCUMENT, documentId),
    reindexCollection: (collectionId: string): Promise<RagCollection> =>
      ipcRenderer.invoke(IPC_CHANNELS.RAG_REINDEX_COLLECTION, collectionId),
    search: (input: RagSearchInput): Promise<RagSearchHit[]> =>
      ipcRenderer.invoke(IPC_CHANNELS.RAG_SEARCH, input)
  },
  orchestrator: {
    listTemplates: (): Promise<OrchestratorTemplate[]> =>
      ipcRenderer.invoke(IPC_CHANNELS.ORCHESTRATOR_LIST_TEMPLATES),
    listRuns: (): Promise<OrchestratorPipelineRun[]> =>
      ipcRenderer.invoke(IPC_CHANNELS.ORCHESTRATOR_LIST_RUNS),
    getRun: (runId: string): Promise<OrchestratorPipelineRun | null> =>
      ipcRenderer.invoke(IPC_CHANNELS.ORCHESTRATOR_GET_RUN, runId),
    startRun: (payload: StartOrchestratorRunPayload): Promise<OrchestratorPipelineRun> =>
      ipcRenderer.invoke(IPC_CHANNELS.ORCHESTRATOR_START_RUN, payload),
    cancelRun: (runId: string): Promise<OrchestratorPipelineRun | null> =>
      ipcRenderer.invoke(IPC_CHANNELS.ORCHESTRATOR_CANCEL_RUN, runId),
    deleteRun: (runId: string): Promise<void> =>
      ipcRenderer.invoke(IPC_CHANNELS.ORCHESTRATOR_DELETE_RUN, runId),
    onRunUpdated: (listener: (run: OrchestratorPipelineRun) => void): (() => void) => {
      const handler = (_event: IpcRendererEvent, run: OrchestratorPipelineRun): void => {
        listener(run);
      };
      ipcRenderer.on(IPC_CHANNELS.ORCHESTRATOR_RUN_EVENT, handler);
      return () => {
        ipcRenderer.removeListener(IPC_CHANNELS.ORCHESTRATOR_RUN_EVENT, handler);
      };
    }
  }
};

contextBridge.exposeInMainWorld('bavaNexus', bavaNexusApi);
