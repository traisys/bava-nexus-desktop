import {
  DEFAULT_PREFERENCES,
  sanitizePreferencesPatch,
  type AppPreferences
} from '@shared/types';
import { BavaDatabase } from './database';

export class PreferencesRepository {
  constructor(private readonly db: BavaDatabase) {}

  get(): AppPreferences {
    const rows = this.db.getAllRows('SELECT key, value FROM preferences');
    const raw: Record<string, unknown> = {};

    for (const row of rows) {
      const key = row.key;
      const value = row.value;
      if (typeof key === 'string' && typeof value === 'string') {
        try {
          raw[key] = JSON.parse(value) as unknown;
        } catch {
          // Ignore malformed persisted entries and fall back to defaults
        }
      }
    }

    try {
      const sanitized = sanitizePreferencesPatch(raw);
      return { ...DEFAULT_PREFERENCES, ...sanitized };
    } catch {
      return { ...DEFAULT_PREFERENCES };
    }
  }

  update(patchInput: unknown): AppPreferences {
    const validPatch = sanitizePreferencesPatch(patchInput);

    for (const [key, value] of Object.entries(validPatch)) {
      if (value !== undefined) {
        this.db.run(
          'INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
          [key, JSON.stringify(value)]
        );
      }
    }

    return this.get();
  }
}
