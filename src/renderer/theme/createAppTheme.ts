import { alpha, createTheme, type Theme } from '@mui/material/styles';
import designTokens from '@design/tokens/design-tokens.json';
import { THEME_IDS, type ThemeId } from '@shared/types';

export interface ThemePresetMeta {
  id: ThemeId;
  label: string;
  subtitle: string;
  swatches: [string, string, string];
  splashAsset: string;
}

export const THEME_PRESETS: ThemePresetMeta[] = THEME_IDS.map((id) => {
  const t = designTokens.themes[id];
  return {
    id,
    label: t.label,
    subtitle: t.subtitle,
    swatches: [t.palette.background.default, t.palette.primary.main, t.palette.secondary.main],
    splashAsset: t.splashAsset
  };
});

export function getNextThemeId(current: ThemeId): ThemeId {
  const index = THEME_IDS.indexOf(current);
  return THEME_IDS[(index + 1) % THEME_IDS.length];
}

export function createAppTheme(themeId: ThemeId): Theme {
  const tokenTheme = designTokens.themes[themeId] ?? designTokens.themes['cyber-emerald'];
  const { palette } = tokenTheme;
  const { semantic, typography, radii, layout } = designTokens;

  return createTheme({
    palette: {
      mode: 'dark',
      background: {
        default: palette.background.default,
        paper: palette.background.paper
      },
      surface: {
        elevated: palette.background.elevated
      },
      border: {
        subtle: palette.border.subtle,
        strong: palette.border.strong
      },
      primary: {
        main: palette.primary.main,
        light: palette.primary.light,
        dark: palette.primary.dark,
        contrastText: palette.primary.contrastText
      },
      secondary: {
        main: palette.secondary.main,
        contrastText: palette.secondary.contrastText
      },
      text: {
        primary: palette.text.primary,
        secondary: palette.text.secondary,
        disabled: palette.text.disabled
      },
      divider: palette.border.subtle,
      success: {
        main: semantic.success
      },
      warning: {
        main: semantic.warning
      },
      error: {
        main: semantic.error
      },
      info: {
        main: semantic.info
      },
      status: {
        active: semantic.active,
        success: semantic.success,
        warning: semantic.warning,
        error: semantic.error,
        idle: semantic.idle,
        info: semantic.info
      }
    },
    shape: {
      borderRadius: radii.md
    },
    typography: {
      fontFamily: typography.fontFamily.ui,
      fontSize: 13,
      h5: {
        fontSize: typography.fontSize.xl,
        fontWeight: typography.fontWeight.bold,
        letterSpacing: '-0.015em'
      },
      h6: {
        fontSize: typography.fontSize.lg,
        fontWeight: typography.fontWeight.semibold,
        letterSpacing: '-0.01em'
      },
      subtitle1: {
        fontSize: typography.fontSize.md,
        fontWeight: typography.fontWeight.semibold
      },
      subtitle2: {
        fontSize: typography.fontSize.sm,
        fontWeight: typography.fontWeight.semibold
      },
      body1: {
        fontSize: typography.fontSize.base
      },
      body2: {
        fontSize: typography.fontSize.sm
      },
      caption: {
        fontSize: typography.fontSize.xs
      },
      button: {
        textTransform: 'none',
        fontWeight: typography.fontWeight.medium
      }
    },
    custom: {
      fontMono: typography.fontFamily.mono,
      radii,
      layout
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          '*': {
            boxSizing: 'border-box'
          },
          'html, body, #root': {
            height: '100%',
            margin: 0,
            padding: 0,
            overflow: 'hidden',
            backgroundColor: palette.background.default,
            color: palette.text.primary
          },
          '::-webkit-scrollbar': {
            width: 8,
            height: 8
          },
          '::-webkit-scrollbar-track': {
            background: 'transparent'
          },
          '::-webkit-scrollbar-thumb': {
            backgroundColor: palette.border.strong,
            borderRadius: 9999
          },
          '::-webkit-scrollbar-thumb:hover': {
            backgroundColor: alpha(palette.primary.main, 0.6)
          }
        }
      },
      MuiPaper: {
        defaultProps: {
          elevation: 0
        },
        styleOverrides: {
          root: {
            backgroundImage: 'none',
            borderRadius: radii.panel
          }
        }
      },
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: radii.md
          }
        }
      },
      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: radii.sm,
            fontWeight: typography.fontWeight.medium
          }
        }
      },
      MuiTooltip: {
        styleOverrides: {
          tooltip: {
            backgroundColor: palette.background.elevated,
            color: palette.text.primary,
            border: `1px solid ${palette.border.strong}`,
            fontSize: typography.fontSize.xs
          }
        }
      }
    }
  });
}
