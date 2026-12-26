import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode
} from 'react';
import { CssBaseline, ThemeProvider } from '@mui/material';
import {
  DEFAULT_PREFERENCES,
  type AppPreferences,
  type LocaleId,
  type PlatformInfo,
  type ThemeId,
  type ViewId
} from '@shared/types';
import { I18nProvider } from '../i18n/I18nProvider';
import { createAppTheme, getNextThemeId } from '../theme/createAppTheme';

export interface AppStateContextValue {
  preferences: AppPreferences;
  version: string;
  platform: PlatformInfo | null;
  ready: boolean;
  updatePreferences: (patch: Partial<AppPreferences>) => void;
  setTheme: (theme: ThemeId) => void;
  cycleTheme: () => void;
  setLocale: (locale: LocaleId) => void;
  setActiveView: (view: ViewId) => void;
  setDrawerOpen: (open: boolean) => void;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }): ReactElement {
  const [preferences, setPreferences] = useState<AppPreferences>(DEFAULT_PREFERENCES);
  const [version, setVersion] = useState<string>('0.1.0');
  const [platform, setPlatform] = useState<PlatformInfo | null>(null);
  const [ready, setReady] = useState<boolean>(false);

  useEffect(() => {
    const api = window.bavaNexus;
    if (!api) {
      setReady(true);
      return;
    }

    let active = true;
    void Promise.all([
      api.preferences.get(),
      api.app.getVersion(),
      api.app.getPlatformInfo()
    ])
      .then(([loadedPrefs, appVersion, platformInfo]) => {
        if (!active) return;
        setPreferences(loadedPrefs);
        setVersion(appVersion);
        setPlatform(platformInfo);
      })
      .finally(() => {
        if (active) setReady(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const updatePreferences = useCallback((patch: Partial<AppPreferences>) => {
    setPreferences((prev) => ({ ...prev, ...patch }));
    const api = window.bavaNexus;
    if (api) {
      void api.preferences.update(patch);
    }
  }, []);

  const setTheme = useCallback(
    (theme: ThemeId) => updatePreferences({ theme }),
    [updatePreferences]
  );

  const cycleTheme = useCallback(() => {
    setPreferences((prev) => {
      const next = getNextThemeId(prev.theme);
      if (window.bavaNexus) {
        void window.bavaNexus.preferences.update({ theme: next });
      }
      return { ...prev, theme: next };
    });
  }, []);

  const setLocale = useCallback(
    (locale: LocaleId) => updatePreferences({ locale }),
    [updatePreferences]
  );

  const setActiveView = useCallback(
    (activeView: ViewId) => updatePreferences({ activeView }),
    [updatePreferences]
  );

  const setDrawerOpen = useCallback(
    (drawerOpen: boolean) => updatePreferences({ drawerOpen }),
    [updatePreferences]
  );

  const muiTheme = useMemo(() => createAppTheme(preferences.theme), [preferences.theme]);

  const contextValue = useMemo<AppStateContextValue>(
    () => ({
      preferences,
      version,
      platform,
      ready,
      updatePreferences,
      setTheme,
      cycleTheme,
      setLocale,
      setActiveView,
      setDrawerOpen
    }),
    [
      preferences,
      version,
      platform,
      ready,
      updatePreferences,
      setTheme,
      cycleTheme,
      setLocale,
      setActiveView,
      setDrawerOpen
    ]
  );

  return (
    <AppStateContext.Provider value={contextValue}>
      <ThemeProvider theme={muiTheme}>
        <CssBaseline />
        <I18nProvider locale={preferences.locale} onChangeLocale={setLocale}>
          {children}
        </I18nProvider>
      </ThemeProvider>
    </AppStateContext.Provider>
  );
}

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error('useAppState must be used within AppStateProvider');
  }
  return ctx;
}
