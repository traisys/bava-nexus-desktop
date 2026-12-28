import path from 'path';
import { pathToFileURL } from 'url';
import { app, BrowserWindow } from 'electron';
import type { ThemeId } from '@shared/types';
import { IPC_CHANNELS } from '@shared/ipc';
import { AgentManager } from './domain/agent-manager/agentManager';
import { ChatService } from './domain/chat/chatService';
import {
  AgentOrchestrator,
  createAgentManagerRunner
} from './domain/orchestrator/agentOrchestrator';
import { ModelProviderGateway } from './domain/providers/modelProviderGateway';
import { RagEngine } from './domain/rag/ragEngine';
import { policyFromPermissionMode } from './domain/security/sandboxGuard';
import { ElectronSecretCipher } from './domain/security/secretStore';
import { registerIpcHandlers } from './ipc/registerIpc';
import { ChatRepository } from './storage/chatRepo';
import { BavaDatabase } from './storage/database';
import { OrchestratorRepository } from './storage/orchestratorRepo';
import { PreferencesRepository } from './storage/preferencesRepo';
import { ProvidersRepository } from './storage/providersRepo';
import { RagRepository } from './storage/ragRepo';

const THEME_META: Record<ThemeId, { bg: string; accent: string; splashFile: string }> = {
  'cyber-emerald': {
    bg: '#0B0F12',
    accent: '#00FFB2',
    splashFile: 'splash-cyber-emerald.png'
  },
  'deep-indigo': {
    bg: '#090B12',
    accent: '#6366F1',
    splashFile: 'splash-deep-indigo.png'
  },
  'titanium-slate': {
    bg: '#0D1117',
    accent: '#00D4FF',
    splashFile: 'splash-titanium-slate.png'
  }
};

let database: BavaDatabase | null = null;

function resolveAssetPath(...segments: string[]): string {
  return path.join(app.getAppPath(), ...segments);
}

function createSplashWindow(theme: ThemeId, onShown?: () => void): BrowserWindow {
  const meta = THEME_META[theme] ?? THEME_META['cyber-emerald'];
  const splashImgUrl = pathToFileURL(resolveAssetPath('design', 'assets', meta.splashFile)).href;
  const splashHtmlPath = resolveAssetPath('splash', 'splash.html');

  const splash = new BrowserWindow({
    width: 760,
    height: 440,
    frame: false,
    transparent: true,
    resizable: false,
    center: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  splash.once('ready-to-show', () => {
    splash.show();
    onShown?.();
  });

  void splash.loadFile(splashHtmlPath, {
    query: {
      bg: splashImgUrl,
      accent: meta.accent,
      version: app.getVersion()
    }
  });

  return splash;
}

function updateSplashProgress(splash: BrowserWindow | null, percent: number, message: string): void {
  if (!splash || splash.isDestroyed()) {
    return;
  }
  const safeMsg = JSON.stringify(message);
  void splash.webContents
    .executeJavaScript(`window.__updateSplash && window.__updateSplash(${percent}, ${safeMsg});`)
    .catch(() => {
      // Splash window may already be closing
    });
}

function createMainWindow(theme: ThemeId, showImmediately = false): BrowserWindow {
  const meta = THEME_META[theme] ?? THEME_META['cyber-emerald'];
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1080,
    minHeight: 700,
    show: showImmediately,
    title: 'BavaNexus — Modular Multi-Agent AI Platform',
    icon: resolveAssetPath('design', 'assets', 'app-icon.png'),
    backgroundColor: meta.bg,
    autoHideMenuBar: true,
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: meta.bg,
      symbolColor: '#94A3B8',
      height: 44
    },
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  win.setMenu(null);

  if (process.env.ELECTRON_RENDERER_URL) {
    void win.loadURL(process.env.ELECTRON_RENDERER_URL);
  } else {
    void win.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  return win;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function bootstrap(): Promise<void> {
  const skipSplash = process.env.BAVANEXUS_SKIP_SPLASH === '1';

  const dbPath = path.join(app.getPath('userData'), 'bavanexus.db');
  database = await BavaDatabase.open(dbPath);
  const preferencesRepo = new PreferencesRepository(database);
  const initialPrefs = preferencesRepo.get();

  let splashShownAt: number | null = null;
  let splashShownResolve: (() => void) | null = null;
  const splashShownPromise = new Promise<void>((resolve) => {
    splashShownResolve = resolve;
  });

  const splash = skipSplash
    ? null
    : createSplashWindow(initialPrefs.theme, () => {
        splashShownAt = Date.now();
        splashShownResolve?.();
      });
  updateSplashProgress(splash, 35, 'Initializing local SQLite storage...');

  const secretCipher = new ElectronSecretCipher();
  const providersRepo = new ProvidersRepository(database, secretCipher);
  const providerGateway = new ModelProviderGateway(providersRepo);
  const chatRepo = new ChatRepository(database);
  const chatService = new ChatService(chatRepo, providerGateway);
  const ragRepo = new RagRepository(database);
  const ragEngine = new RagEngine(ragRepo);
  ragEngine.listCollections();

  const workspacesBaseDir = path.join(app.getPath('userData'), 'workspaces');
  const agentManager = new AgentManager({
    workspaceRoot: workspacesBaseDir,
    provider: providerGateway,
    policy: policyFromPermissionMode(initialPrefs.permissionMode),
    ragEngine
  });

  // Sync persisted agent model labels on startup
  for (const assignment of providerGateway.listAssignments()) {
    try {
      agentManager.updateAgentModelLabel(
        assignment.agentId,
        `${assignment.providerId} / ${assignment.model}`
      );
    } catch {
      // Ignore assignments for unknown agent ids
    }
  }

  const orchestratorRepo = new OrchestratorRepository(database);
  const orchestrator = new AgentOrchestrator(
    orchestratorRepo,
    createAgentManagerRunner(agentManager)
  );

  registerIpcHandlers(
    preferencesRepo,
    agentManager,
    providerGateway,
    chatService,
    ragEngine,
    orchestrator
  );
  updateSplashProgress(splash, 68, 'Initializing Agent Core & Sandbox Guard...');

  const mainWindow = createMainWindow(initialPrefs.theme, skipSplash);

  agentManager.subscribeState((snapshot) => {
    if (!mainWindow.isDestroyed()) {
      mainWindow.webContents.send(IPC_CHANNELS.AGENTS_STATE_EVENT, snapshot);
    }
  });

  agentManager.subscribeLog((entry) => {
    if (!mainWindow.isDestroyed()) {
      mainWindow.webContents.send(IPC_CHANNELS.AGENTS_LOG_EVENT, entry);
    }
  });

  orchestrator.subscribeRun((run) => {
    if (!mainWindow.isDestroyed()) {
      mainWindow.webContents.send(IPC_CHANNELS.ORCHESTRATOR_RUN_EVENT, run);
    }
  });

  let revealed = false;
  const revealMainWindow = (forceImmediate = false): void => {
    if (revealed) {
      return;
    }
    revealed = true;
    clearTimeout(failsafeTimer);

    void (async () => {
      updateSplashProgress(splash, 100, 'Preparing workspace shell...');
      if (splash && !forceImmediate) {
        if (splashShownAt === null) {
          await Promise.race([splashShownPromise, delay(1000)]);
        }
        const shownTime = splashShownAt ?? Date.now();
        const elapsed = Date.now() - shownTime;
        const minSplashMs = 1500;
        if (elapsed < minSplashMs) {
          await delay(minSplashMs - elapsed);
        }
      }
      if (splash && !splash.isDestroyed()) {
        splash.close();
      }
      if (!mainWindow.isDestroyed()) {
        mainWindow.show();
        mainWindow.focus();
      }
    })();
  };

  // Failsafe: never allow Splash Screen to hang indefinitely if ready-to-show is delayed
  const failsafeTimer = setTimeout(() => {
    revealMainWindow(true);
  }, 5500);

  mainWindow.once('ready-to-show', () => revealMainWindow(false));
  mainWindow.webContents.once('did-finish-load', () => revealMainWindow(false));
  mainWindow.webContents.on('did-fail-load', (_event, _code, _desc, _url, isMainFrame) => {
    if (isMainFrame) {
      revealMainWindow(true);
    }
  });
  mainWindow.webContents.on('render-process-gone', () => {
    revealMainWindow(true);
    if (!mainWindow.isDestroyed()) {
      void mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
    }
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      const currentPrefs = preferencesRepo.get();
      const win = createMainWindow(currentPrefs.theme);
      win.once('ready-to-show', () => win.show());
    }
  });
}

app.whenReady().then(() => {
  void bootstrap();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  database?.close();
  database = null;
});
