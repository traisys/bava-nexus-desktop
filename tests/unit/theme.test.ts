import { describe, expect, it } from 'vitest';
import { createAppTheme, getNextThemeId, THEME_PRESETS } from '@renderer/theme/createAppTheme';
import { THEME_IDS } from '@shared/types';

describe('MUI 3-Theme Engine (design-tokens.json)', () => {
  it('builds a valid dark MUI theme for every registered ThemeId', () => {
    expect(THEME_PRESETS).toHaveLength(3);

    for (const id of THEME_IDS) {
      const theme = createAppTheme(id);
      expect(theme.palette.mode).toBe('dark');
      expect(theme.palette.background.default).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(theme.palette.primary.main).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(theme.custom.radii.panel).toBe(12);
      expect(theme.custom.fontMono).toContain('JetBrains Mono');
    }
  });

  it('assigns distinct background and primary accent colors per theme', () => {
    const emerald = createAppTheme('cyber-emerald');
    const indigo = createAppTheme('deep-indigo');
    const slate = createAppTheme('titanium-slate');

    expect(emerald.palette.primary.main).not.toBe(indigo.palette.primary.main);
    expect(indigo.palette.primary.main).not.toBe(slate.palette.primary.main);
    expect(emerald.palette.background.default).not.toBe(slate.palette.background.default);
  });

  it('cycles themes deterministically for Alt+T shortcut', () => {
    expect(getNextThemeId('cyber-emerald')).toBe('deep-indigo');
    expect(getNextThemeId('deep-indigo')).toBe('titanium-slate');
    expect(getNextThemeId('titanium-slate')).toBe('cyber-emerald');
  });
});
