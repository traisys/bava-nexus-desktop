import type { ReactElement } from 'react';
import FolderOpenOutlinedIcon from '@mui/icons-material/FolderOpenOutlined';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import { Box, ButtonBase, Chip, Stack, Tooltip, Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { useI18n } from '../i18n/I18nProvider';
import { useAppState } from '../state/AppStateProvider';
import { BrandLogo } from './BrandLogo';

function getFolderDisplayName(fullPath: string | undefined): string {
  if (!fullPath) {
    return 'workspace';
  }
  const normalized = fullPath.replace(/\\/g, '/').replace(/\/+$/, '');
  const parts = normalized.split('/');
  return parts[parts.length - 1] || normalized;
}

export function TopBar(): ReactElement {
  const theme = useTheme();
  const { locale, setLocale, t } = useI18n();
  const { agents } = useAppState();
  const primaryAgent = agents.find((a) => a.id === 'coding') ?? agents[0];
  const folderName = getFolderDisplayName(primaryAgent?.workspaceRoot);

  const handlePickWorkspace = async (): Promise<void> => {
    const agentId = primaryAgent?.id ?? 'coding';
    await window.bavaNexus?.agents.selectWorkspace(agentId);
  };

  return (
    <Box
      component="header"
      data-testid="top-bar"
      sx={{
        height: 44,
        pl: 1.5,
        pr: '148px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        bgcolor: 'background.default',
        flexShrink: 0,
        WebkitAppRegion: 'drag',
        userSelect: 'none'
      }}
    >
      <Stack direction="row" spacing={1.5} alignItems="center">
        <Stack direction="row" spacing={1} alignItems="center">
          <BrandLogo size={24} />
          <Typography variant="subtitle1" fontWeight={700} color="text.primary">
            {t('app.name')}
          </Typography>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: { xs: 'none', md: 'inline' } }}
          >
            — {t('app.subtitle')}
          </Typography>
        </Stack>

        <Box
          sx={{
            height: 16,
            width: '1px',
            bgcolor: 'border.subtle',
            display: { xs: 'none', sm: 'block' }
          }}
        />

        <Tooltip title={primaryAgent?.workspaceRoot ?? t('workspace.selectFolder')}>
          <ButtonBase
            data-testid="topbar-workspace-picker"
            onClick={() => void handlePickWorkspace()}
            sx={{
              px: 1.25,
              py: 0.45,
              borderRadius: `${theme.custom.radii.md}px`,
              bgcolor: 'background.paper',
              border: 1,
              borderColor: 'border.subtle',
              display: 'flex',
              alignItems: 'center',
              gap: 0.75,
              WebkitAppRegion: 'no-drag',
              '&:hover': {
                borderColor: 'primary.main'
              }
            }}
          >
            <FolderOpenOutlinedIcon sx={{ fontSize: 15, color: 'primary.main' }} />
            <Typography
              variant="caption"
              sx={{ fontFamily: theme.custom.fontMono, color: 'text.primary' }}
            >
              {folderName}
            </Typography>
            <KeyboardArrowDownIcon sx={{ fontSize: 15, color: 'text.secondary' }} />
          </ButtonBase>
        </Tooltip>
      </Stack>

      <Stack
        direction="row"
        spacing={1.25}
        alignItems="center"
        sx={{ WebkitAppRegion: 'no-drag' }}
      >
        <Chip
          size="small"
          label={t('app.agentsActive')}
          icon={
            <Box
              sx={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                bgcolor: 'status.active',
                ml: 1
              }}
            />
          }
          sx={{
            bgcolor: alpha(theme.palette.primary.main, 0.12),
            color: 'primary.light',
            border: 1,
            borderColor: alpha(theme.palette.primary.main, 0.35),
            '& .MuiChip-label': { fontSize: '0.75rem', fontWeight: 600 }
          }}
        />

        <Box
          role="group"
          aria-label={t('settings.language')}
          data-testid="locale-toggle"
          sx={{
            display: 'flex',
            p: 0.25,
            borderRadius: `${theme.custom.radii.md}px`,
            bgcolor: 'background.paper',
            border: 1,
            borderColor: 'border.subtle'
          }}
        >
          {(['en', 'cs'] as const).map((code) => {
            const active = locale === code;
            return (
              <ButtonBase
                key={code}
                data-testid={`locale-btn-${code}`}
                onClick={() => setLocale(code)}
                sx={{
                  px: 1,
                  py: 0.35,
                  borderRadius: `${theme.custom.radii.sm}px`,
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  letterSpacing: '0.03em',
                  color: active ? 'primary.contrastText' : 'text.secondary',
                  bgcolor: active ? 'primary.main' : 'transparent',
                  transition: 'all 140ms ease'
                }}
              >
                {code.toUpperCase()}
              </ButtonBase>
            );
          })}
        </Box>
      </Stack>
    </Box>
  );
}
