import { app, ipcMain } from 'electron';
import { IPC_CHANNELS } from '@shared/ipc';
import type { AppPreferences, PlatformInfo } from '@shared/types';
import { PreferencesRepository } from '../storage/preferencesRepo';

export function registerIpcHandlers(preferencesRepo: PreferencesRepository): void {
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
}
