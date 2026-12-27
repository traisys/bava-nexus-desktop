import { useEffect, useState, type ReactElement } from 'react';
import CodeOutlinedIcon from '@mui/icons-material/CodeOutlined';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import FolderOpenOutlinedIcon from '@mui/icons-material/FolderOpenOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import StopCircleOutlinedIcon from '@mui/icons-material/StopCircleOutlined';
import {
  Box,
  Button,
  ButtonBase,
  Chip,
  IconButton,
  InputBase,
  Paper,
  Stack,
  Typography
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import type { AgentStatus, WorkspaceFileEntry } from '@shared/agentTypes';
import { BottomDrawer } from '../components/BottomDrawer';
import { useI18n } from '../i18n/I18nProvider';
import type { TranslationKey } from '../i18n/en';
import { useAppState } from '../state/AppStateProvider';

const SAMPLE_CODE = [
  "import { SandboxGuard, ToolPolicy } from '../tools/shell_exec';",
  "import { VectorMemory, ContextWindow } from './utils';",
  '',
  'export interface AgentTask {',
  '  id: string;',
  '  workspace: string;',
  '  instruction: string;',
  "  toolName: 'read_file' | 'edit_file' | 'run_shell' | 'rag_query';",
  '  args: Record<string, unknown>;',
  '}',
  '',
  'export class BavaAgentCore {',
  '  private readonly policy: ToolPolicy;',
  '  private readonly memory: VectorMemory;',
  '',
  '  async dispatch(task: AgentTask): Promise<string> {',
  '    SandboxGuard.resolveSafePath(task.workspace, ".");',
  '    if (this.policy.requiresApproval(task.toolName)) {',
  "      return 'awaiting_approval';",
  '    }',
  '    return this.memory.recordExecution(task.id);',
  '  }',
  '}'
];

function getAgentIcon(agentId: string): ReactElement {
  switch (agentId) {
    case 'coding':
      return <CodeOutlinedIcon sx={{ fontSize: 16 }} />;
    case 'workspace':
      return <FolderOpenOutlinedIcon sx={{ fontSize: 16 }} />;
    case 'knowledge':
      return <MenuBookOutlinedIcon sx={{ fontSize: 16 }} />;
    default:
      return <SearchOutlinedIcon sx={{ fontSize: 16 }} />;
  }
}

function statusToKey(status: AgentStatus): TranslationKey {
  switch (status) {
    case 'running':
      return 'status.running';
    case 'awaiting_approval':
      return 'status.awaitingApproval';
    case 'completed':
      return 'status.completed';
    case 'stopped':
      return 'status.stopped';
    case 'error':
      return 'status.error';
    default:
      return 'status.idle';
  }
}

export function AgentWorkspaceView(): ReactElement {
  const theme = useTheme();
  const { t } = useI18n();
  const {
    preferences,
    agents,
    setDrawerOpen,
    updatePreferences,
    sendInstruction,
    resolveApproval,
    stopAgent
  } = useAppState();

  const [selectedAgentId, setSelectedAgentId] = useState<string>('coding');
  const [workspaceFiles, setWorkspaceFiles] = useState<WorkspaceFileEntry[]>([]);
  const [selectedFile, setSelectedFile] = useState<string>('src/main/domain/agent-core/agentCore.ts');
  const [draft, setDraft] = useState<string>('');

  const activeAgent = agents.find((a) => a.id === selectedAgentId) ?? agents[0];

  useEffect(() => {
    const api = window.bavaNexus;
    if (!api || !activeAgent) return;
    let mounted = true;
    void api.agents.listFiles(activeAgent.id).then((entries) => {
      if (!mounted) return;
      const filesOnly = entries.filter((e) => e.type === 'file').slice(0, 18);
      setWorkspaceFiles(filesOnly);
      if (filesOnly.length > 0 && !filesOnly.some((f) => f.relativePath === selectedFile)) {
        setSelectedFile(filesOnly[0].relativePath);
      }
    });
    return () => {
      mounted = false;
    };
  }, [activeAgent?.id]);

  const getStatusColor = (status: AgentStatus): string => {
    if (status === 'running' || status === 'completed') return theme.palette.status.active;
    if (status === 'awaiting_approval') return theme.palette.status.warning;
    if (status === 'error' || status === 'stopped') return theme.palette.status.error;
    return theme.palette.status.idle;
  };

  const handleSend = (): void => {
    const trimmed = draft.trim();
    if (!trimmed || !activeAgent) return;
    setDraft('');
    void sendInstruction(activeAgent.id, trimmed);
  };

  const handleQuickAudit = (): void => {
    if (!activeAgent) return;
    void sendInstruction(activeAgent.id, 'Run Sandbox security audit and Playwright verification');
  };

  const isBusy =
    activeAgent?.status === 'running' || activeAgent?.status === 'awaiting_approval';

  const renderCanvasBody = (): ReactElement => {
    if (!activeAgent || activeAgent.id === 'coding') {
      return (
        <Box
          sx={{
            flex: 1,
            overflow: 'auto',
            p: 1.75,
            fontFamily: theme.custom.fontMono,
            fontSize: '0.79rem',
            lineHeight: 1.7,
            bgcolor: 'background.default'
          }}
        >
          {SAMPLE_CODE.map((line, idx) => (
            <Box key={idx} sx={{ display: 'flex', gap: 2 }}>
              <Box
                sx={{
                  width: 24,
                  textAlign: 'right',
                  color: 'text.disabled',
                  userSelect: 'none',
                  flexShrink: 0
                }}
              >
                {idx + 1}
              </Box>
              <Box
                sx={{
                  color: line.trim().startsWith('import')
                    ? 'primary.light'
                    : line.includes('export')
                      ? 'secondary.main'
                      : 'text.primary',
                  whiteSpace: 'pre'
                }}
              >
                {line || ' '}
              </Box>
            </Box>
          ))}
        </Box>
      );
    }

    return (
      <Box sx={{ flex: 1, p: 2.5, overflow: 'auto', bgcolor: 'background.default' }}>
        <Typography variant="subtitle1" sx={{ mb: 0.75 }}>
          {activeAgent.name} — Dynamic Content Canvas
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {activeAgent.role} · {activeAgent.model}
        </Typography>
        <Paper
          sx={{
            p: 2,
            bgcolor: 'surface.elevated',
            border: 1,
            borderColor: 'border.subtle',
            fontFamily: theme.custom.fontMono,
            fontSize: '0.78rem',
            whiteSpace: 'pre-wrap'
          }}
        >
          {`Workspace Root: ${activeAgent.workspaceRoot}\nStatus: ${activeAgent.status}\nSteps Completed: ${activeAgent.stepsCompleted}\nTokens Used: ${activeAgent.tokensUsed.toLocaleString()}`}
        </Paper>
      </Box>
    );
  };

  const mainTopSplit = (
    <Paper
      sx={{
        height: '100%',
        border: 1,
        borderColor: 'border.subtle',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      <PanelGroup direction="horizontal" style={{ height: '100%' }}>
        <Panel defaultSize={60} minSize={38}>
          <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <Box
              sx={{
                px: 1.5,
                py: 0.75,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottom: 1,
                borderColor: 'border.subtle',
                bgcolor: alpha(theme.palette.surface.elevated, 0.55)
              }}
            >
              <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}>
                <Chip
                  size="small"
                  icon={<DescriptionOutlinedIcon sx={{ fontSize: 14 }} />}
                  label={selectedFile.split('/').pop()}
                  sx={{
                    bgcolor: 'surface.elevated',
                    border: 1,
                    borderColor: 'border.strong'
                  }}
                />
                <Typography
                  variant="caption"
                  noWrap
                  sx={{ fontFamily: theme.custom.fontMono, color: 'text.secondary' }}
                >
                  {selectedFile}
                </Typography>
              </Stack>

              <Stack direction="row" spacing={1} alignItems="center" sx={{ flexShrink: 0 }}>
                {activeAgent && (
                  <Chip
                    size="small"
                    data-testid="agent-status-badge"
                    label={`${activeAgent.name} · ${t(statusToKey(activeAgent.status))}`}
                    sx={{
                      bgcolor: alpha(getStatusColor(activeAgent.status), 0.14),
                      color: getStatusColor(activeAgent.status),
                      fontSize: '0.72rem',
                      fontWeight: 600
                    }}
                  />
                )}
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<ContentCopyOutlinedIcon sx={{ fontSize: 14 }} />}
                  onClick={() => void navigator.clipboard?.writeText(SAMPLE_CODE.join('\n'))}
                  sx={{ borderColor: 'border.subtle', color: 'text.secondary', py: 0.25 }}
                >
                  {t('workspace.copy')}
                </Button>
              </Stack>
            </Box>

            {renderCanvasBody()}
          </Box>
        </Panel>

        <PanelResizeHandle
          style={{
            width: 1,
            backgroundColor: theme.palette.border.subtle,
            cursor: 'col-resize'
          }}
        />

        <Panel defaultSize={40} minSize={28}>
          <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <Box
              sx={{
                px: 1.5,
                py: 0.75,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottom: 1,
                borderColor: 'border.subtle',
                bgcolor: alpha(theme.palette.surface.elevated, 0.55)
              }}
            >
              <Typography variant="subtitle2">{t('workspace.dialogueTitle')}</Typography>
              <Stack direction="row" spacing={1} alignItems="center">
                {isBusy && activeAgent && (
                  <Button
                    size="small"
                    variant="outlined"
                    color="error"
                    data-testid="stop-agent-btn"
                    startIcon={<StopCircleOutlinedIcon sx={{ fontSize: 14 }} />}
                    onClick={() => void stopAgent(activeAgent.id)}
                    sx={{ py: 0.2, px: 1, fontSize: '0.72rem' }}
                  >
                    {t('workspace.stopAgent')}
                  </Button>
                )}
                {!isBusy && activeAgent && (
                  <Button
                    size="small"
                    variant="outlined"
                    data-testid="run-sandbox-audit-btn"
                    startIcon={<PlayArrowRoundedIcon sx={{ fontSize: 15 }} />}
                    onClick={handleQuickAudit}
                    sx={{ py: 0.2, px: 1, fontSize: '0.72rem' }}
                  >
                    {t('workspace.runAudit')}
                  </Button>
                )}
              </Stack>
            </Box>

            <Stack spacing={1.25} sx={{ flex: 1, overflow: 'auto', p: 1.5 }}>
              {(!activeAgent || activeAgent.messages.length === 0) && (
                <Box
                  sx={{
                    p: 2,
                    borderRadius: `${theme.custom.radii.md}px`,
                    bgcolor: 'surface.elevated',
                    border: 1,
                    borderColor: 'border.subtle'
                  }}
                >
                  <Typography variant="body2" color="text.secondary">
                    {t('workspace.noMessages')}
                  </Typography>
                </Box>
              )}

              {activeAgent?.messages.map((msg) => (
                <Box
                  key={msg.id}
                  sx={{
                    p: 1.25,
                    borderRadius: `${theme.custom.radii.md}px`,
                    bgcolor: 'surface.elevated',
                    border: 1,
                    borderColor:
                      msg.toolCall?.status === 'denied'
                        ? alpha(theme.palette.status.error, 0.45)
                        : 'border.subtle'
                  }}
                >
                  <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
                    <Typography
                      variant="caption"
                      fontWeight={700}
                      sx={{
                        color: msg.sender === 'operator' ? 'text.secondary' : 'primary.light'
                      }}
                    >
                      {msg.senderName}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{ fontFamily: theme.custom.fontMono, color: 'text.disabled' }}
                    >
                      {msg.timestamp}
                    </Typography>
                  </Stack>

                  {msg.toolCall && (
                    <Chip
                      size="small"
                      label={`${msg.toolCall.toolName} · ${msg.toolCall.riskTier} · ${msg.toolCall.status}`}
                      sx={{
                        mb: 0.75,
                        height: 20,
                        fontFamily: theme.custom.fontMono,
                        fontSize: '0.68rem',
                        bgcolor: 'background.default'
                      }}
                    />
                  )}

                  <Typography
                    variant="body2"
                    color="text.primary"
                    sx={{
                      lineHeight: 1.5,
                      whiteSpace: 'pre-wrap',
                      fontFamily:
                        msg.sender === 'system' ? theme.custom.fontMono : theme.typography.fontFamily,
                      fontSize: msg.sender === 'system' ? '0.75rem' : undefined
                    }}
                  >
                    {msg.text}
                  </Typography>
                </Box>
              ))}

              {activeAgent?.pendingApproval && (
                <Box
                  data-testid="security-approval-card"
                  sx={{
                    p: 1.5,
                    borderRadius: `${theme.custom.radii.md}px`,
                    bgcolor: alpha(theme.palette.status.warning, 0.08),
                    border: 1,
                    borderColor: alpha(theme.palette.status.warning, 0.45)
                  }}
                >
                  <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mb: 0.5 }}>
                    <ShieldOutlinedIcon sx={{ fontSize: 16, color: 'status.warning' }} />
                    <Typography variant="caption" fontWeight={700} sx={{ color: 'status.warning' }}>
                      {t('workspace.approvalTitle')}
                    </Typography>
                  </Stack>
                  <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
                    {t('workspace.approvalDesc')}
                  </Typography>
                  <Box
                    sx={{
                      px: 1,
                      py: 0.75,
                      mb: 1.25,
                      borderRadius: `${theme.custom.radii.sm}px`,
                      bgcolor: 'background.default',
                      fontFamily: theme.custom.fontMono,
                      fontSize: '0.74rem'
                    }}
                  >
                    {activeAgent.pendingApproval.commandPreview}
                  </Box>

                  <Stack direction="row" spacing={1}>
                    <Button
                      size="small"
                      variant="contained"
                      data-testid="approve-btn"
                      onClick={() =>
                        void resolveApproval(
                          activeAgent.id,
                          activeAgent.pendingApproval!.id,
                          'approve'
                        )
                      }
                    >
                      {t('workspace.approve')}
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      color="error"
                      data-testid="deny-btn"
                      onClick={() =>
                        void resolveApproval(
                          activeAgent.id,
                          activeAgent.pendingApproval!.id,
                          'deny'
                        )
                      }
                    >
                      {t('workspace.deny')}
                    </Button>
                  </Stack>
                </Box>
              )}
            </Stack>

            <Box
              sx={{
                p: 1,
                borderTop: 1,
                borderColor: 'border.subtle',
                display: 'flex',
                alignItems: 'center',
                gap: 0.75
              }}
            >
              <InputBase
                fullWidth
                inputProps={{ 'data-testid': 'agent-input' }}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSend();
                }}
                placeholder={t('workspace.inputPlaceholder')}
                sx={{
                  px: 1.25,
                  py: 0.6,
                  borderRadius: `${theme.custom.radii.md}px`,
                  bgcolor: 'surface.elevated',
                  border: 1,
                  borderColor: 'border.subtle',
                  fontSize: '0.82rem'
                }}
              />
              <IconButton
                size="small"
                color="primary"
                data-testid="agent-send-btn"
                onClick={handleSend}
              >
                <SendRoundedIcon fontSize="small" />
              </IconButton>
            </Box>
          </Box>
        </Panel>
      </PanelGroup>
    </Paper>
  );

  return (
    <PanelGroup direction="horizontal" style={{ height: '100%' }}>
      <Panel
        defaultSize={preferences.sidebarSize}
        minSize={16}
        maxSize={35}
        onResize={(size) => updatePreferences({ sidebarSize: size })}
      >
        <Paper
          sx={{
            height: '100%',
            p: 1.5,
            border: 1,
            borderColor: 'border.subtle',
            display: 'flex',
            flexDirection: 'column',
            gap: 1.5,
            overflow: 'hidden'
          }}
        >
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="subtitle2">{t('workspace.sidebarTitle')}</Typography>
            <Typography
              variant="caption"
              sx={{ fontFamily: theme.custom.fontMono, color: 'text.secondary' }}
            >
              {agents.length}/{agents.length}
            </Typography>
          </Stack>

          <Box>
            <Typography
              variant="caption"
              color="text.secondary"
              fontWeight={600}
              sx={{ mb: 0.75, display: 'block' }}
            >
              {t('workspace.activeAgents')}
            </Typography>
            <Stack spacing={0.75}>
              {agents.map((agent) => {
                const selected = activeAgent?.id === agent.id;
                const dotColor = getStatusColor(agent.status);
                return (
                  <ButtonBase
                    key={agent.id}
                    data-testid={`agent-card-${agent.id}`}
                    onClick={() => setSelectedAgentId(agent.id)}
                    sx={{
                      width: '100%',
                      p: 1,
                      textAlign: 'left',
                      borderRadius: `${theme.custom.radii.md}px`,
                      bgcolor: selected
                        ? alpha(theme.palette.primary.main, 0.14)
                        : 'surface.elevated',
                      border: 1,
                      borderColor: selected ? 'primary.main' : 'border.subtle',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1
                    }}
                  >
                    <Box sx={{ color: selected ? 'primary.light' : 'text.secondary', display: 'flex' }}>
                      {getAgentIcon(agent.id)}
                    </Box>
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Typography variant="body2" fontWeight={600} noWrap>
                        {agent.name}
                      </Typography>
                      <Stack direction="row" spacing={0.5} alignItems="center">
                        <Box
                          sx={{
                            width: 6,
                            height: 6,
                            borderRadius: '50%',
                            bgcolor: dotColor,
                            flexShrink: 0
                          }}
                        />
                        <Typography variant="caption" color="text.secondary" noWrap>
                          {t(statusToKey(agent.status))} · {agent.tokensUsed.toLocaleString()} tok
                        </Typography>
                      </Stack>
                    </Box>
                  </ButtonBase>
                );
              })}
            </Stack>
          </Box>

          <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              sx={{ mb: 0.75 }}
            >
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                {t('workspace.projectFiles')}
              </Typography>
              <Button
                size="small"
                variant="text"
                data-testid="workspace-select-folder-btn"
                onClick={() => {
                  if (!activeAgent) return;
                  void window.bavaNexus?.agents.selectWorkspace(activeAgent.id).then((updated) => {
                    if (updated) {
                      void window.bavaNexus?.agents
                        .listFiles(activeAgent.id)
                        .then((files) => setWorkspaceFiles(files));
                    }
                  });
                }}
                sx={{ minWidth: 0, px: 0.75, py: 0.15, fontSize: '0.68rem' }}
              >
                {t('workspace.selectFolder')}
              </Button>
            </Stack>
            <Stack spacing={0.25} sx={{ overflow: 'auto', flex: 1 }}>
              {workspaceFiles.map((file) => {
                const active = selectedFile === file.relativePath;
                return (
                  <ButtonBase
                    key={file.relativePath}
                    onClick={() => setSelectedFile(file.relativePath)}
                    sx={{
                      width: '100%',
                      px: 1,
                      py: 0.6,
                      borderRadius: `${theme.custom.radii.sm}px`,
                      justifyContent: 'flex-start',
                      gap: 0.75,
                      bgcolor: active ? alpha(theme.palette.primary.main, 0.16) : 'transparent',
                      color: active ? 'primary.light' : 'text.secondary',
                      fontFamily: theme.custom.fontMono,
                      fontSize: '0.75rem'
                    }}
                  >
                    <DescriptionOutlinedIcon sx={{ fontSize: 14 }} />
                    <Typography
                      variant="caption"
                      noWrap
                      sx={{ fontFamily: theme.custom.fontMono, color: 'inherit' }}
                    >
                      {file.relativePath}
                    </Typography>
                  </ButtonBase>
                );
              })}
            </Stack>
          </Box>
        </Paper>
      </Panel>

      <PanelResizeHandle
        style={{
          width: theme.custom.layout.panelGap,
          cursor: 'col-resize'
        }}
      />

      <Panel minSize={50}>
        {preferences.drawerOpen ? (
          <PanelGroup direction="vertical" style={{ height: '100%' }}>
            <Panel minSize={35} defaultSize={100 - preferences.drawerSize}>
              {mainTopSplit}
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
              <BottomDrawer
                activeAgentId={activeAgent?.id}
                onCollapse={() => setDrawerOpen(false)}
              />
            </Panel>
          </PanelGroup>
        ) : (
          mainTopSplit
        )}
      </Panel>
    </PanelGroup>
  );
}
