import type { ReactElement } from 'react';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import ForumOutlinedIcon from '@mui/icons-material/ForumOutlined';
import HelpOutlineOutlinedIcon from '@mui/icons-material/HelpOutlineOutlined';
import HubOutlinedIcon from '@mui/icons-material/HubOutlined';
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import MemoryOutlinedIcon from '@mui/icons-material/MemoryOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import { Box, IconButton, Stack, Tooltip } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import type { ViewId } from '@shared/types';
import { useI18n } from '../i18n/I18nProvider';
import type { TranslationKey } from '../i18n/en';

interface NavItem {
  id: ViewId;
  labelKey: TranslationKey;
  shortcut: string;
  icon: ReactElement;
}

const PRIMARY_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    labelKey: 'nav.dashboard',
    shortcut: '1',
    icon: <DashboardOutlinedIcon fontSize="small" />
  },
  {
    id: 'workspace',
    labelKey: 'nav.workspace',
    shortcut: '2',
    icon: <MemoryOutlinedIcon fontSize="small" />
  },
  {
    id: 'orchestrator',
    labelKey: 'nav.orchestrator',
    shortcut: '3',
    icon: <AccountTreeOutlinedIcon fontSize="small" />
  },
  {
    id: 'knowledge',
    labelKey: 'nav.knowledge',
    shortcut: '4',
    icon: <LayersOutlinedIcon fontSize="small" />
  },
  {
    id: 'providers',
    labelKey: 'nav.providers',
    shortcut: '5',
    icon: <HubOutlinedIcon fontSize="small" />
  },
  {
    id: 'chat',
    labelKey: 'nav.chat',
    shortcut: '8',
    icon: <ForumOutlinedIcon fontSize="small" />
  }
];

const UTILITY_ITEMS: NavItem[] = [
  {
    id: 'help',
    labelKey: 'nav.help',
    shortcut: '7',
    icon: <HelpOutlineOutlinedIcon fontSize="small" />
  },
  {
    id: 'settings',
    labelKey: 'nav.settings',
    shortcut: '6',
    icon: <SettingsOutlinedIcon fontSize="small" />
  }
];

interface ActivityBarProps {
  activeView: ViewId;
  onSelectView: (view: ViewId) => void;
}

export function ActivityBar({ activeView, onSelectView }: ActivityBarProps): ReactElement {
  const theme = useTheme();
  const { t } = useI18n();

  const renderItem = (item: NavItem): ReactElement => {
    const selected = activeView === item.id;
    return (
      <Tooltip
        key={item.id}
        title={`${t(item.labelKey)} (${item.shortcut})`}
        placement="right"
        arrow
      >
        <IconButton
          data-testid={`nav-${item.id}`}
          aria-label={t(item.labelKey)}
          aria-pressed={selected}
          onClick={() => onSelectView(item.id)}
          sx={{
            width: 38,
            height: 38,
            borderRadius: `${theme.custom.radii.md}px`,
            color: selected ? 'primary.light' : 'text.secondary',
            bgcolor: selected ? alpha(theme.palette.primary.main, 0.16) : 'transparent',
            border: 1,
            borderColor: selected ? alpha(theme.palette.primary.main, 0.45) : 'transparent',
            '&:hover': {
              bgcolor: selected
                ? alpha(theme.palette.primary.main, 0.22)
                : alpha(theme.palette.text.primary, 0.06),
              color: selected ? 'primary.light' : 'text.primary'
            }
          }}
        >
          {item.icon}
        </IconButton>
      </Tooltip>
    );
  };

  return (
    <Box
      component="nav"
      data-testid="activity-bar"
      sx={{
        width: 44,
        py: 0.5,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        bgcolor: 'background.default',
        flexShrink: 0
      }}
    >
      <Stack spacing={0.75} alignItems="center">
        {PRIMARY_ITEMS.map(renderItem)}
      </Stack>

      <Stack spacing={0.75} alignItems="center">
        {UTILITY_ITEMS.map(renderItem)}
      </Stack>
    </Box>
  );
}
