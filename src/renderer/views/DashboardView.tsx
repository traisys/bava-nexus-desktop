import { useState, type ReactElement } from 'react';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import MemoryOutlinedIcon from '@mui/icons-material/MemoryOutlined';
import MonetizationOnOutlinedIcon from '@mui/icons-material/MonetizationOnOutlined';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import ShowChartOutlinedIcon from '@mui/icons-material/ShowChartOutlined';
import {
  Box,
  Button,
  ButtonBase,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import {
  estimateProviderCostUsd,
  extractProviderIdFromModelLabel,
  formatUsdCost
} from '@shared/providerTypes';
import { useI18n } from '../i18n/I18nProvider';
import type { TranslationKey } from '../i18n/en';
import { useAppState } from '../state/AppStateProvider';

type TaskFilter = 'all' | 'running' | 'approval' | 'completed';

interface FleetRow {
  name: string;
  role: string;
  model: string;
  tokens: string;
  stateKey: TranslationKey;
  tone: 'active' | 'idle' | 'warning' | 'info';
}

const FLEET_ROWS: FleetRow[] = [
  {
    name: 'Coding Agent',
    role: 'TypeScript & Tool Runtime',
    model: 'claude-3.7-sonnet',
    tokens: '18,420',
    stateKey: 'status.active',
    tone: 'active'
  },
  {
    name: 'Workspace Agent',
    role: 'Filesystem & Sandbox Guard',
    model: 'gemini-2.5-flash',
    tokens: '5,120',
    stateKey: 'status.idle',
    tone: 'idle'
  },
  {
    name: 'Knowledge Agent',
    role: 'RAG Indexer & Citations',
    model: 'gemini-2.5-pro',
    tokens: '12,090',
    stateKey: 'status.indexing',
    tone: 'warning'
  },
  {
    name: 'Research Agent',
    role: 'Spec Synthesis & Briefs',
    model: 'gpt-4.1',
    tokens: '7,210',
    stateKey: 'status.ready',
    tone: 'info'
  }
];

interface RecentTask {
  id: string;
  title: string;
  meta: string;
  category: Exclude<TaskFilter, 'all'>;
  stateKey: TranslationKey;
  tone: 'active' | 'warning' | 'success';
}

const RECENT_TASKS: RecentTask[] = [
  {
    id: 'TSK-412',
    title: 'Verify SandboxGuard shell approval flow',
    meta: 'Coding Agent · 6,420 tok · 1m 14s · 2m ago',
    category: 'approval',
    stateKey: 'status.awaitingApproval',
    tone: 'warning'
  },
  {
    id: 'TSK-411',
    title: 'Index BavaNexus_Architecture_v2.pdf (54 chunks)',
    meta: 'Knowledge Agent · 9,180 tok · 48s · 4m ago',
    category: 'running',
    stateKey: 'status.running',
    tone: 'active'
  },
  {
    id: 'TSK-410',
    title: 'Benchmark local Ollama vs Gemini Flash latency',
    meta: 'Research Agent · 7,210 tok · 2m 05s · 18m ago',
    category: 'completed',
    stateKey: 'status.completed',
    tone: 'success'
  },
  {
    id: 'TSK-409',
    title: 'Validate project_alpha config.yaml schema',
    meta: 'Workspace Agent · 3,140 tok · 19s · 27m ago',
    category: 'completed',
    stateKey: 'status.completed',
    tone: 'success'
  }
];

const TEMPLATES = [
  {
    title: 'Full-Stack Feature Sprint',
    desc: 'Research spec → implement TypeScript module → verify with Playwright E2E'
  },
  {
    title: 'RAG Document Sync',
    desc: 'Chunk new PDF & Markdown specs and refresh local vector embeddings'
  },
  {
    title: 'Sandbox Security Audit',
    desc: 'Inspect tool permissions, shell policies, and workspace directory boundaries'
  },
  {
    title: 'Model Routing Benchmark',
    desc: 'Compare latency and token throughput across Gemini, Claude, and Ollama'
  }
];

export function DashboardView(): ReactElement {
  const theme = useTheme();
  const { t } = useI18n();
  const { agents, setActiveView } = useAppState();
  const [filter, setFilter] = useState<TaskFilter>('all');

  const liveFleetRows: FleetRow[] =
    agents.length > 0
      ? agents.map((agent) => ({
          name: agent.name,
          role: agent.role,
          model: agent.model,
          tokens: agent.tokensUsed.toLocaleString(),
          stateKey:
            agent.status === 'running'
              ? 'status.running'
              : agent.status === 'awaiting_approval'
                ? 'status.awaitingApproval'
                : agent.status === 'completed'
                  ? 'status.completed'
                  : agent.status === 'stopped'
                    ? 'status.stopped'
                    : agent.status === 'error'
                      ? 'status.error'
                      : 'status.idle',
          tone:
            agent.status === 'running' || agent.status === 'completed'
              ? 'active'
              : agent.status === 'awaiting_approval'
                ? 'warning'
                : 'idle'
        }))
      : FLEET_ROWS;

  const totalTokens = agents.reduce((sum, a) => sum + a.tokensUsed, 0);
  const estimatedCostUsd = agents.reduce((sum, a) => {
    const providerId = extractProviderIdFromModelLabel(a.model);
    return sum + estimateProviderCostUsd(providerId, a.tokensUsed);
  }, 0);
  const hasLiveCloudAgents = agents.some((a) => {
    const providerId = extractProviderIdFromModelLabel(a.model);
    return providerId !== 'sandbox' && providerId !== 'custom';
  });

  const filteredTasks =
    filter === 'all' ? RECENT_TASKS : RECENT_TASKS.filter((task) => task.category === filter);

  const kpis = [
    {
      label: t('dashboard.kpi.activeAgents'),
      value: '4 / 4',
      meta: t('dashboard.kpi.activeAgentsMeta'),
      icon: <MemoryOutlinedIcon sx={{ fontSize: 18, color: 'primary.main' }} />
    },
    {
      label: t('dashboard.kpi.completedTasks'),
      value: '128',
      meta: t('dashboard.kpi.completedTasksMeta'),
      icon: <CheckCircleOutlineIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
    },
    {
      label: t('dashboard.kpi.tokenThroughput'),
      value: totalTokens > 0 ? totalTokens.toLocaleString() : '42,840',
      meta: t('dashboard.kpi.tokenThroughputMeta'),
      icon: <ShowChartOutlinedIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
    },
    {
      label: t('dashboard.kpi.estimatedCost'),
      value: formatUsdCost(estimatedCostUsd),
      meta: hasLiveCloudAgents
        ? t('dashboard.kpi.estimatedCostLiveMeta')
        : t('dashboard.kpi.estimatedCostMeta'),
      icon: <MonetizationOnOutlinedIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
    }
  ];

  const getToneColor = (tone: string): string => {
    if (tone === 'active') return theme.palette.status.active;
    if (tone === 'success') return theme.palette.status.success;
    if (tone === 'warning') return theme.palette.status.warning;
    if (tone === 'info') return theme.palette.status.info;
    return theme.palette.status.idle;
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
          <Typography variant="h5">{t('dashboard.title')}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
            {t('dashboard.subtitle')}
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<PlayArrowRoundedIcon />}
          onClick={() => setActiveView('orchestrator')}
        >
          {t('dashboard.runPipeline')}
        </Button>
      </Paper>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr 1fr', lg: 'repeat(4, 1fr)' },
          gap: `${theme.custom.layout.panelGap}px`,
          flexShrink: 0
        }}
      >
        {kpis.map((kpi) => (
          <Paper
            key={kpi.label}
            sx={{
              p: 2,
              border: 1,
              borderColor: 'border.subtle',
              display: 'flex',
              flexDirection: 'column',
              gap: 1
            }}
          >
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                {kpi.label}
              </Typography>
              {kpi.icon}
            </Stack>
            <Typography variant="h5" sx={{ fontSize: '1.65rem', fontWeight: 700 }}>
              {kpi.value}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {kpi.meta}
            </Typography>
          </Paper>
        ))}
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' },
          gap: `${theme.custom.layout.panelGap}px`,
          flex: 1,
          minHeight: 240
        }}
      >
        <Paper
          sx={{
            p: 2,
            border: 1,
            borderColor: 'border.subtle',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
          }}
        >
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
            <Typography variant="subtitle1">{t('dashboard.fleetStatus')}</Typography>
            <Typography
              variant="caption"
              sx={{ fontFamily: theme.custom.fontMono, color: 'text.secondary' }}
            >
              project_alpha
            </Typography>
          </Stack>

          <Box sx={{ overflow: 'auto', flex: 1 }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ color: 'text.secondary', borderColor: 'border.subtle' }}>
                    {t('dashboard.col.agent')}
                  </TableCell>
                  <TableCell sx={{ color: 'text.secondary', borderColor: 'border.subtle' }}>
                    {t('dashboard.col.model')}
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{ color: 'text.secondary', borderColor: 'border.subtle' }}
                  >
                    {t('dashboard.col.tokens')}
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{ color: 'text.secondary', borderColor: 'border.subtle' }}
                  >
                    {t('dashboard.col.state')}
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {liveFleetRows.map((row) => (
                  <TableRow
                    key={row.name}
                    hover
                    onClick={() => setActiveView('workspace')}
                    sx={{ cursor: 'pointer' }}
                  >
                    <TableCell sx={{ borderColor: 'border.subtle' }}>
                      <Typography variant="body2" fontWeight={600}>
                        {row.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {row.role}
                      </Typography>
                    </TableCell>
                    <TableCell
                      sx={{
                        borderColor: 'border.subtle',
                        fontFamily: theme.custom.fontMono,
                        fontSize: '0.76rem',
                        color: 'text.secondary'
                      }}
                    >
                      {row.model}
                    </TableCell>
                    <TableCell
                      align="right"
                      sx={{
                        borderColor: 'border.subtle',
                        fontFamily: theme.custom.fontMono,
                        fontSize: '0.78rem'
                      }}
                    >
                      {row.tokens}
                    </TableCell>
                    <TableCell align="right" sx={{ borderColor: 'border.subtle' }}>
                      <Typography
                        variant="caption"
                        fontWeight={600}
                        sx={{ color: getToneColor(row.tone) }}
                      >
                        {t(row.stateKey)}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        </Paper>

        <Paper
          sx={{
            p: 2,
            border: 1,
            borderColor: 'border.subtle',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
          }}
        >
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
            <Typography variant="subtitle1">{t('dashboard.recentTasks')}</Typography>
            <Stack
              direction="row"
              spacing={0.5}
              sx={{
                p: 0.25,
                borderRadius: `${theme.custom.radii.md}px`,
                bgcolor: 'surface.elevated',
                border: 1,
                borderColor: 'border.subtle'
              }}
            >
              {(
                [
                  ['all', 'dashboard.filter.all'],
                  ['running', 'dashboard.filter.running'],
                  ['approval', 'dashboard.filter.approval'],
                  ['completed', 'dashboard.filter.completed']
                ] as Array<[TaskFilter, TranslationKey]>
              ).map(([id, key]) => {
                const active = filter === id;
                return (
                  <ButtonBase
                    key={id}
                    onClick={() => setFilter(id)}
                    sx={{
                      px: 1,
                      py: 0.35,
                      borderRadius: `${theme.custom.radii.sm}px`,
                      fontSize: '0.72rem',
                      fontWeight: 600,
                      color: active ? 'text.primary' : 'text.secondary',
                      bgcolor: active ? alpha(theme.palette.primary.main, 0.2) : 'transparent'
                    }}
                  >
                    {t(key)}
                  </ButtonBase>
                );
              })}
            </Stack>
          </Stack>

          <Stack spacing={0} sx={{ overflow: 'auto', flex: 1 }}>
            {filteredTasks.map((task) => (
              <Box
                key={task.id}
                sx={{
                  py: 1.25,
                  px: 0.75,
                  borderBottom: 1,
                  borderColor: 'border.subtle',
                  '&:last-of-type': { borderBottom: 0 },
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 1.5
                }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography
                      variant="caption"
                      sx={{ fontFamily: theme.custom.fontMono, color: 'text.secondary' }}
                    >
                      {task.id}
                    </Typography>
                    <Typography variant="body2" fontWeight={600} noWrap>
                      {task.title}
                    </Typography>
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    {task.meta}
                  </Typography>
                </Box>
                <Typography
                  variant="caption"
                  fontWeight={600}
                  sx={{ flexShrink: 0, color: getToneColor(task.tone) }}
                >
                  {t(task.stateKey)}
                </Typography>
              </Box>
            ))}
          </Stack>
        </Paper>
      </Box>

      <Paper sx={{ p: 2, border: 1, borderColor: 'border.subtle', flexShrink: 0 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
          <Typography variant="subtitle1">{t('dashboard.templates')}</Typography>
          <Typography variant="caption" color="text.secondary">
            {t('dashboard.templatesSubtitle')}
          </Typography>
        </Stack>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr 1fr', lg: 'repeat(4, 1fr)' },
            gap: 1.25
          }}
        >
          {TEMPLATES.map((tpl) => (
            <ButtonBase
              key={tpl.title}
              onClick={() => setActiveView('orchestrator')}
              sx={{
                p: 1.5,
                textAlign: 'left',
                borderRadius: `${theme.custom.radii.md}px`,
                bgcolor: 'surface.elevated',
                border: 1,
                borderColor: 'border.subtle',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: 0.5,
                '&:hover': {
                  borderColor: 'primary.main'
                }
              }}
            >
              <Typography variant="body2" fontWeight={600}>
                {tpl.title}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {tpl.desc}
              </Typography>
            </ButtonBase>
          ))}
        </Box>
      </Paper>
    </Box>
  );
}
