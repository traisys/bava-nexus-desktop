import type { ReactElement } from 'react';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import { Box, Button, Chip, Paper, Stack, Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { useI18n } from '../i18n/I18nProvider';

interface ProviderCard {
  id: string;
  name: string;
  models: string;
  enabled: boolean;
  isCustom?: boolean;
}

const PROVIDERS: ProviderCard[] = [
  {
    id: 'sandbox',
    name: 'Demo / Sandbox Provider',
    models: 'bavanexus-sandbox-v1 (offline deterministic simulation)',
    enabled: true
  },
  {
    id: 'openai',
    name: 'OpenAI',
    models: 'gpt-4.1 · gpt-4o · o3-mini',
    enabled: false
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    models: 'gemini-2.5-pro · gemini-2.5-flash',
    enabled: false
  },
  {
    id: 'claude',
    name: 'Anthropic Claude',
    models: 'claude-3.7-sonnet · claude-3.5-haiku',
    enabled: false
  },
  {
    id: 'custom',
    name: 'Custom Provider',
    models: 'Ollama · LM Studio · OpenRouter',
    enabled: false,
    isCustom: true
  }
];

export function ModelsProvidersView(): ReactElement {
  const theme = useTheme();
  const { t } = useI18n();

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
        <Typography variant="h5">{t('providers.title')}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
          {t('providers.subtitle')}
        </Typography>
      </Paper>

      <Paper
        sx={{
          p: 2,
          border: 1,
          borderColor: alpha(theme.palette.primary.main, 0.45),
          bgcolor: alpha(theme.palette.primary.main, 0.08),
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          flexShrink: 0
        }}
      >
        <ShieldOutlinedIcon sx={{ color: 'primary.light', fontSize: 24 }} />
        <Box>
          <Typography variant="subtitle2" sx={{ color: 'primary.light' }}>
            {t('providers.sandboxBannerTitle')}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {t('providers.sandboxBannerDesc')}
          </Typography>
        </Box>
      </Paper>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
          gap: `${theme.custom.layout.panelGap}px`
        }}
      >
        {PROVIDERS.map((provider) => (
          <Paper
            key={provider.id}
            sx={{
              p: 2.25,
              border: 1,
              borderColor: provider.enabled ? 'primary.main' : 'border.subtle',
              display: 'flex',
              flexDirection: 'column',
              gap: 1.25
            }}
          >
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="subtitle1">{provider.name}</Typography>
              <Chip
                size="small"
                label={provider.enabled ? t('providers.enabled') : t('providers.standby')}
                sx={{
                  fontSize: '0.72rem',
                  color: provider.enabled ? 'status.active' : 'text.secondary',
                  bgcolor: provider.enabled
                    ? alpha(theme.palette.status.active, 0.14)
                    : 'surface.elevated'
                }}
              />
            </Stack>

            <Typography
              variant="caption"
              sx={{ fontFamily: theme.custom.fontMono, color: 'text.secondary' }}
            >
              {provider.models}
            </Typography>

            <Stack direction="row" spacing={0.75} alignItems="center">
              <LockOutlinedIcon sx={{ fontSize: 14, color: 'text.secondary' }} />
              <Typography variant="caption" color="text.secondary">
                {provider.isCustom ? t('providers.customEndpoint') : t('providers.apiKeyEncrypted')}
              </Typography>
            </Stack>

            <Stack direction="row" spacing={1} sx={{ mt: 0.5 }}>
              <Button size="small" variant="outlined" sx={{ borderColor: 'border.subtle' }}>
                {t('providers.testConnection')}
              </Button>
              <Button size="small" variant="contained" disabled={provider.id === 'sandbox'}>
                {t('providers.configure')}
              </Button>
            </Stack>
          </Paper>
        ))}
      </Box>
    </Box>
  );
}
