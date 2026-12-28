import { useEffect, useMemo, useState, type ReactElement } from 'react';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CodeOutlinedIcon from '@mui/icons-material/CodeOutlined';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import StopRoundedIcon from '@mui/icons-material/StopRounded';
import {
  Alert,
  Box,
  Button,
  ButtonBase,
  Chip,
  CircularProgress,
  IconButton,
  MenuItem,
  Paper,
  Select,
  Stack,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import type {
  OrchestratorPipelineRun,
  OrchestratorStageRun,
  OrchestratorStageStatus,
  OrchestratorTemplate
} from '@shared/orchestratorTypes';
import { MarkdownViewer } from '../components/MarkdownViewer';
import { useI18n } from '../i18n/I18nProvider';

function getAgentIcon(agentId: OrchestratorStageRun['agentId']): ReactElement {
  switch (agentId) {
    case 'coding':
      return <CodeOutlinedIcon sx={{ fontSize: 18 }} />;
    case 'knowledge':
      return <MenuBookOutlinedIcon sx={{ fontSize: 18 }} />;
    case 'workspace':
      return <FolderOutlinedIcon sx={{ fontSize: 18 }} />;
    case 'research':
    default:
      return <SearchOutlinedIcon sx={{ fontSize: 18 }} />;
  }
}

function getStatusColor(
  status: OrchestratorStageStatus | OrchestratorPipelineRun['status']
): 'success' | 'primary' | 'error' | 'warning' | 'default' {
  switch (status) {
    case 'completed':
      return 'success';
    case 'running':
      return 'primary';
    case 'failed':
      return 'error';
    case 'cancelled':
      return 'warning';
    default:
      return 'default';
  }
}

export function OrchestratorView(): ReactElement {
  const theme = useTheme();
  const { t } = useI18n();

  const [templates, setTemplates] = useState<OrchestratorTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('research_to_code');
  const [goal, setGoal] = useState<string>(
    'Audit security guardrails and synthesize a modular verification plan'
  );
  const [runs, setRuns] = useState<OrchestratorPipelineRun[]>([]);
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [selectedStageId, setSelectedStageId] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<'markdown' | 'json'>('markdown');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    let mounted = true;
    const api = window.bavaNexus?.orchestrator;
    if (!api) return undefined;

    void Promise.all([api.listTemplates(), api.listRuns()])
      .then(([tpls, existingRuns]) => {
        if (!mounted) return;
        setTemplates(tpls);
        if (tpls.length > 0) {
          setSelectedTemplateId((prev) => (tpls.some((x) => x.id === prev) ? prev : tpls[0].id));
        }
        setRuns(existingRuns);
        if (existingRuns.length > 0) {
          setActiveRunId(existingRuns[0].id);
          setSelectedStageId(existingRuns[0].stages[0]?.id ?? null);
        }
      })
      .catch((err) => {
        if (mounted) {
          setErrorMsg(err instanceof Error ? err.message : String(err));
        }
      });

    const unsub = api.onRunUpdated((updatedRun) => {
      if (!mounted) return;
      setRuns((prev) => {
        const exists = prev.some((r) => r.id === updatedRun.id);
        if (exists) {
          return prev.map((r) => (r.id === updatedRun.id ? updatedRun : r));
        }
        return [updatedRun, ...prev];
      });
    });

    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  const activeRun = useMemo(
    () => runs.find((r) => r.id === activeRunId) ?? runs[0] ?? null,
    [runs, activeRunId]
  );

  const selectedTemplate = useMemo(
    () => templates.find((tpl) => tpl.id === selectedTemplateId) ?? templates[0] ?? null,
    [templates, selectedTemplateId]
  );

  const selectedStage = useMemo(() => {
    if (!activeRun) return null;
    return activeRun.stages.find((s) => s.id === selectedStageId) ?? activeRun.stages[0] ?? null;
  }, [activeRun, selectedStageId]);

  const handleStartPipeline = async (): Promise<void> => {
    const api = window.bavaNexus?.orchestrator;
    if (!api || !selectedTemplateId || !goal.trim()) return;
    setErrorMsg(null);
    try {
      const started = await api.startRun({
        templateId: selectedTemplateId,
        goal: goal.trim()
      });
      setRuns((prev) => [started, ...prev.filter((r) => r.id !== started.id)]);
      setActiveRunId(started.id);
      setSelectedStageId(started.stages[0]?.id ?? null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    }
  };

  const handleCancelPipeline = async (): Promise<void> => {
    const api = window.bavaNexus?.orchestrator;
    if (!api || !activeRun) return;
    try {
      const cancelled = await api.cancelRun(activeRun.id);
      if (cancelled) {
        setRuns((prev) => prev.map((r) => (r.id === cancelled.id ? cancelled : r)));
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    }
  };

  const handleDeleteRun = async (runId: string): Promise<void> => {
    const api = window.bavaNexus?.orchestrator;
    if (!api) return;
    try {
      await api.deleteRun(runId);
      setRuns((prev) => {
        const next = prev.filter((r) => r.id !== runId);
        if (activeRunId === runId) {
          setActiveRunId(next[0]?.id ?? null);
          setSelectedStageId(next[0]?.stages[0]?.id ?? null);
        }
        return next;
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    }
  };

  const handleCopyArtifact = async (): Promise<void> => {
    if (!selectedStage?.outputContent) return;
    try {
      await navigator.clipboard.writeText(selectedStage.outputContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard may be unavailable in headless mode
    }
  };

  const statusLabel = (status: OrchestratorStageStatus | OrchestratorPipelineRun['status']): string => {
    switch (status) {
      case 'completed':
        return t('orchestrator.status.completed');
      case 'running':
        return t('orchestrator.status.running');
      case 'failed':
        return t('orchestrator.status.failed');
      case 'cancelled':
        return t('orchestrator.status.cancelled');
      case 'idle':
        return t('orchestrator.status.idle');
      case 'queued':
      default:
        return t('orchestrator.status.queued');
    }
  };

  const isRunning = activeRun?.status === 'running';
  const completedStages = activeRun
    ? activeRun.stages.filter((s) => s.status === 'completed').length
    : 0;

  return (
    <Box
      sx={{
        flex: 1,
        minHeight: 0,
        overflow: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: `${theme.custom.layout.panelGap}px`
      }}
    >
      {/* Header & Launch Controls */}
      <Paper
        sx={{
          px: 2.5,
          py: 2,
          border: 1,
          borderColor: 'border.subtle',
          display: 'flex',
          flexDirection: 'column',
          gap: 1.75,
          flexShrink: 0
        }}
      >
        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2}>
          <Box>
            <Typography variant="h5">{t('orchestrator.title')}</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
              {t('orchestrator.subtitle')}
            </Typography>
          </Box>
          <Stack direction="row" spacing={1}>
            <Button
              variant="contained"
              startIcon={<PlayArrowRoundedIcon />}
              disabled={!goal.trim() || isRunning}
              onClick={() => void handleStartPipeline()}
              data-testid="orchestrator-run-btn"
            >
              {t('orchestrator.runPipeline')}
            </Button>
            {isRunning && (
              <Button
                variant="outlined"
                color="error"
                startIcon={<StopRoundedIcon />}
                onClick={() => void handleCancelPipeline()}
                data-testid="orchestrator-stop-btn"
              >
                {t('orchestrator.stopPipeline')}
              </Button>
            )}
          </Stack>
        </Stack>

        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ md: 'center' }}>
          <Box sx={{ minWidth: 280 }}>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
              {t('orchestrator.templateLabel')}
            </Typography>
            <Select
              size="small"
              fullWidth
              value={selectedTemplateId}
              onChange={(e) => setSelectedTemplateId(e.target.value)}
              data-testid="orchestrator-template-select"
            >
              {templates.map((tpl) => (
                <MenuItem key={tpl.id} value={tpl.id}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography variant="body2">{tpl.name}</Typography>
                    <Chip
                      size="small"
                      label={
                        tpl.mode === 'parallel'
                          ? t('orchestrator.mode.parallel')
                          : t('orchestrator.mode.sequential')
                      }
                      variant="outlined"
                      sx={{ height: 20, fontSize: '0.68rem' }}
                    />
                  </Stack>
                </MenuItem>
              ))}
            </Select>
          </Box>

          <Box sx={{ flex: 1 }}>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
              {t('orchestrator.goalLabel')}
            </Typography>
            <TextField
              size="small"
              fullWidth
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder={t('orchestrator.goalPlaceholder')}
              inputProps={{ 'data-testid': 'orchestrator-goal-input' }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !isRunning && goal.trim()) {
                  void handleStartPipeline();
                }
              }}
            />
          </Box>
        </Stack>

        {selectedTemplate && (
          <Typography variant="caption" color="text.secondary">
            {selectedTemplate.description}
          </Typography>
        )}

        {errorMsg && (
          <Alert severity="error" onClose={() => setErrorMsg(null)}>
            {errorMsg}
          </Alert>
        )}
      </Paper>

      {/* Live Pipeline Stage Graph */}
      <Paper sx={{ p: 2.5, border: 1, borderColor: 'border.subtle', flexShrink: 0 }}>
        {activeRun ? (
          <>
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              sx={{ mb: 2 }}
              flexWrap="wrap"
              gap={1}
            >
              <Stack direction="row" spacing={1} alignItems="center">
                <Typography
                  variant="caption"
                  sx={{ fontFamily: theme.custom.fontMono, color: 'text.secondary' }}
                >
                  {activeRun.templateName} · {activeRun.id}
                </Typography>
                <Chip
                  size="small"
                  label={statusLabel(activeRun.status)}
                  color={getStatusColor(activeRun.status)}
                  variant={activeRun.status === 'running' ? 'filled' : 'outlined'}
                  sx={{ height: 22 }}
                />
              </Stack>
              <Typography
                variant="caption"
                sx={{ fontFamily: theme.custom.fontMono, color: 'text.secondary' }}
              >
                {completedStages}/{activeRun.stages.length} · {activeRun.totalTokens.toLocaleString()} tok
              </Typography>
            </Stack>

            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={1.5}
              alignItems="stretch"
              sx={{ overflowX: 'auto', pb: 0.5 }}
            >
              {activeRun.stages.map((stage, idx) => {
                const isSelected = selectedStage?.id === stage.id;
                const accentColor =
                  stage.status === 'completed'
                    ? theme.palette.success.main
                    : stage.status === 'running'
                      ? theme.palette.primary.main
                      : stage.status === 'failed'
                        ? theme.palette.error.main
                        : stage.status === 'cancelled'
                          ? theme.palette.warning.main
                          : theme.palette.border.subtle;

                return (
                  <Stack
                    key={stage.id}
                    direction={{ xs: 'column', md: 'row' }}
                    alignItems="center"
                    spacing={1.25}
                    sx={{ flex: 1, minWidth: 230 }}
                  >
                    <ButtonBase
                      onClick={() => setSelectedStageId(stage.id)}
                      data-testid={`orchestrator-stage-card-${stage.id}`}
                      sx={{
                        width: '100%',
                        height: '100%',
                        textAlign: 'left',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'stretch',
                        p: 2,
                        borderRadius: '10px',
                        border: 1,
                        borderColor: isSelected ? accentColor : 'border.subtle',
                        bgcolor: isSelected
                          ? alpha(theme.palette.primary.main, 0.08)
                          : 'background.default',
                        transition: 'border-color 0.15s ease, background-color 0.15s ease'
                      }}
                    >
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Stack direction="row" spacing={0.75} alignItems="center">
                          <Box sx={{ color: accentColor, display: 'flex' }}>
                            {getAgentIcon(stage.agentId)}
                          </Box>
                          <Typography
                            variant="caption"
                            sx={{
                              fontFamily: theme.custom.fontMono,
                              color: 'text.secondary',
                              textTransform: 'uppercase'
                            }}
                          >
                            STAGE 0{idx + 1} · {stage.agentId}
                          </Typography>
                        </Stack>
                        {stage.status === 'running' ? (
                          <CircularProgress size={14} color="primary" />
                        ) : stage.status === 'completed' ? (
                          <CheckCircleOutlineIcon sx={{ fontSize: 16, color: 'success.main' }} />
                        ) : stage.status === 'failed' ? (
                          <ErrorOutlineIcon sx={{ fontSize: 16, color: 'error.main' }} />
                        ) : stage.status === 'cancelled' ? (
                          <CancelOutlinedIcon sx={{ fontSize: 16, color: 'warning.main' }} />
                        ) : (
                          <ScheduleOutlinedIcon sx={{ fontSize: 16, color: 'text.disabled' }} />
                        )}
                      </Stack>

                      <Typography variant="subtitle2" sx={{ mt: 1, fontWeight: 600 }}>
                        {stage.title}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ mt: 0.25, flex: 1 }}>
                        {stage.description}
                      </Typography>

                      <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 1.5 }} flexWrap="wrap">
                        <Chip
                          size="small"
                          label={statusLabel(stage.status)}
                          color={getStatusColor(stage.status)}
                          variant="outlined"
                          sx={{ height: 20, fontSize: '0.7rem' }}
                        />
                        {stage.dependsOn.length > 0 && (
                          <Typography
                            variant="caption"
                            sx={{ fontFamily: theme.custom.fontMono, color: 'text.secondary' }}
                          >
                            ← {stage.dependsOn.join(', ')}
                          </Typography>
                        )}
                      </Stack>

                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                        sx={{ mt: 1, pt: 1, borderTop: 1, borderColor: 'border.subtle' }}
                      >
                        <Typography
                          variant="caption"
                          sx={{ fontFamily: theme.custom.fontMono, color: 'primary.main' }}
                        >
                          {stage.outputArtifactName}
                        </Typography>
                        <Typography
                          variant="caption"
                          sx={{ fontFamily: theme.custom.fontMono, color: 'text.secondary' }}
                        >
                          {stage.durationMs !== undefined ? `${(stage.durationMs / 1000).toFixed(1)}s` : '—'} ·{' '}
                          {stage.tokensUsed} tok
                        </Typography>
                      </Stack>
                    </ButtonBase>

                    {idx < activeRun.stages.length - 1 && (
                      <ArrowForwardRoundedIcon
                        sx={{
                          fontSize: 18,
                          color: 'text.disabled',
                          display: { xs: 'none', md: 'block' },
                          flexShrink: 0
                        }}
                      />
                    )}
                  </Stack>
                );
              })}
            </Stack>
          </>
        ) : (
          <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>
            {t('orchestrator.noRuns')}
          </Typography>
        )}
      </Paper>

      {/* Lower Split: Run History + Artifact Handoff Inspector */}
      <Stack
        direction={{ xs: 'column', lg: 'row' }}
        spacing={`${theme.custom.layout.panelGap}px`}
        sx={{ flex: 1, minHeight: 300 }}
      >
        {/* Run History */}
        <Paper
          sx={{
            width: { xs: '100%', lg: 300 },
            p: 2,
            border: 1,
            borderColor: 'border.subtle',
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
            flexShrink: 0,
            maxHeight: 460,
            overflow: 'auto'
          }}
        >
          <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
            {t('orchestrator.history')} ({runs.length})
          </Typography>
          {runs.length === 0 ? (
            <Typography variant="caption" color="text.secondary">
              {t('orchestrator.noRuns')}
            </Typography>
          ) : (
            runs.map((run) => {
              const selected = activeRun?.id === run.id;
              return (
                <Paper
                  key={run.id}
                  variant="outlined"
                  onClick={() => {
                    setActiveRunId(run.id);
                    setSelectedStageId(run.stages[0]?.id ?? null);
                  }}
                  data-testid={`orchestrator-history-item-${run.id}`}
                  sx={{
                    p: 1.25,
                    cursor: 'pointer',
                    borderColor: selected ? 'primary.main' : 'border.subtle',
                    bgcolor: selected ? alpha(theme.palette.primary.main, 0.08) : 'background.default'
                  }}
                >
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Chip
                      size="small"
                      label={statusLabel(run.status)}
                      color={getStatusColor(run.status)}
                      variant="outlined"
                      sx={{ height: 20, fontSize: '0.68rem' }}
                    />
                    <Tooltip title={t('orchestrator.deleteRun')}>
                      <IconButton
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleDeleteRun(run.id);
                        }}
                      >
                        <DeleteOutlineIcon sx={{ fontSize: 15 }} />
                      </IconButton>
                    </Tooltip>
                  </Stack>
                  <Typography
                    variant="body2"
                    sx={{
                      mt: 0.5,
                      fontWeight: 500,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {run.goal}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{ fontFamily: theme.custom.fontMono, color: 'text.secondary' }}
                  >
                    {run.templateId} · {run.totalTokens} tok
                  </Typography>
                </Paper>
              );
            })
          )}
        </Paper>

        {/* Artifact Handoff Inspector */}
        <Paper
          data-testid="orchestrator-artifact-inspector"
          sx={{
            flex: 1,
            p: 2.5,
            border: 1,
            borderColor: 'border.subtle',
            display: 'flex',
            flexDirection: 'column',
            minWidth: 0
          }}
        >
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            sx={{ mb: 1.5 }}
            flexWrap="wrap"
            gap={1}
          >
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                {t('orchestrator.handoffPreview')}
                {selectedStage ? ` · ${selectedStage.title}` : ''}
              </Typography>
              {selectedStage && (
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.5 }} flexWrap="wrap">
                  <Chip
                    size="small"
                    label={`${t('orchestrator.inputArtifact')}: ${
                      selectedStage.inputArtifacts.length > 0
                        ? selectedStage.inputArtifacts.join(', ')
                        : 'goal'
                    }`}
                    variant="outlined"
                    sx={{ fontFamily: theme.custom.fontMono, fontSize: '0.72rem' }}
                  />
                  <Chip
                    size="small"
                    color="primary"
                    label={`${t('orchestrator.outputArtifact')}: ${selectedStage.outputArtifactName}`}
                    variant="outlined"
                    sx={{ fontFamily: theme.custom.fontMono, fontSize: '0.72rem' }}
                  />
                  <Typography variant="caption" color="text.secondary">
                    {t('orchestrator.attempts')}: {selectedStage.attempts}
                  </Typography>
                </Stack>
              )}
            </Box>

            <Stack direction="row" spacing={1} alignItems="center">
              <Tabs
                value={inspectorTab}
                onChange={(_e, val: 'markdown' | 'json') => setInspectorTab(val)}
                sx={{ minHeight: 34 }}
              >
                <Tab
                  value="markdown"
                  label={t('orchestrator.tabMarkdown')}
                  sx={{ minHeight: 34, py: 0.5 }}
                />
                <Tab
                  value="json"
                  label={t('orchestrator.tabJson')}
                  sx={{ minHeight: 34, py: 0.5 }}
                />
              </Tabs>
              {selectedStage?.outputContent && (
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<ContentCopyOutlinedIcon sx={{ fontSize: 15 }} />}
                  onClick={() => void handleCopyArtifact()}
                >
                  {copied ? t('orchestrator.copied') : t('orchestrator.copyArtifact')}
                </Button>
              )}
            </Stack>
          </Stack>

          {selectedStage?.error && (
            <Alert severity="error" sx={{ mb: 1.5 }}>
              {selectedStage.error}
            </Alert>
          )}

          <Box
            sx={{
              flex: 1,
              minHeight: 200,
              maxHeight: 380,
              overflow: 'auto',
              p: 2,
              borderRadius: '8px',
              bgcolor: 'background.default',
              border: 1,
              borderColor: 'border.subtle'
            }}
          >
            {!selectedStage ? (
              <Typography variant="body2" color="text.secondary">
                {t('orchestrator.noRuns')}
              </Typography>
            ) : inspectorTab === 'markdown' ? (
              selectedStage.outputContent ? (
                <MarkdownViewer content={selectedStage.outputContent} />
              ) : (
                <Typography variant="body2" color="text.secondary">
                  {t('orchestrator.noOutputYet')}
                </Typography>
              )
            ) : (
              <Box
                component="pre"
                sx={{
                  m: 0,
                  fontFamily: theme.custom.fontMono,
                  fontSize: '0.8rem',
                  color: 'text.primary',
                  whiteSpace: 'pre-wrap'
                }}
              >
                {JSON.stringify(
                  selectedStage.artifactMeta ?? {
                    stageId: selectedStage.id,
                    agentId: selectedStage.agentId,
                    status: selectedStage.status,
                    dependsOn: selectedStage.dependsOn,
                    outputArtifactName: selectedStage.outputArtifactName,
                    attempts: selectedStage.attempts,
                    tokensUsed: selectedStage.tokensUsed
                  },
                  null,
                  2
                )}
              </Box>
            )}
          </Box>
        </Paper>
      </Stack>
    </Box>
  );
}
