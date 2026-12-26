import { app, ipcMain } from 'electron';
import type {
  AgentLogEntry,
  AgentSnapshot,
  ApprovalDecision,
  WorkspaceFileEntry
} from '@shared/agentTypes';
import { IPC_CHANNELS } from '@shared/ipc';
import type { AppPreferences, PlatformInfo } from '@shared/types';
import { AgentManager } from '../domain/agent-manager/agentManager';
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
  agentManager: AgentManager
): void {
  ipcMain.handle(IPC_CHANNELS.PREFERENCES_GET, (): AppPreferences => {
    return preferencesRepo.get();
  });

  ipcMain.handle(IPC_CHANNELS.PREFERENCES_UPDATE, (_event, patch: unknown): AppPreferences => {
    return preferencesRepo.update(patch);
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
}
