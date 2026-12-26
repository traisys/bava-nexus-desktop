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
import type { AgentLogEntry, AgentSnapshot, ApprovalDecision } from '@shared/agentTypes';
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
  agents: AgentSnapshot[];
  agentLogs: AgentLogEntry[];
  updatePreferences: (patch: Partial<AppPreferences>) => void;
  setTheme: (theme: ThemeId) => void;
  cycleTheme: () => void;
  setLocale: (locale: LocaleId) => void;
  setActiveView: (view: ViewId) => void;
  setDrawerOpen: (open: boolean) => void;
  sendInstruction: (agentId: string, instruction: string) => Promise<void>;
  resolveApproval: (
    agentId: string,
    approvalId: string,
    decision: ApprovalDecision
  ) => Promise<void>;
  stopAgent: (agentId: string) => Promise<void>;
  clearAgentLogs: () => Promise<void>;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }): ReactElement {
  const [preferences, setPreferences] = useState<AppPreferences>(DEFAULT_PREFERENCES);
  const [version, setVersion] = useState<string>('0.1.0');
  const [platform, setPlatform] = useState<PlatformInfo | null>(null);
  const [agents, setAgents] = useState<AgentSnapshot[]>([]);
  const [agentLogs, setAgentLogs] = useState<AgentLogEntry[]>([]);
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
      api.app.getPlatformInfo(),
      api.agents.list(),
      api.agents.getLogs()
    ])
      .then(([loadedPrefs, appVersion, platformInfo, loadedAgents, loadedLogs]) => {
        if (!active) return;
        setPreferences(loadedPrefs);
        setVersion(appVersion);
        setPlatform(platformInfo);
        setAgents(loadedAgents);
        setAgentLogs(loadedLogs);
      })
      .finally(() => {
        if (active) setReady(true);
      });

    const unsubState = api.agents.onStateChanged((snapshot) => {
      if (!active) return;
      setAgents((prev) => {
        const idx = prev.findIndex((a) => a.id === snapshot.id);
        if (idx === -1) return [...prev, snapshot];
        const next = [...prev];
        next[idx] = snapshot;
        return next;
      });
    });

    const unsubLog = api.agents.onLog((entry) => {
      if (!active) return;
      setAgentLogs((prev) => [...prev.slice(-299), entry]);
    });

    return () => {
      active = false;
      unsubState();
      unsubLog();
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

  const sendInstruction = useCallback(async (agentId: string, instruction: string) => {
    const api = window.bavaNexus;
    if (!api) return;
    const updated = await api.agents.sendInstruction(agentId, instruction);
    setAgents((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
  }, []);

  const resolveApproval = useCallback(
    async (agentId: string, approvalId: string, decision: ApprovalDecision) => {
      const api = window.bavaNexus;
      if (!api) return;
      const updated = await api.agents.resolveApproval(agentId, approvalId, decision);
      setAgents((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
    },
    []
  );

  const stopAgent = useCallback(async (agentId: string) => {
    const api = window.bavaNexus;
    if (!api) return;
    const updated = await api.agents.stop(agentId);
    setAgents((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
  }, []);

  const clearAgentLogs = useCallback(async () => {
    const api = window.bavaNexus;
    setAgentLogs([]);
    if (api) {
      await api.agents.clearLogs();
    }
  }, []);

  const muiTheme = useMemo(() => createAppTheme(preferences.theme), [preferences.theme]);

  const contextValue = useMemo<AppStateContextValue>(
    () => ({
      preferences,
      version,
      platform,
      ready,
      agents,
      agentLogs,
      updatePreferences,
      setTheme,
      cycleTheme,
      setLocale,
      setActiveView,
      setDrawerOpen,
      sendInstruction,
      resolveApproval,
      stopAgent,
      clearAgentLogs
    }),
    [
      preferences,
      version,
      platform,
      ready,
      agents,
      agentLogs,
      updatePreferences,
      setTheme,
      cycleTheme,
      setLocale,
      setActiveView,
      setDrawerOpen,
      sendInstruction,
      resolveApproval,
      stopAgent,
      clearAgentLogs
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
