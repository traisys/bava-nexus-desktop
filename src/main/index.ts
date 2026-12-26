import path from 'path';
import { app, BrowserWindow } from 'electron';
import { registerIpcHandlers } from './ipc/registerIpc';
import { BavaDatabase } from './storage/database';
import { PreferencesRepository } from './storage/preferencesRepo';

let database: BavaDatabase | null = null;

function resolveAppIconPath(): string {
  return path.join(app.getAppPath(), 'design', 'assets', 'app-icon.png');
}

function createMainWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1080,
    minHeight: 700,
    show: false,
    title: 'BavaNexus — Modular Multi-Agent AI Platform',
    icon: resolveAppIconPath(),
    backgroundColor: '#0B0F12',
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  win.once('ready-to-show', () => {
    win.show();
  });

  if (process.env.ELECTRON_RENDERER_URL) {
    void win.loadURL(process.env.ELECTRON_RENDERER_URL);
  } else {
    void win.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  return win;
}

async function bootstrap(): Promise<void> {
  const dbPath = path.join(app.getPath('userData'), 'bavanexus.db');
  database = await BavaDatabase.open(dbPath);
  const preferencesRepo = new PreferencesRepository(database);

  registerIpcHandlers(preferencesRepo);
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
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
