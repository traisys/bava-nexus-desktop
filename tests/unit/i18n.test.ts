import { describe, expect, it } from 'vitest';
import { cs } from '@renderer/i18n/cs';
import { en } from '@renderer/i18n/en';

describe('i18n dictionaries (EN / CS)', () => {
  it('maintains 100% key parity between English and Czech', () => {
    const enKeys = Object.keys(en).sort();
    const csKeys = Object.keys(cs).sort();
    expect(csKeys).toEqual(enKeys);
  });

  it('has non-empty trimmed values for every English and Czech key', () => {
    for (const [key, value] of Object.entries(en)) {
      expect(value.trim().length, `en["${key}"] should not be empty`).toBeGreaterThan(0);
    }
    for (const [key, value] of Object.entries(cs)) {
      expect(value.trim().length, `cs["${key}"] should not be empty`).toBeGreaterThan(0);
    }
  });

  it('translates core navigation labels distinctly into Czech', () => {
    expect(cs['nav.dashboard']).not.toEqual(en['nav.dashboard']);
    expect(cs['nav.settings']).not.toEqual(en['nav.settings']);
    expect(cs['app.sandboxMode']).not.toEqual(en['app.sandboxMode']);
  });
});
