import { useEffect, useRef, useState, type ReactElement } from 'react';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import CodeOutlinedIcon from '@mui/icons-material/CodeOutlined';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import FolderOpenOutlinedIcon from '@mui/icons-material/FolderOpenOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import StopCircleOutlinedIcon from '@mui/icons-material/StopCircleOutlined';
import {
  Box,
  Button,
  ButtonBase,
  Chip,
  CircularProgress,
  IconButton,
  InputBase,
  MenuItem,
  Paper,
  Select,
  Stack,
  Tooltip,
  Typography
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import type { AgentStatus, WorkspaceFileEntry } from '@shared/agentTypes';
import {
  PROVIDER_CATALOG,
  type AgentModelAssignment,
  type ProviderConfigView,
  type ProviderId
} from '@shared/providerTypes';
import type { PermissionMode } from '@shared/types';
import { BottomDrawer } from '../components/BottomDrawer';
import { useI18n } from '../i18n/I18nProvider';
import type { TranslationKey } from '../i18n/en';
import { useAppState } from '../state/AppStateProvider';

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

function buildFallbackConfigs(): ProviderConfigView[] {
  return PROVIDER_CATALOG.map((cat) => ({
    id: cat.id,
    name: cat.name,
    pricingTier: cat.pricingTier,
    requiresApiKey: cat.requiresApiKey,
    editableBaseUrl: cat.editableBaseUrl,
    enabled: cat.id === 'sandbox',
    model: cat.defaultModel,
    availableModels: cat.availableModels,
    baseUrl: cat.defaultBaseUrl,
    hasApiKey: false,
    maskedKey: null,
    updatedAt: null
  }));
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
  const [selectedFile, setSelectedFile] = useState<string>('');
  const [fileContent, setFileContent] = useState<string>('');
  const [savedContent, setSavedContent] = useState<string>('');
  const [fileReadOnly, setFileReadOnly] = useState<boolean>(false);
  const [fileEncoding, setFileEncoding] = useState<string>('utf-8');
  const [fileNotice, setFileNotice] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [copiedFile, setCopiedFile] = useState<boolean>(false);
  const [savingFile, setSavingFile] = useState<boolean>(false);
  const [draft, setDraft] = useState<string>('');
  const [providers, setProviders] = useState<ProviderConfigView[]>(() => buildFallbackConfigs());
  const [assignments, setAssignments] = useState<AgentModelAssignment[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const dialogueScrollRef = useRef<HTMLDivElement | null>(null);

  const activeAgent = agents.find((a) => a.id === selectedAgentId) ?? agents[0];
  const isDirty = !fileReadOnly && selectedFile.length > 0 && fileContent !== savedContent;

  // Auto-scroll agent dialogue to latest message / approval card / running indicator
  useEffect(() => {
    if (dialogueScrollRef.current) {
      dialogueScrollRef.current.scrollTop = dialogueScrollRef.current.scrollHeight;
    }
  }, [
    activeAgent?.id,
    activeAgent?.messages.length,
    activeAgent?.pendingApproval?.id,
    activeAgent?.status
  ]);

  const copyDialogueText = async (key: string, text: string): Promise<void> => {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
  };

  const handleCopyFullDialogue = async (): Promise<void> => {
    if (!activeAgent || activeAgent.messages.length === 0) return;
    const transcript = activeAgent.messages
      .map((m) => `### ${m.senderName} (${m.timestamp})\n\n${m.text}`)
      .join('\n\n---\n\n');
    await copyDialogueText('dialogue-all', transcript);
  };

  const handleClearDialogue = async (): Promise<void> => {
    if (!activeAgent) return;
    await window.bavaNexus?.agents.clearMessages(activeAgent.id);
  };

  // Load provider configs & assignments for inline model switcher
  useEffect(() => {
    const api = window.bavaNexus?.providers;
    if (!api) return;
    let mounted = true;
    void Promise.all([api.list(), api.getAssignments()]).then(([loadedProvs, loadedAssigns]) => {
      if (!mounted) return;
      setProviders(loadedProvs);
      setAssignments(loadedAssigns);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Load real workspace files whenever agent, mounted folder, or agent step count changes
  useEffect(() => {
    const api = window.bavaNexus;
    if (!api || !activeAgent) return;
    let mounted = true;
    void api.agents.listFiles(activeAgent.id).then((entries) => {
      if (!mounted) return;
      const filesOnly = entries.filter((e) => e.type === 'file').slice(0, 60);
      setWorkspaceFiles(filesOnly);
      if (filesOnly.length === 0) {
        setSelectedFile('');
        setFileContent('');
        setSavedContent('');
        setFileError(null);
      } else if (!filesOnly.some((f) => f.relativePath === selectedFile)) {
        setSelectedFile(filesOnly[0].relativePath);
      }
    });
    return () => {
      mounted = false;
    };
  }, [activeAgent?.id, activeAgent?.workspaceRoot, activeAgent?.stepsCompleted]);

  // Read selected file content from disk
  useEffect(() => {
    const api = window.bavaNexus?.agents;
    if (!api || !activeAgent || !selectedFile) {
      return;
    }
    let mounted = true;
    setFileError(null);
    void api
      .readFile(activeAgent.id, selectedFile)
      .then((res) => {
        if (!mounted) return;
        setFileContent(res.content);
        setSavedContent(res.content);
        setFileReadOnly(Boolean(res.readOnly));
        setFileEncoding(res.encoding || 'utf-8');
        setFileNotice(res.notice ?? null);
      })
      .catch((err) => {
        if (!mounted) return;
        setFileError(err instanceof Error ? err.message : String(err));
        setFileContent('');
        setSavedContent('');
        setFileReadOnly(false);
        setFileEncoding('utf-8');
        setFileNotice(null);
      });
    return () => {
      mounted = false;
    };
  }, [activeAgent?.id, activeAgent?.workspaceRoot, activeAgent?.stepsCompleted, selectedFile]);

  const getStatusColor = (status: AgentStatus): string => {
    if (status === 'running' || status === 'completed') return theme.palette.status.active;
    if (status === 'awaiting_approval') return theme.palette.status.warning;
    if (status === 'error' || status === 'stopped') return theme.palette.status.error;
    return theme.palette.status.idle;
  };

  const handleSaveFile = async (): Promise<void> => {
    const api = window.bavaNexus?.agents;
    if (!api || !activeAgent || !selectedFile || !isDirty) return;
    setSavingFile(true);
    try {
      await api.writeFile(activeAgent.id, selectedFile, fileContent);
      setSavedContent(fileContent);
    } catch (err) {
      setFileError(err instanceof Error ? err.message : String(err));
    } finally {
      setSavingFile(false);
    }
  };

  const handleCopyFile = async (): Promise<void> => {
    if (!fileContent) return;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(fileContent);
    }
    setCopiedFile(true);
    setTimeout(() => setCopiedFile(false), 1500);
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

  const activeAssignment = assignments.find((a) => a.agentId === activeAgent?.id);
  const currentProviderId: ProviderId = activeAssignment?.providerId ?? 'sandbox';

  const handleInlineProviderChange = async (nextProviderId: ProviderId): Promise<void> => {
    if (!activeAgent) return;
    const cfg = providers.find((p) => p.id === nextProviderId);
    const nextModel = cfg?.model ?? 'bavanexus-sandbox-v1';
    const nextAssignment: AgentModelAssignment = {
      agentId: activeAgent.id,
      providerId: nextProviderId,
      model: nextModel
    };
    setAssignments((prev) => {
      const rest = prev.filter((a) => a.agentId !== activeAgent.id);
      return [...rest, nextAssignment];
    });
    const api = window.bavaNexus?.providers;
    if (api) {
      await api.setAssignment(nextAssignment);
    }
  };

  const isBusy =
    activeAgent?.status === 'running' || activeAgent?.status === 'awaiting_approval';

  const renderCanvasBody = (): ReactElement => {
    if (!selectedFile) {
      return (
        <Box
          data-testid="workspace-empty-canvas"
          sx={{
            flex: 1,
            p: 3,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            gap: 1.25,
            bgcolor: 'background.default'
          }}
        >
          <FolderOpenOutlinedIcon sx={{ fontSize: 36, color: 'primary.main', opacity: 0.8 }} />
          <Typography variant="subtitle1">{t('workspace.emptyFolderTitle')}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 420 }}>
            {t('workspace.emptyFolderDesc')}
          </Typography>
          {activeAgent && (
            <Chip
              size="small"
              label={activeAgent.workspaceRoot}
              sx={{
                fontFamily: theme.custom.fontMono,
                fontSize: '0.72rem',
                bgcolor: 'surface.elevated',
                border: 1,
                borderColor: 'border.subtle',
                maxWidth: '90%'
              }}
            />
          )}
        </Box>
      );
    }

    if (fileError) {
      return (
        <Box sx={{ flex: 1, p: 2.5, bgcolor: 'background.default' }}>
          <Typography variant="body2" color="error.main">
            {fileError}
          </Typography>
        </Box>
      );
    }

    return (
      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          bgcolor: 'background.default'
        }}
      >
        {(fileReadOnly || fileNotice) && (
          <Box
            data-testid="workspace-readonly-banner"
            sx={{
              px: 2,
              py: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1,
              borderBottom: 1,
              borderColor: 'border.subtle',
              bgcolor: alpha(theme.palette.warning.main, 0.1)
            }}
          >
            <Typography variant="caption" color="warning.main" sx={{ fontWeight: 500 }}>
              {fileNotice ?? t('workspace.binaryNoPreview')}
            </Typography>
            <Chip
              size="small"
              color="warning"
              variant="outlined"
              label={`${t('workspace.readOnlyBadge')} · ${fileEncoding}`}
              sx={{ height: 20, fontSize: '0.68rem', fontFamily: theme.custom.fontMono }}
            />
          </Box>
        )}
        {fileReadOnly && !fileContent ? (
          <Box
            sx={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              p: 3,
              textAlign: 'center'
            }}
          >
            <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 440 }}>
              {t('workspace.binaryNoPreview')}
            </Typography>
          </Box>
        ) : (
          <Box
            component="textarea"
            data-testid="workspace-code-editor"
            value={fileContent}
            readOnly={fileReadOnly}
            onChange={(e) => {
              if (!fileReadOnly) {
                setFileContent(e.target.value);
              }
            }}
            spellCheck={false}
            sx={{
              flex: 1,
              width: '100%',
              resize: 'none',
              border: 0,
              outline: 'none',
              p: 2,
              bgcolor: 'background.default',
              color: 'text.primary',
              fontFamily: theme.custom.fontMono,
              fontSize: '0.8rem',
              lineHeight: 1.65,
              tabSize: 2
            }}
          />
        )}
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
        <Panel defaultSize={58} minSize={36}>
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
                {selectedFile ? (
                  <>
                    <Chip
                      size="small"
                      icon={<DescriptionOutlinedIcon sx={{ fontSize: 14 }} />}
                      label={`${selectedFile.split('/').pop()}${isDirty ? ' *' : ''}`}
                      sx={{
                        bgcolor: 'surface.elevated',
                        border: 1,
                        borderColor: isDirty ? 'primary.main' : 'border.strong',
                        fontFamily: theme.custom.fontMono,
                        fontSize: '0.74rem'
                      }}
                    />
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      noWrap
                      sx={{ fontFamily: theme.custom.fontMono }}
                    >
                      {selectedFile}
                    </Typography>
                  </>
                ) : (
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    noWrap
                    sx={{ fontFamily: theme.custom.fontMono }}
                  >
                    {activeAgent?.workspaceRoot ?? ''}
                  </Typography>
                )}
              </Stack>

              <Stack direction="row" spacing={0.75} alignItems="center" flexShrink={0}>
                {activeAgent && (
                  <Chip
                    size="small"
                    data-testid="agent-status-badge"
                    label={`${activeAgent.name} · ${t(statusToKey(activeAgent.status))}`}
                    sx={{
                      height: 22,
                      fontSize: '0.7rem',
                      bgcolor: alpha(getStatusColor(activeAgent.status), 0.14),
                      color: getStatusColor(activeAgent.status)
                    }}
                  />
                )}
                {selectedFile && isDirty && (
                  <Button
                    size="small"
                    variant="contained"
                    data-testid="workspace-save-file-btn"
                    disabled={savingFile}
                    startIcon={<SaveOutlinedIcon sx={{ fontSize: 14 }} />}
                    onClick={() => void handleSaveFile()}
                    sx={{ py: 0.25, px: 1 }}
                  >
                    {t('workspace.saveFile')}
                  </Button>
                )}
                {selectedFile && (
                  <Button
                    size="small"
                    variant="outlined"
                    color="inherit"
                    startIcon={
                      copiedFile ? (
                        <CheckRoundedIcon sx={{ fontSize: 14 }} />
                      ) : (
                        <ContentCopyOutlinedIcon sx={{ fontSize: 14 }} />
                      )
                    }
                    onClick={() => void handleCopyFile()}
                    sx={{ borderColor: 'border.subtle', color: 'text.secondary', py: 0.25, px: 1 }}
                  >
                    {copiedFile ? t('chat.copied') : t('workspace.copy')}
                  </Button>
                )}
              </Stack>
            </Box>

            {renderCanvasBody()}
          </Box>
        </Panel>

        <PanelResizeHandle className="bava-resize-handle bava-resize-handle-vertical" />

        <Panel defaultSize={42} minSize={30}>
          <Box
            sx={{
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              borderLeft: 1,
              borderColor: 'border.subtle'
            }}
          >
            <Box
              sx={{
                px: 1.5,
                py: 0.75,
                borderBottom: 1,
                borderColor: 'border.subtle',
                bgcolor: alpha(theme.palette.surface.elevated, 0.55),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 1
              }}
            >
              <Typography variant="subtitle2" noWrap>
                {t('workspace.dialogueTitle')}
              </Typography>

              <Stack direction="row" spacing={0.5} alignItems="center">
                <Tooltip title={copiedKey === 'dialogue-all' ? t('chat.copied') : t('chat.copyAll')}>
                  <span>
                    <IconButton
                      size="small"
                      disabled={!activeAgent || activeAgent.messages.length === 0}
                      onClick={() => void handleCopyFullDialogue()}
                      sx={{ color: copiedKey === 'dialogue-all' ? 'primary.light' : 'text.secondary' }}
                    >
                      {copiedKey === 'dialogue-all' ? (
                        <CheckRoundedIcon sx={{ fontSize: 15 }} />
                      ) : (
                        <ContentCopyOutlinedIcon sx={{ fontSize: 15 }} />
                      )}
                    </IconButton>
                  </span>
                </Tooltip>
                <Tooltip title={t('chat.clear')}>
                  <span>
                    <IconButton
                      size="small"
                      disabled={!activeAgent || activeAgent.messages.length === 0}
                      onClick={() => void handleClearDialogue()}
                      sx={{ color: 'text.secondary' }}
                    >
                      <RestartAltRoundedIcon sx={{ fontSize: 16 }} />
                    </IconButton>
                  </span>
                </Tooltip>
                {isBusy ? (
                  <Button
                    size="small"
                    variant="outlined"
                    color="error"
                    data-testid="stop-agent-btn"
                    startIcon={<StopCircleOutlinedIcon sx={{ fontSize: 15 }} />}
                    onClick={() => activeAgent && void stopAgent(activeAgent.id)}
                    sx={{ py: 0.2, px: 1, fontSize: '0.72rem' }}
                  >
                    {t('workspace.stopAgent')}
                  </Button>
                ) : (
                  <Button
                    size="small"
                    variant="outlined"
                    color="primary"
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

            <Stack
              ref={dialogueScrollRef}
              spacing={1.25}
              sx={{
                flex: 1,
                overflow: 'auto',
                p: 1.5
              }}
            >
              {(!activeAgent || activeAgent.messages.length === 0) && (
                <Box
                  sx={{
                    p: 1.5,
                    borderRadius: `${theme.custom.radii.md}px`,
                    bgcolor: 'surface.elevated',
                    border: 1,
                    borderColor: 'border.subtle'
                  }}
                >
                  <Typography variant="caption" color="text.secondary">
                    {t('workspace.noMessages')}
                  </Typography>
                </Box>
              )}

              {activeAgent?.messages.map((msg) => {
                const isOperator = msg.sender === 'operator';
                return (
                  <Box
                    key={msg.id}
                    sx={{
                      p: 1.25,
                      borderRadius: `${theme.custom.radii.md}px`,
                      bgcolor: isOperator
                        ? alpha(theme.palette.primary.main, 0.1)
                        : 'surface.elevated',
                      border: 1,
                      borderColor: isOperator
                        ? alpha(theme.palette.primary.main, 0.35)
                        : 'border.subtle'
                    }}
                  >
                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.4 }}>
                      <Typography
                        variant="caption"
                        fontWeight={600}
                        color={isOperator ? 'primary.light' : 'text.primary'}
                      >
                        {msg.senderName}
                      </Typography>
                      <Stack direction="row" spacing={0.5} alignItems="center">
                        <Typography
                          variant="caption"
                          color="text.disabled"
                          sx={{ fontFamily: theme.custom.fontMono, fontSize: '0.68rem' }}
                        >
                          {msg.timestamp}
                        </Typography>
                        <Tooltip title={copiedKey === msg.id ? t('chat.copied') : t('workspace.copy')}>
                          <IconButton
                            size="small"
                            onClick={() => void copyDialogueText(msg.id, msg.text)}
                            sx={{
                              p: 0.25,
                              color: copiedKey === msg.id ? 'primary.light' : 'text.disabled'
                            }}
                          >
                            {copiedKey === msg.id ? (
                              <CheckRoundedIcon sx={{ fontSize: 13 }} />
                            ) : (
                              <ContentCopyOutlinedIcon sx={{ fontSize: 13 }} />
                            )}
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </Stack>

                    {msg.toolCall && (
                      <Chip
                        size="small"
                        label={`${msg.toolCall.toolName} · ${msg.toolCall.status}`}
                        sx={{
                          mb: 0.6,
                          height: 20,
                          fontSize: '0.68rem',
                          fontFamily: theme.custom.fontMono,
                          bgcolor: 'background.default',
                          border: 1,
                          borderColor: 'border.subtle'
                        }}
                      />
                    )}

                    <Typography
                      variant="body2"
                      sx={{
                        fontSize: '0.8rem',
                        whiteSpace: 'pre-wrap',
                        fontFamily: msg.toolCall
                          ? theme.custom.fontMono
                          : theme.typography.fontFamily
                      }}
                    >
                      {msg.text}
                    </Typography>
                  </Box>
                );
              })}

              {activeAgent?.status === 'running' && (
                <Stack
                  data-testid="agent-running-indicator"
                  direction="row"
                  spacing={1}
                  alignItems="center"
                  sx={{
                    px: 1.25,
                    py: 0.9,
                    borderRadius: `${theme.custom.radii.md}px`,
                    bgcolor: alpha(theme.palette.primary.main, 0.08),
                    border: 1,
                    borderColor: alpha(theme.palette.primary.main, 0.3)
                  }}
                >
                  <CircularProgress size={14} />
                  <Typography variant="caption" color="primary.light" fontWeight={600}>
                    {t('chat.thinking')}
                  </Typography>
                </Stack>
              )}

              {activeAgent?.pendingApproval && (
                <Box
                  data-testid="security-approval-card"
                  sx={{
                    p: 1.5,
                    borderRadius: `${theme.custom.radii.md}px`,
                    bgcolor: alpha(theme.palette.status.warning, 0.1),
                    border: 1,
                    borderColor: alpha(theme.palette.status.warning, 0.5)
                  }}
                >
                  <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mb: 0.75 }}>
                    <ShieldOutlinedIcon sx={{ fontSize: 16, color: 'status.warning' }} />
                    <Typography variant="caption" fontWeight={700} color="status.warning">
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
                      border: 1,
                      borderColor: 'border.subtle',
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

            {/* Inline Model & Access Policy Bar + Instruction Input */}
            <Box
              sx={{
                p: 1,
                borderTop: 1,
                borderColor: 'border.subtle',
                display: 'flex',
                flexDirection: 'column',
                gap: 0.75
              }}
            >
              <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
                <Select
                  size="small"
                  value={currentProviderId}
                  inputProps={{ 'data-testid': 'workspace-provider-select' }}
                  onChange={(e) => void handleInlineProviderChange(e.target.value as ProviderId)}
                  sx={{
                    height: 26,
                    fontSize: '0.72rem',
                    fontFamily: theme.custom.fontMono,
                    minWidth: 145
                  }}
                >
                  {providers.map((prov) => (
                    <MenuItem
                      key={prov.id}
                      value={prov.id}
                      sx={{ fontSize: '0.76rem', fontFamily: theme.custom.fontMono }}
                    >
                      {prov.id} / {prov.model}
                    </MenuItem>
                  ))}
                </Select>

                <Select
                  size="small"
                  value={preferences.permissionMode}
                  inputProps={{ 'data-testid': 'workspace-permission-select' }}
                  onChange={(e) =>
                    updatePreferences({ permissionMode: e.target.value as PermissionMode })
                  }
                  sx={{
                    height: 26,
                    fontSize: '0.72rem',
                    minWidth: 135
                  }}
                >
                  <MenuItem value="strict" sx={{ fontSize: '0.76rem' }}>
                    {t('settings.permission.strict')}
                  </MenuItem>
                  <MenuItem value="auto-edit" sx={{ fontSize: '0.76rem' }}>
                    {t('settings.permission.autoEdit')}
                  </MenuItem>
                  <MenuItem value="full-auto" sx={{ fontSize: '0.76rem' }}>
                    {t('settings.permission.fullAuto')}
                  </MenuItem>
                </Select>
              </Stack>

              <Stack direction="row" spacing={0.75} alignItems="flex-end">
                <InputBase
                  fullWidth
                  multiline
                  maxRows={5}
                  inputProps={{ 'data-testid': 'agent-input' }}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder={t('workspace.inputPlaceholder')}
                  sx={{
                    px: 1.25,
                    py: 0.75,
                    borderRadius: `${theme.custom.radii.md}px`,
                    bgcolor: 'surface.elevated',
                    border: 1,
                    borderColor: 'border.subtle',
                    fontSize: '0.82rem',
                    lineHeight: 1.45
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
              </Stack>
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
                        .then((files) => {
                          const filesOnly = files.filter((f) => f.type === 'file').slice(0, 60);
                          setWorkspaceFiles(filesOnly);
                          setSelectedFile(filesOnly[0]?.relativePath ?? '');
                        });
                    }
                  });
                }}
                sx={{ minWidth: 0, px: 0.75, py: 0.15, fontSize: '0.68rem' }}
              >
                {t('workspace.selectFolder')}
              </Button>
            </Stack>

            {workspaceFiles.length === 0 ? (
              <Box
                data-testid="workspace-empty-files"
                sx={{
                  p: 1.25,
                  borderRadius: `${theme.custom.radii.sm}px`,
                  bgcolor: 'surface.elevated',
                  border: 1,
                  borderColor: 'border.subtle'
                }}
              >
                <Typography variant="caption" color="text.secondary">
                  {t('workspace.emptyFolder')}
                </Typography>
              </Box>
            ) : (
              <Stack spacing={0.25} sx={{ overflow: 'auto', flex: 1 }}>
                {workspaceFiles.map((file) => {
                  const active = selectedFile === file.relativePath;
                  return (
                    <ButtonBase
                      key={file.relativePath}
                      data-testid={`workspace-file-${file.relativePath}`}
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
            )}
          </Box>
        </Paper>
      </Panel>

      <PanelResizeHandle className="bava-resize-handle bava-resize-handle-vertical" />

      <Panel defaultSize={100 - preferences.sidebarSize} minSize={55}>
        {preferences.drawerOpen ? (
          <PanelGroup direction="vertical" style={{ height: '100%' }}>
            <Panel defaultSize={100 - preferences.drawerSize} minSize={40}>
              {mainTopSplit}
            </Panel>
            <PanelResizeHandle className="bava-resize-handle bava-resize-handle-horizontal" />
            <Panel
              defaultSize={preferences.drawerSize}
              minSize={18}
              maxSize={55}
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
