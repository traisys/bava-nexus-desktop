import { useEffect, type ReactElement, type ReactNode } from 'react';
import { Box } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { VIEW_IDS, type ViewId } from '@shared/types';
import { useI18n } from '../i18n/I18nProvider';
import { useAppState } from '../state/AppStateProvider';
import { ActivityBar } from './ActivityBar';
import { StatusBar } from './StatusBar';
import { TopBar } from './TopBar';

interface AppShellProps {
  children: ReactNode;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
}

export function AppShell({ children }: AppShellProps): ReactElement {
  const theme = useTheme();
  const { preferences, version, setActiveView, cycleTheme, setDrawerOpen } = useAppState();
  const { toggleLocale } = useI18n();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (isEditableElement(event.target)) {
        return;
      }

      if (event.altKey && !event.ctrlKey && !event.metaKey) {
        const lower = event.key.toLowerCase();
        if (lower === 't') {
          event.preventDefault();
          cycleTheme();
          return;
        }
        if (lower === 'l') {
          event.preventDefault();
          toggleLocale();
          return;
        }
      }

      if (event.ctrlKey && event.key === '`') {
        event.preventDefault();
        setDrawerOpen(!preferences.drawerOpen);
        return;
      }

      if (!event.altKey && !event.ctrlKey && !event.metaKey) {
        const digit = Number(event.key);
        if (digit >= 1 && digit <= VIEW_IDS.length) {
          const targetView: ViewId = VIEW_IDS[digit - 1];
          setActiveView(targetView);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cycleTheme, preferences.drawerOpen, setActiveView, setDrawerOpen, toggleLocale]);

  const gap = `${theme.custom.layout.panelGap}px`;

  return (
    <Box
      data-testid="app-shell"
      sx={{
        height: '100vh',
        width: '100vw',
        px: gap,
        pb: gap,
        pt: 0,
        display: 'flex',
        flexDirection: 'column',
        gap,
        bgcolor: 'background.default',
        overflow: 'hidden'
      }}
    >
      <TopBar />

      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          gap
        }}
      >
        <ActivityBar activeView={preferences.activeView} onSelectView={setActiveView} />

        <Box
          component="main"
          data-testid={`view-${preferences.activeView}`}
          sx={{
            flex: 1,
            minWidth: 0,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          {children}
        </Box>
      </Box>

      <StatusBar
        version={version}
        drawerOpen={preferences.drawerOpen}
        onToggleDrawer={() => setDrawerOpen(!preferences.drawerOpen)}
      />
    </Box>
  );
}
