import type { ReactElement } from 'react';
import { AppShell } from './components/AppShell';
import { useAppState } from './state/AppStateProvider';
import { AgentWorkspaceView } from './views/AgentWorkspaceView';
import { DashboardView } from './views/DashboardView';
import { GeneralChatView } from './views/GeneralChatView';
import { HelpDocsView } from './views/HelpDocsView';
import { KnowledgeRagView } from './views/KnowledgeRagView';
import { ModelsProvidersView } from './views/ModelsProvidersView';
import { OrchestratorView } from './views/OrchestratorView';
import { SettingsView } from './views/SettingsView';

export function App(): ReactElement {
  const { preferences } = useAppState();

  const renderActiveView = (): ReactElement => {
    switch (preferences.activeView) {
      case 'dashboard':
        return <DashboardView />;
      case 'workspace':
        return <AgentWorkspaceView />;
      case 'orchestrator':
        return <OrchestratorView />;
      case 'knowledge':
        return <KnowledgeRagView />;
      case 'providers':
        return <ModelsProvidersView />;
      case 'settings':
        return <SettingsView />;
      case 'help':
        return <HelpDocsView />;
      case 'chat':
        return <GeneralChatView />;
    }
  };

  return <AppShell>{renderActiveView()}</AppShell>;
}
