import type { ReactElement } from 'react';
import MemoryOutlinedIcon from '@mui/icons-material/MemoryOutlined';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import TerminalOutlinedIcon from '@mui/icons-material/TerminalOutlined';
import { Box, ButtonBase, Stack, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useI18n } from '../i18n/I18nProvider';

interface StatusBarProps {
  version: string;
  drawerOpen: boolean;
  onToggleDrawer: () => void;
}

export function StatusBar({
  version,
  drawerOpen,
  onToggleDrawer
}: StatusBarProps): ReactElement {
  const theme = useTheme();
  const { t } = useI18n();

  return (
    <Box
      component="footer"
      data-testid="status-bar"
      sx={{
        height: theme.custom.layout.statusBarHeight,
        px: 1.5,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        bgcolor: 'background.paper',
        border: 1,
        borderColor: 'border.subtle',
        borderRadius: `${theme.custom.radii.md}px`,
        flexShrink: 0
      }}
    >
      <Stack direction="row" spacing={1.5} alignItems="center">
        <Typography
          variant="caption"
          sx={{ fontFamily: theme.custom.fontMono, color: 'text.secondary' }}
        >
          v{version}
        </Typography>

        <Stack direction="row" spacing={0.5} alignItems="center">
          <ShieldOutlinedIcon sx={{ fontSize: 13, color: 'status.active' }} />
          <Typography variant="caption" sx={{ color: 'primary.light', fontWeight: 600 }}>
            {t('app.sandboxMode')}
          </Typography>
        </Stack>

        <Typography
          variant="caption"
          sx={{ fontFamily: theme.custom.fontMono, color: 'text.secondary' }}
        >
          {t('app.branch')}
        </Typography>
      </Stack>

      <Stack direction="row" spacing={1.75} alignItems="center">
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ display: { xs: 'none', lg: 'inline' } }}
        >
          {t('app.modelsSummary')}
        </Typography>

        <Stack
          direction="row"
          spacing={0.5}
          alignItems="center"
          sx={{ display: { xs: 'none', md: 'flex' } }}
        >
          <MemoryOutlinedIcon sx={{ fontSize: 13, color: 'text.secondary' }} />
          <Typography
            variant="caption"
            sx={{ fontFamily: theme.custom.fontMono, color: 'text.secondary' }}
          >
            42,840 tok
          </Typography>
        </Stack>

        <ButtonBase
          data-testid="toggle-drawer-btn"
          onClick={onToggleDrawer}
          sx={{
            px: 0.75,
            py: 0.25,
            borderRadius: `${theme.custom.radii.sm}px`,
            display: 'flex',
            alignItems: 'center',
            gap: 0.5,
            color: drawerOpen ? 'primary.light' : 'text.secondary'
          }}
        >
          <TerminalOutlinedIcon sx={{ fontSize: 13 }} />
          <Typography variant="caption" fontWeight={600}>
            {drawerOpen ? t('drawer.powershell') : t('drawer.expand')}
          </Typography>
        </ButtonBase>
      </Stack>
    </Box>
  );
}
