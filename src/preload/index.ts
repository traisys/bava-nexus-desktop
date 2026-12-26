import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS } from '@shared/ipc';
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
  }
};

contextBridge.exposeInMainWorld('bavaNexus', bavaNexusApi);
