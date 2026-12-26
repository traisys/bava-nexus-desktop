import { useState, type ReactElement } from 'react';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CodeOutlinedIcon from '@mui/icons-material/CodeOutlined';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded';
import ScienceOutlinedIcon from '@mui/icons-material/ScienceOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import SkipNextRoundedIcon from '@mui/icons-material/SkipNextRounded';
import { Box, Button, ButtonBase, Paper, Stack, Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { useI18n } from '../i18n/I18nProvider';

interface StageDef {
  index: number;
  code: string;
  agent: string;
  desc: string;
  model: string;
  metrics: string;
  inputArtifact: string;
  outputArtifact: string;
  traceNotes: string[];
  payload: string;
  icon: ReactElement;
}

const STAGES: StageDef[] = [
  {
    index: 0,
    code: 'STAGE 01',
    agent: 'Research Agent',
    desc: 'Spec synthesis & API constraints',
    model: 'gemini-2.5-pro',
    metrics: '1.8s · 3,420 tok',
    inputArtifact: 'SPEC_PHASE_1.md',
    outputArtifact: 'research_brief.json',
    traceNotes: [
      '01. Parsed docs/specs/PHASE_2_APP_SHELL.md',
      '02. Verified IPC allowlist & security guardrails',
      '03. Emitted typed research_brief.json'
    ],
    payload: JSON.stringify(
      {
        artifact: 'research_brief.json',
        producer: 'ResearchAgent',
        consumer: 'CodingAgent',
        constraints: ['contextIsolation:true', 'strictTS:true', 'i18n:en+cs']
      },
      null,
      2
    ),
    icon: <SearchOutlinedIcon sx={{ fontSize: 18 }} />
  },
  {
    index: 1,
    code: 'STAGE 02',
    agent: 'Coding Agent',
    desc: 'Patch generation & AST verification',
    model: 'claude-3.7-sonnet',
    metrics: '4.2s · 8,940 tok',
    inputArtifact: 'research_brief.json',
    outputArtifact: 'patch_diff.ts',
    traceNotes: [
      '01. Updated BavaAgentCore.dispatch() with policy gate check',
      '02. Typed ExecutionReceipt return contract in src/agent_core.ts',
      '03. Prepared Playwright test case tests/agent_core.spec.ts'
    ],
    payload: JSON.stringify(
      {
        artifact: 'patch_diff.ts',
        producer: 'CodingAgent',
        consumer: 'QAPlaywrightAgent',
        filesModified: ['src/agent_core.ts', 'tools/shell_exec.ts', 'tests/agent_core.spec.ts']
      },
      null,
      2
    ),
    icon: <CodeOutlinedIcon sx={{ fontSize: 18 }} />
  },
  {
    index: 2,
    code: 'STAGE 03',
    agent: 'QA / Playwright Agent',
    desc: 'Automated E2E suite & visual diff',
    model: 'gemini-2.5-flash',
    metrics: '2.1s · 1,980 tok',
    inputArtifact: 'patch_diff.ts',
    outputArtifact: 'playwright_report.json',
    traceNotes: [
      '01. Launched Electron test build with BAVANEXUS_SKIP_SPLASH=1',
      '02. Verified all 6 views, 3 themes, and EN/CS switching',
      '03. Archived UAT report to docs/qa/UAT_PHASE_2.md'
    ],
    payload: JSON.stringify(
      {
        artifact: 'playwright_report.json',
        producer: 'QAPlaywrightAgent',
        consumer: 'ReleaseGate',
        passed: 6,
        failed: 0
      },
      null,
      2
    ),
    icon: <ScienceOutlinedIcon sx={{ fontSize: 18 }} />
  }
];

export function OrchestratorView(): ReactElement {
  const theme = useTheme();
  const { t } = useI18n();
  const [completedCount, setCompletedCount] = useState<number>(1);
  const [selectedStage, setSelectedStage] = useState<number>(1);

  const stage = STAGES[selectedStage] ?? STAGES[0];

  const getStageStatus = (idx: number): 'completed' | 'running' | 'queued' => {
    if (idx < completedCount) return 'completed';
    if (idx === completedCount) return 'running';
    return 'queued';
  };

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
      <Paper
        sx={{
          px: 2.5,
          py: 2,
          border: 1,
          borderColor: 'border.subtle',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0
        }}
      >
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
            onClick={() => {
              setCompletedCount(3);
              setSelectedStage(2);
            }}
          >
            {t('orchestrator.runPipeline')}
          </Button>
          <Button
            variant="outlined"
            startIcon={<SkipNextRoundedIcon />}
            onClick={() => {
              const next = Math.min(3, completedCount + 1);
              setCompletedCount(next);
              setSelectedStage(Math.min(2, next));
            }}
          >
            {t('orchestrator.advanceStep')}
          </Button>
          <Button
            variant="outlined"
            color="inherit"
            startIcon={<ReplayRoundedIcon />}
            onClick={() => {
              setCompletedCount(1);
              setSelectedStage(1);
            }}
            sx={{ borderColor: 'border.subtle', color: 'text.secondary' }}
          >
            {t('orchestrator.reset')}
          </Button>
        </Stack>
      </Paper>

      <Paper sx={{ p: 2.5, border: 1, borderColor: 'border.subtle', flexShrink: 0 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
          <Typography
            variant="caption"
            sx={{ fontFamily: theme.custom.fontMono, color: 'text.secondary' }}
          >
            Pipeline: feature_verification_flow
          </Typography>
          <Typography variant="caption" color="text.secondary">
            3 stages · {completedCount}/3 completed
          </Typography>
        </Stack>

        <Stack
          direction={{ xs: 'column', lg: 'row' }}
          spacing={1.5}
          alignItems="stretch"
        >
          {STAGES.map((item, idx) => {
            const st = getStageStatus(idx);
            const selected = selectedStage === idx;
            const statusColor =
              st === 'completed'
                ? theme.palette.status.active
                : st === 'running'
                  ? theme.palette.status.warning
                  : theme.palette.status.idle;

            return (
              <Stack
                key={item.code}
                direction={{ xs: 'column', lg: 'row' }}
                alignItems="center"
                spacing={1.5}
                sx={{ flex: 1 }}
              >
                <ButtonBase
                  onClick={() => setSelectedStage(idx)}
                  sx={{
                    width: '100%',
                    height: '100%',
                    p: 2,
                    textAlign: 'left',
                    borderRadius: `${theme.custom.radii.panel}px`,
                    bgcolor: selected
                      ? alpha(theme.palette.primary.main, 0.1)
                      : 'surface.elevated',
                    border: 1,
                    borderColor: selected ? 'primary.main' : 'border.subtle',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'stretch',
                    gap: 1.25
                  }}
                >
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Box
                        sx={{
                          p: 0.75,
                          borderRadius: `${theme.custom.radii.sm}px`,
                          bgcolor: alpha(theme.palette.primary.main, 0.14),
                          color: 'primary.light',
                          display: 'flex'
                        }}
                      >
                        {item.icon}
                      </Box>
                      <Box>
                        <Typography
                          variant="caption"
                          sx={{ fontFamily: theme.custom.fontMono, color: 'text.secondary' }}
                        >
                          {item.code}
                        </Typography>
                        <Typography variant="subtitle2">{item.agent}</Typography>
                      </Box>
                    </Stack>

                    <Stack direction="row" spacing={0.5} alignItems="center">
                      {st === 'completed' && (
                        <CheckCircleOutlineIcon sx={{ fontSize: 15, color: statusColor }} />
                      )}
                      <Typography variant="caption" fontWeight={600} sx={{ color: statusColor }}>
                        {st === 'completed'
                          ? t('status.completed')
                          : st === 'running'
                            ? t('status.running')
                            : t('status.queued')}
                      </Typography>
                    </Stack>
                  </Stack>

                  <Typography variant="caption" color="text.secondary">
                    {item.desc}
                  </Typography>

                  <Stack direction="row" justifyContent="space-between">
                    <Typography
                      variant="caption"
                      sx={{ fontFamily: theme.custom.fontMono, color: 'text.secondary' }}
                    >
                      {item.model}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{ fontFamily: theme.custom.fontMono, color: 'text.secondary' }}
                    >
                      {item.metrics}
                    </Typography>
                  </Stack>

                  <Box
                    sx={{
                      px: 1.25,
                      py: 0.75,
                      borderRadius: `${theme.custom.radii.sm}px`,
                      bgcolor: 'background.default',
                      border: 1,
                      borderColor: 'border.subtle',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontFamily: theme.custom.fontMono,
                      fontSize: '0.73rem'
                    }}
                  >
                    <span>{item.inputArtifact}</span>
                    <span style={{ color: theme.palette.primary.light }}>→</span>
                    <span style={{ color: theme.palette.primary.light }}>
                      {item.outputArtifact}
                    </span>
                  </Box>
                </ButtonBase>

                {idx < STAGES.length - 1 && (
                  <Stack alignItems="center" sx={{ flexShrink: 0, color: 'primary.main' }}>
                    <ArrowForwardRoundedIcon fontSize="small" />
                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.68rem' }}>
                      {t('orchestrator.handoff')}
                    </Typography>
                  </Stack>
                )}
              </Stack>
            );
          })}
        </Stack>
      </Paper>

      <Paper
        sx={{
          flex: 1,
          minHeight: 220,
          border: 1,
          borderColor: 'border.subtle',
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: '360px 1fr' },
          overflow: 'hidden'
        }}
      >
        <Box sx={{ p: 2, borderRight: { lg: 1 }, borderColor: 'border.subtle' }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
            <Typography variant="subtitle1">{t('orchestrator.handoffPreview')}</Typography>
            <Typography variant="caption" sx={{ color: 'primary.light', fontWeight: 600 }}>
              {stage.code}
            </Typography>
          </Stack>

          <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
            <Box
              sx={{
                flex: 1,
                p: 1.25,
                borderRadius: `${theme.custom.radii.md}px`,
                bgcolor: 'surface.elevated',
                border: 1,
                borderColor: 'border.subtle'
              }}
            >
              <Typography variant="caption" color="text.secondary" display="block">
                {t('orchestrator.inputArtifact')}
              </Typography>
              <Typography variant="caption" sx={{ fontFamily: theme.custom.fontMono }}>
                {stage.inputArtifact}
              </Typography>
            </Box>
            <Box
              sx={{
                flex: 1,
                p: 1.25,
                borderRadius: `${theme.custom.radii.md}px`,
                bgcolor: 'surface.elevated',
                border: 1,
                borderColor: 'border.subtle'
              }}
            >
              <Typography variant="caption" color="text.secondary" display="block">
                {t('orchestrator.outputArtifact')}
              </Typography>
              <Typography
                variant="caption"
                sx={{ fontFamily: theme.custom.fontMono, color: 'primary.light' }}
              >
                {stage.outputArtifact}
              </Typography>
            </Box>
          </Stack>

          <Typography variant="caption" color="text.secondary" fontWeight={600} display="block" sx={{ mb: 1 }}>
            {t('orchestrator.traceNotes')}
          </Typography>
          <Stack spacing={0.75}>
            {stage.traceNotes.map((note) => (
              <Typography
                key={note}
                variant="caption"
                sx={{ fontFamily: theme.custom.fontMono, color: 'text.primary' }}
              >
                {note}
              </Typography>
            ))}
          </Stack>
        </Box>

        <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <Box
            sx={{
              px: 2,
              py: 1,
              borderBottom: 1,
              borderColor: 'border.subtle',
              display: 'flex',
              justifyContent: 'space-between',
              bgcolor: alpha(theme.palette.surface.elevated, 0.5)
            }}
          >
            <Typography variant="caption" sx={{ fontFamily: theme.custom.fontMono }}>
              {stage.outputArtifact}
            </Typography>
            <Typography
              variant="caption"
              sx={{ fontFamily: theme.custom.fontMono, color: 'text.secondary' }}
            >
              application/json · schema v1
            </Typography>
          </Box>
          <Box
            component="pre"
            sx={{
              m: 0,
              p: 2,
              flex: 1,
              overflow: 'auto',
              fontFamily: theme.custom.fontMono,
              fontSize: '0.78rem',
              color: 'primary.light',
              bgcolor: 'background.default'
            }}
          >
            {stage.payload}
          </Box>
        </Box>
      </Paper>
    </Box>
  );
}
