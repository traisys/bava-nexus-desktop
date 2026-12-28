import { app, dialog, ipcMain } from 'electron';
import type {
  AgentLogEntry,
  AgentSnapshot,
  ApprovalDecision,
  WorkspaceFileEntry
} from '@shared/agentTypes';
import type { ChatMessage, ChatSession, ChatTurnResult } from '@shared/chatTypes';
import { IPC_CHANNELS } from '@shared/ipc';
import type {
  OrchestratorPipelineRun,
  OrchestratorTemplate
} from '@shared/orchestratorTypes';
import {
  isProviderId,
  type AgentModelAssignment,
  type ProviderConfigView,
  type ProviderConnectionResult
} from '@shared/providerTypes';
import type { RagCollection, RagDocument, RagSearchHit } from '@shared/ragTypes';
import type { AppPreferences, PlatformInfo } from '@shared/types';
import { AgentManager } from '../domain/agent-manager/agentManager';
import { ChatService } from '../domain/chat/chatService';
import { AgentOrchestrator } from '../domain/orchestrator/agentOrchestrator';
import { ModelProviderGateway } from '../domain/providers/modelProviderGateway';
import { RagEngine } from '../domain/rag/ragEngine';
import { PreferencesRepository } from '../storage/preferencesRepo';

function assertNonEmptyString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`Invalid ${field}: expected non-empty string`);
  }
  return value;
}

function assertDecision(value: unknown): ApprovalDecision {
  if (value !== 'approve' && value !== 'deny') {
    throw new Error(`Invalid approval decision: ${String(value)}`);
  }
  return value;
}

export function registerIpcHandlers(
  preferencesRepo: PreferencesRepository,
  agentManager: AgentManager,
  providerGateway: ModelProviderGateway,
  chatService: ChatService,
  ragEngine: RagEngine,
  orchestrator: AgentOrchestrator
): void {
  ipcMain.handle(IPC_CHANNELS.PREFERENCES_GET, (): AppPreferences => {
    return preferencesRepo.get();
  });

  ipcMain.handle(IPC_CHANNELS.PREFERENCES_UPDATE, (_event, patch: unknown): AppPreferences => {
    const updated = preferencesRepo.update(patch);
    agentManager.setPermissionMode(updated.permissionMode);
    return updated;
  });

  ipcMain.handle(IPC_CHANNELS.APP_GET_VERSION, (): string => {
    return app.getVersion();
  });

  ipcMain.handle(IPC_CHANNELS.APP_GET_PLATFORM_INFO, (): PlatformInfo => {
    return {
      platform: process.platform,
      arch: process.arch,
      electron: process.versions.electron,
      node: process.versions.node
    };
  });

  ipcMain.handle(IPC_CHANNELS.AGENTS_LIST, (): AgentSnapshot[] => {
    return agentManager.listSnapshots();
  });

  ipcMain.handle(
    IPC_CHANNELS.AGENTS_SEND_INSTRUCTION,
    (_event, agentId: unknown, instruction: unknown): AgentSnapshot => {
      return agentManager.sendInstruction(
        assertNonEmptyString(agentId, 'agentId'),
        assertNonEmptyString(instruction, 'instruction')
      );
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.AGENTS_RESOLVE_APPROVAL,
    (_event, agentId: unknown, approvalId: unknown, decision: unknown): AgentSnapshot => {
      return agentManager.resolveApproval(
        assertNonEmptyString(agentId, 'agentId'),
        assertNonEmptyString(approvalId, 'approvalId'),
        assertDecision(decision)
      );
    }
  );

  ipcMain.handle(IPC_CHANNELS.AGENTS_STOP, (_event, agentId: unknown): AgentSnapshot => {
    return agentManager.stopAgent(assertNonEmptyString(agentId, 'agentId'));
  });

  ipcMain.handle(IPC_CHANNELS.AGENTS_CLEAR_MESSAGES, (_event, agentId: unknown): AgentSnapshot => {
    return agentManager.clearAgentMessages(assertNonEmptyString(agentId, 'agentId'));
  });

  ipcMain.handle(IPC_CHANNELS.AGENTS_GET_LOGS, (): AgentLogEntry[] => {
    return agentManager.getLogs();
  });

  ipcMain.handle(IPC_CHANNELS.AGENTS_CLEAR_LOGS, (): void => {
    agentManager.clearLogs();
  });

  ipcMain.handle(
    IPC_CHANNELS.AGENTS_LIST_FILES,
    (_event, agentId: unknown): WorkspaceFileEntry[] => {
      return agentManager.listWorkspaceFiles(assertNonEmptyString(agentId, 'agentId'));
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.AGENTS_READ_FILE,
    (_event, agentId: unknown, relativePath: unknown): { path: string; content: string; lines: number } => {
      return agentManager.readWorkspaceFile(
        assertNonEmptyString(agentId, 'agentId'),
        assertNonEmptyString(relativePath, 'relativePath')
      );
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.AGENTS_WRITE_FILE,
    (_event, agentId: unknown, relativePath: unknown, content: unknown): { path: string; bytes: number } => {
      if (typeof content !== 'string') {
        throw new Error('Invalid content: expected string');
      }
      return agentManager.writeWorkspaceFile(
        assertNonEmptyString(agentId, 'agentId'),
        assertNonEmptyString(relativePath, 'relativePath'),
        content
      );
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.AGENTS_RUN_TERMINAL,
    (_event, agentId: unknown, command: unknown): Promise<{ ok: boolean; output: string }> => {
      return agentManager.runTerminalCommand(
        assertNonEmptyString(agentId, 'agentId'),
        assertNonEmptyString(command, 'command')
      );
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.AGENTS_SELECT_WORKSPACE,
    async (_event, agentId: unknown): Promise<AgentSnapshot | null> => {
      const validId = assertNonEmptyString(agentId, 'agentId');
      const result = await dialog.showOpenDialog({
        title: 'Select Workspace Folder',
        properties: ['openDirectory', 'createDirectory']
      });
      if (result.canceled || result.filePaths.length === 0) {
        return null;
      }
      return agentManager.setAgentWorkspaceRoot(validId, result.filePaths[0]);
    }
  );

  ipcMain.handle(IPC_CHANNELS.PROVIDERS_LIST, (): ProviderConfigView[] => {
    return providerGateway.listConfigs();
  });

  ipcMain.handle(
    IPC_CHANNELS.PROVIDERS_UPDATE,
    (_event, input: unknown): ProviderConfigView => {
      return providerGateway.updateConfig(input);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.PROVIDERS_CLEAR_KEY,
    (_event, providerId: unknown): ProviderConfigView => {
      if (!isProviderId(providerId)) {
        throw new Error(`Invalid provider id: ${String(providerId)}`);
      }
      return providerGateway.clearApiKey(providerId);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.PROVIDERS_TEST_CONNECTION,
    (_event, providerId: unknown): Promise<ProviderConnectionResult> => {
      if (!isProviderId(providerId)) {
        throw new Error(`Invalid provider id: ${String(providerId)}`);
      }
      return providerGateway.testConnection(providerId);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.PROVIDERS_FETCH_MODELS,
    (_event, providerId: unknown): Promise<string[]> => {
      if (!isProviderId(providerId)) {
        throw new Error(`Invalid provider id: ${String(providerId)}`);
      }
      return providerGateway.fetchModels(providerId);
    }
  );

  ipcMain.handle(IPC_CHANNELS.PROVIDERS_GET_ASSIGNMENTS, (): AgentModelAssignment[] => {
    return providerGateway.listAssignments();
  });

  ipcMain.handle(
    IPC_CHANNELS.PROVIDERS_SET_ASSIGNMENT,
    (_event, input: unknown): AgentModelAssignment => {
      const saved = providerGateway.setAssignment(input);
      agentManager.updateAgentModelLabel(saved.agentId, `${saved.providerId} / ${saved.model}`);
      return saved;
    }
  );

  ipcMain.handle(IPC_CHANNELS.CHAT_LIST_SESSIONS, (): ChatSession[] => {
    return chatService.listSessions();
  });

  ipcMain.handle(
    IPC_CHANNELS.CHAT_CREATE_SESSION,
    (_event, providerId?: unknown, model?: unknown): ChatSession => {
      return chatService.createSession(providerId, model);
    }
  );

  ipcMain.handle(IPC_CHANNELS.CHAT_DELETE_SESSION, (_event, sessionId: unknown): void => {
    chatService.deleteSession(assertNonEmptyString(sessionId, 'sessionId'));
  });

  ipcMain.handle(IPC_CHANNELS.CHAT_GET_MESSAGES, (_event, sessionId: unknown): ChatMessage[] => {
    return chatService.getMessages(assertNonEmptyString(sessionId, 'sessionId'));
  });

  ipcMain.handle(
    IPC_CHANNELS.CHAT_SEND_MESSAGE,
    (_event, input: unknown): Promise<ChatTurnResult> => {
      return chatService.sendMessage(input);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.CHAT_REGENERATE_LAST,
    (_event, input: unknown): Promise<ChatTurnResult> => {
      return chatService.regenerateLast(input);
    }
  );

  ipcMain.handle(IPC_CHANNELS.CHAT_CLEAR_SESSION, (_event, sessionId: unknown): ChatTurnResult => {
    return chatService.clearSession(assertNonEmptyString(sessionId, 'sessionId'));
  });

  ipcMain.handle(IPC_CHANNELS.RAG_LIST_COLLECTIONS, (): RagCollection[] => {
    return ragEngine.listCollections();
  });

  ipcMain.handle(
    IPC_CHANNELS.RAG_CREATE_COLLECTION,
    (_event, name: unknown, description?: unknown): RagCollection => {
      return ragEngine.createCollection(name, description);
    }
  );

  ipcMain.handle(IPC_CHANNELS.RAG_DELETE_COLLECTION, (_event, collectionId: unknown): void => {
    ragEngine.deleteCollection(assertNonEmptyString(collectionId, 'collectionId'));
  });

  ipcMain.handle(
    IPC_CHANNELS.RAG_LIST_DOCUMENTS,
    (_event, collectionId: unknown): RagDocument[] => {
      return ragEngine.listDocuments(assertNonEmptyString(collectionId, 'collectionId'));
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.RAG_ADD_DOCUMENTS_DIALOG,
    async (_event, collectionId: unknown): Promise<RagDocument[]> => {
      const validColId = assertNonEmptyString(collectionId, 'collectionId');
      const result = await dialog.showOpenDialog({
        title: 'Add Local Documents to Knowledge Collection',
        properties: ['openFile', 'multiSelections'],
        filters: [
          {
            name: 'Documents & Code',
            extensions: ['md', 'txt', 'json', 'csv', 'pdf', 'ts', 'tsx', 'js', 'jsx', 'html', 'css', 'yaml', 'yml']
          },
          { name: 'All Files', extensions: ['*'] }
        ]
      });
      if (result.canceled || result.filePaths.length === 0) {
        return [];
      }
      const added: RagDocument[] = [];
      for (const filePath of result.filePaths) {
        added.push(ragEngine.ingestFile(validColId, filePath));
      }
      return added;
    }
  );

  ipcMain.handle(IPC_CHANNELS.RAG_DELETE_DOCUMENT, (_event, documentId: unknown): void => {
    ragEngine.deleteDocument(assertNonEmptyString(documentId, 'documentId'));
  });

  ipcMain.handle(
    IPC_CHANNELS.RAG_REINDEX_COLLECTION,
    (_event, collectionId: unknown): RagCollection => {
      return ragEngine.reindexCollection(assertNonEmptyString(collectionId, 'collectionId'));
    }
  );

  ipcMain.handle(IPC_CHANNELS.RAG_SEARCH, (_event, input: unknown): RagSearchHit[] => {
    return ragEngine.search(input);
  });

  ipcMain.handle(IPC_CHANNELS.ORCHESTRATOR_LIST_TEMPLATES, (): OrchestratorTemplate[] => {
    return orchestrator.listTemplates();
  });

  ipcMain.handle(IPC_CHANNELS.ORCHESTRATOR_LIST_RUNS, (): OrchestratorPipelineRun[] => {
    return orchestrator.listRuns();
  });

  ipcMain.handle(
    IPC_CHANNELS.ORCHESTRATOR_GET_RUN,
    (_event, runId: unknown): OrchestratorPipelineRun | null => {
      return orchestrator.getRun(assertNonEmptyString(runId, 'runId'));
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.ORCHESTRATOR_START_RUN,
    (_event, payload: unknown): OrchestratorPipelineRun => {
      if (typeof payload !== 'object' || payload === null) {
        throw new Error('Invalid startRun payload: expected object');
      }
      const record = payload as Record<string, unknown>;
      const templateId = assertNonEmptyString(record.templateId, 'templateId');
      const goal = assertNonEmptyString(record.goal, 'goal');
      return orchestrator.startRun(templateId, goal);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.ORCHESTRATOR_CANCEL_RUN,
    (_event, runId: unknown): OrchestratorPipelineRun | null => {
      return orchestrator.cancelRun(assertNonEmptyString(runId, 'runId'));
    }
  );

  ipcMain.handle(IPC_CHANNELS.ORCHESTRATOR_DELETE_RUN, (_event, runId: unknown): void => {
    orchestrator.deleteRun(assertNonEmptyString(runId, 'runId'));
  });
}
