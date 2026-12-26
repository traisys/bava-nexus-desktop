import type { ReactElement } from 'react';
import { Box, Paper, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import type { ViewId } from '@shared/types';
import { AppShell } from './components/AppShell';
import { BottomDrawer } from './components/BottomDrawer';
import { useI18n } from './i18n/I18nProvider';
import type { TranslationKey } from './i18n/en';
import { useAppState } from './state/AppStateProvider';

const VIEW_TITLE_KEYS: Record<ViewId, TranslationKey> = {
  dashboard: 'nav.dashboard',
  workspace: 'nav.workspace',
  orchestrator: 'nav.orchestrator',
  knowledge: 'nav.knowledge',
  providers: 'nav.providers',
  settings: 'nav.settings'
};

export function App(): ReactElement {
  const theme = useTheme();
  const { preferences, setDrawerOpen, updatePreferences } = useAppState();
  const { t } = useI18n();

  const renderPlaceholderView = (): ReactElement => (
    <Paper
      sx={{
        flex: 1,
        p: 3,
        bgcolor: 'background.paper',
        border: 1,
        borderColor: 'border.subtle',
        display: 'flex',
        flexDirection: 'column',
        gap: 1
      }}
    >
      <Typography variant="h5">{t(VIEW_TITLE_KEYS[preferences.activeView])}</Typography>
      <Typography variant="body2" color="text.secondary">
        {t('app.subtitle')}
      </Typography>
    </Paper>
  );

  return (
    <AppShell>
      {preferences.drawerOpen ? (
        <PanelGroup direction="vertical" style={{ height: '100%' }}>
          <Panel minSize={35} defaultSize={100 - preferences.drawerSize}>
            <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
              {renderPlaceholderView()}
            </Box>
          </Panel>

          <PanelResizeHandle
            style={{
              height: theme.custom.layout.panelGap,
              cursor: 'row-resize',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Box
              sx={{
                width: 44,
                height: 3,
                borderRadius: 9999,
                bgcolor: 'border.strong',
                opacity: 0.65
              }}
            />
          </PanelResizeHandle>

          <Panel
            minSize={18}
            maxSize={55}
            defaultSize={preferences.drawerSize}
            onResize={(size) => updatePreferences({ drawerSize: size })}
          >
            <BottomDrawer onCollapse={() => setDrawerOpen(false)} />
          </Panel>
        </PanelGroup>
      ) : (
        renderPlaceholderView()
      )}
    </AppShell>
  );
}
