import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { BavaDatabase } from '../../src/main/storage/database';
import { PreferencesRepository } from '../../src/main/storage/preferencesRepo';
import { DEFAULT_PREFERENCES, sanitizePreferencesPatch } from '@shared/types';

describe('Preferences validation & SQLite persistence', () => {
  it('accepts valid preference patches and rejects invalid values', () => {
    expect(
      sanitizePreferencesPatch({
        theme: 'titanium-slate',
        locale: 'cs',
        activeView: 'orchestrator',
        drawerOpen: false,
        sidebarSize: 25,
        drawerSize: 32
      })
    ).toEqual({
      theme: 'titanium-slate',
      locale: 'cs',
      activeView: 'orchestrator',
      drawerOpen: false,
      sidebarSize: 25,
      drawerSize: 32
    });

    expect(() => sanitizePreferencesPatch({ theme: 'invalid-theme' })).toThrow();
    expect(() => sanitizePreferencesPatch({ locale: 'de' })).toThrow();
    expect(() => sanitizePreferencesPatch({ activeView: 'unknown' })).toThrow();
    expect(() => sanitizePreferencesPatch({ sidebarSize: 99 })).toThrow();
    expect(() => sanitizePreferencesPatch(null)).toThrow();
  });

  it('persists preferences to a real SQLite file and reloads them across restarts', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bavanexus-test-'));
    const dbFile = path.join(tmpDir, 'bavanexus.db');

    try {
      const db1 = await BavaDatabase.open(dbFile);
      const repo1 = new PreferencesRepository(db1);
      expect(repo1.get()).toEqual(DEFAULT_PREFERENCES);

      const updated = repo1.update({
        theme: 'deep-indigo',
        locale: 'cs',
        activeView: 'settings',
        drawerOpen: false
      });
      expect(updated.theme).toBe('deep-indigo');
      expect(updated.locale).toBe('cs');
      expect(updated.activeView).toBe('settings');
      expect(updated.drawerOpen).toBe(false);
      db1.close();

      // Re-open from disk to prove real SQLite persistence
      const db2 = await BavaDatabase.open(dbFile);
      const repo2 = new PreferencesRepository(db2);
      expect(repo2.get()).toEqual(updated);
      db2.close();
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
