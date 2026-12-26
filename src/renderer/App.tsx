import { useEffect, useState, type ReactElement } from 'react';
import { Box, Chip, Paper, Stack, Typography } from '@mui/material';
import type { AppPreferences, PlatformInfo } from '@shared/types';

export function App(): ReactElement {
  const [version, setVersion] = useState<string>('0.1.0');
  const [platform, setPlatform] = useState<PlatformInfo | null>(null);
  const [prefs, setPrefs] = useState<AppPreferences | null>(null);

  useEffect(() => {
    const api = window.bavaNexus;
    if (!api) {
      return;
    }

    void Promise.all([
      api.app.getVersion(),
      api.app.getPlatformInfo(),
      api.preferences.get()
    ]).then(([appVersion, platformInfo, loadedPrefs]) => {
      setVersion(appVersion);
      setPlatform(platformInfo);
      setPrefs(loadedPrefs);
    });
  }, []);

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: 3,
        bgcolor: 'background.default'
      }}
    >
      <Paper
        elevation={0}
        sx={{
          p: 4,
          maxWidth: 560,
          width: '100%',
          borderRadius: 3,
          border: 1,
          borderColor: 'divider'
        }}
      >
        <Stack spacing={2}>
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Typography variant="h5" fontWeight={700}>
              BavaNexus Desktop
            </Typography>
            <Chip label={`v${version}`} size="small" color="primary" variant="outlined" />
          </Stack>

          <Typography variant="body2" color="text.secondary">
            Phase 2.1 Electron + React + TypeScript + MUI scaffold with typed Preload IPC bridge and
            SQLite preferences store.
          </Typography>

          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            <Chip
              size="small"
              label={prefs ? `Theme: ${prefs.theme}` : 'Loading preferences...'}
              variant="outlined"
            />
            <Chip
              size="small"
              label={prefs ? `Locale: ${prefs.locale.toUpperCase()}` : 'Locale: --'}
              variant="outlined"
            />
            {platform && (
              <Chip
                size="small"
                label={`Electron ${platform.electron} (${platform.platform}/${platform.arch})`}
                variant="outlined"
              />
            )}
          </Stack>
        </Stack>
      </Paper>
    </Box>
  );
}
