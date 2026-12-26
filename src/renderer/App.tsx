import type { ReactElement } from 'react';
import { Box, Button, Chip, Paper, Stack, Typography } from '@mui/material';
import { BrandLogo } from './components/BrandLogo';
import { useI18n } from './i18n/I18nProvider';
import { useAppState } from './state/AppStateProvider';
import { THEME_PRESETS } from './theme/createAppTheme';

export function App(): ReactElement {
  const { preferences, version, setTheme } = useAppState();
  const { locale, toggleLocale, t } = useI18n();

  return (
    <Box
      sx={{
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: 3,
        bgcolor: 'background.default'
      }}
    >
      <Paper
        sx={{
          p: 4,
          maxWidth: 640,
          width: '100%',
          bgcolor: 'background.paper',
          border: 1,
          borderColor: 'border.subtle'
        }}
      >
        <Stack spacing={3}>
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Stack direction="row" spacing={1.5} alignItems="center">
              <BrandLogo size={34} />
              <Box>
                <Typography variant="h5">{t('app.name')}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {t('app.subtitle')}
                </Typography>
              </Box>
            </Stack>

            <Stack direction="row" spacing={1} alignItems="center">
              <Chip label={`v${version}`} size="small" color="primary" variant="outlined" />
              <Button size="small" variant="outlined" onClick={toggleLocale}>
                {locale.toUpperCase()}
              </Button>
            </Stack>
          </Stack>

          <Box>
            <Typography variant="subtitle2" sx={{ mb: 1.25 }}>
              {t('settings.appearance')}
            </Typography>
            <Stack direction="row" spacing={1.5}>
              {THEME_PRESETS.map((preset) => {
                const selected = preferences.theme === preset.id;
                return (
                  <Button
                    key={preset.id}
                    variant={selected ? 'contained' : 'outlined'}
                    size="small"
                    onClick={() => setTheme(preset.id)}
                  >
                    {preset.label}
                  </Button>
                );
              })}
            </Stack>
          </Box>
        </Stack>
      </Paper>
    </Box>
  );
}
