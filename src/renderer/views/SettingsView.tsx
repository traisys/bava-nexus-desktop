import { type ReactElement } from 'react';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import KeyboardOutlinedIcon from '@mui/icons-material/KeyboardOutlined';
import LanguageOutlinedIcon from '@mui/icons-material/LanguageOutlined';
import PaletteOutlinedIcon from '@mui/icons-material/PaletteOutlined';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import { Box, ButtonBase, Paper, Stack, Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import type { PermissionMode } from '@shared/types';
import { useI18n } from '../i18n/I18nProvider';
import { useAppState } from '../state/AppStateProvider';
import { THEME_PRESETS } from '../theme/createAppTheme';

export function SettingsView(): ReactElement {
  const theme = useTheme();
  const { t, locale, setLocale } = useI18n();
  const { preferences, setTheme, updatePreferences } = useAppState();

  const shortcuts = [
    { label: t('settings.shortcut.views'), keys: '1 - 8' },
    { label: t('settings.shortcut.theme'), keys: 'Alt + T' },
    { label: t('settings.shortcut.locale'), keys: 'Alt + L' },
    { label: t('settings.shortcut.drawer'), keys: 'Ctrl + `' }
  ];

  const permissionModes: Array<{
    id: PermissionMode;
    label: string;
    desc: string;
  }> = [
    {
      id: 'strict',
      label: t('settings.permission.strict'),
      desc: t('settings.permission.strictDesc')
    },
    {
      id: 'auto-edit',
      label: t('settings.permission.autoEdit'),
      desc: t('settings.permission.autoEditDesc')
    },
    {
      id: 'full-auto',
      label: t('settings.permission.fullAuto'),
      desc: t('settings.permission.fullAutoDesc')
    }
  ];

  return (
    <Box
      sx={{
        flex: 1,
        minHeight: 0,
        overflow: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: `${theme.custom.layout.panelGap}px`
      }}
    >
      <Paper sx={{ px: 2.5, py: 2, border: 1, borderColor: 'border.subtle', flexShrink: 0 }}>
        <Typography variant="h5">{t('settings.title')}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
          {t('settings.subtitle')}
        </Typography>
      </Paper>

      <Paper sx={{ p: 2.5, border: 1, borderColor: 'border.subtle', flexShrink: 0 }}>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
          <PaletteOutlinedIcon sx={{ fontSize: 18, color: 'primary.main' }} />
          <Typography variant="subtitle1">{t('settings.appearance')}</Typography>
        </Stack>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
            gap: 1.5
          }}
        >
          {THEME_PRESETS.map((preset) => {
            const selected = preferences.theme === preset.id;
            return (
              <ButtonBase
                key={preset.id}
                data-testid={`theme-preset-${preset.id}`}
                onClick={() => setTheme(preset.id)}
                sx={{
                  p: 2,
                  textAlign: 'left',
                  borderRadius: `${theme.custom.radii.panel}px`,
                  bgcolor: selected
                    ? alpha(theme.palette.primary.main, 0.12)
                    : 'surface.elevated',
                  border: 1,
                  borderColor: selected ? 'primary.main' : 'border.subtle',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'stretch',
                  gap: 1.25
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Stack direction="row" spacing={0.75}>
                    {preset.swatches.map((color, idx) => (
                      <Box
                        key={`${preset.id}-${idx}`}
                        sx={{
                          width: 14,
                          height: 14,
                          borderRadius: '50%',
                          bgcolor: color,
                          border: 1,
                          borderColor: 'border.strong'
                        }}
                      />
                    ))}
                  </Stack>
                  {selected && <CheckRoundedIcon sx={{ fontSize: 18, color: 'primary.light' }} />}
                </Stack>

                <Box>
                  <Typography variant="subtitle2">{preset.label}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {preset.subtitle}
                  </Typography>
                </Box>
              </ButtonBase>
            );
          })}
        </Box>
      </Paper>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' },
          gap: `${theme.custom.layout.panelGap}px`
        }}
      >
        <Paper sx={{ p: 2.5, border: 1, borderColor: 'border.subtle' }}>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
            <LanguageOutlinedIcon sx={{ fontSize: 18, color: 'primary.main' }} />
            <Typography variant="subtitle1">{t('settings.general')}</Typography>
          </Stack>

          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            sx={{ mb: 2.5 }}
          >
            <Box>
              <Typography variant="body2" fontWeight={600}>
                {t('settings.language')}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {t('settings.languageDesc')}
              </Typography>
            </Box>

            <Box
              sx={{
                display: 'flex',
                p: 0.35,
                borderRadius: `${theme.custom.radii.md}px`,
                bgcolor: 'surface.elevated',
                border: 1,
                borderColor: 'border.subtle'
              }}
            >
              {(
                [
                  ['en', 'English'],
                  ['cs', 'Čeština']
                ] as const
              ).map(([code, label]) => {
                const active = locale === code;
                return (
                  <ButtonBase
                    key={code}
                    data-testid={`settings-locale-${code}`}
                    onClick={() => setLocale(code)}
                    sx={{
                      px: 1.5,
                      py: 0.6,
                      borderRadius: `${theme.custom.radii.sm}px`,
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      color: active ? 'primary.contrastText' : 'text.secondary',
                      bgcolor: active ? 'primary.main' : 'transparent'
                    }}
                  >
                    {label}
                  </ButtonBase>
                );
              })}
            </Box>
          </Stack>

          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.25 }}>
            <KeyboardOutlinedIcon sx={{ fontSize: 16, color: 'primary.main' }} />
            <Typography variant="subtitle2">{t('settings.shortcuts')}</Typography>
          </Stack>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 1
            }}
          >
            {shortcuts.map((sc) => (
              <Box
                key={sc.keys}
                sx={{
                  px: 1.25,
                  py: 1,
                  borderRadius: `${theme.custom.radii.md}px`,
                  bgcolor: 'surface.elevated',
                  border: 1,
                  borderColor: 'border.subtle',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 1
                }}
              >
                <Typography variant="caption" color="text.secondary">
                  {sc.label}
                </Typography>
                <Box
                  sx={{
                    px: 0.75,
                    py: 0.25,
                    borderRadius: `${theme.custom.radii.sm}px`,
                    bgcolor: 'background.default',
                    border: 1,
                    borderColor: 'border.strong',
                    fontFamily: theme.custom.fontMono,
                    fontSize: '0.72rem',
                    color: 'primary.light',
                    flexShrink: 0
                  }}
                >
                  {sc.keys}
                </Box>
              </Box>
            ))}
          </Box>
        </Paper>

        <Paper sx={{ p: 2.5, border: 1, borderColor: 'border.subtle' }}>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
            <ShieldOutlinedIcon sx={{ fontSize: 18, color: 'primary.main' }} />
            <Typography variant="subtitle1">{t('settings.guardrails')}</Typography>
          </Stack>

          <Stack spacing={1.25}>
            {permissionModes.map((mode) => {
              const selected = preferences.permissionMode === mode.id;
              return (
                <ButtonBase
                  key={mode.id}
                  data-testid={`settings-permission-${mode.id}`}
                  onClick={() => updatePreferences({ permissionMode: mode.id })}
                  sx={{
                    p: 1.5,
                    textAlign: 'left',
                    borderRadius: `${theme.custom.radii.md}px`,
                    bgcolor: selected
                      ? alpha(theme.palette.primary.main, 0.14)
                      : 'surface.elevated',
                    border: 1,
                    borderColor: selected ? 'primary.main' : 'border.subtle',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 1.5
                  }}
                >
                  <Box>
                    <Typography variant="body2" fontWeight={600}>
                      {mode.label}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {mode.desc}
                    </Typography>
                  </Box>
                  {selected && <CheckRoundedIcon sx={{ fontSize: 18, color: 'primary.light', flexShrink: 0 }} />}
                </ButtonBase>
              );
            })}
          </Stack>
        </Paper>
      </Box>
    </Box>
  );
}
