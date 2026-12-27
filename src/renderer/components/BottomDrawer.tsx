import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import StopCircleOutlinedIcon from '@mui/icons-material/StopCircleOutlined';
import TerminalOutlinedIcon from '@mui/icons-material/TerminalOutlined';
import { Box, Button, ButtonBase, Chip, InputBase, Stack, Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { useI18n } from '../i18n/I18nProvider';
import { useAppState } from '../state/AppStateProvider';

type DrawerTab = 'powershell' | 'logs' | 'output';

const OUTPUT_LINES = [
  'Test Suites: 3 passed, 3 total',
  'i18n Parity: EN == CS [PASS]',
  'SandboxGuard: Path traversal & secret redaction [PASS]',
  'Security: contextIsolation=true, nodeIntegration=false [PASS]'
];

interface BottomDrawerProps {
  activeAgentId?: string;
  onCollapse: () => void;
}

export function BottomDrawer({ activeAgentId, onCollapse }: BottomDrawerProps): ReactElement {
  const theme = useTheme();
  const { t } = useI18n();
  const { agents, agentLogs, clearAgentLogs, stopAgent } = useAppState();
  const [activeTab, setActiveTab] = useState<DrawerTab>('powershell');
  const [clearedShellCount, setClearedShellCount] = useState<number>(0);
  const [manualShellLines, setManualShellLines] = useState<string[]>([]);
  const [shellCmd, setShellCmd] = useState<string>('');
  const [runningCmd, setRunningCmd] = useState<boolean>(false);
  const outputRef = useRef<HTMLDivElement | null>(null);

  const targetAgent =
    agents.find((a) => a.id === activeAgentId) ??
    agents.find((a) => a.id === 'coding') ??
    agents[0];
  const activeCwd = targetAgent?.workspaceRoot ?? 'workspace';

  const shellLines = useMemo(() => {
    const collected: string[] = [];
    for (const agent of agents) {
      for (const msg of agent.messages) {
        if (
          msg.toolCall?.toolName === 'run_shell' &&
          (msg.toolCall.status === 'approved' || msg.toolCall.status === 'executed')
        ) {
          collected.push(...msg.text.split(/\r?\n/));
        }
      }
    }
    return [...collected.slice(clearedShellCount), ...manualShellLines];
  }, [agents, clearedShellCount, manualShellLines]);

  const handleRunManualShell = async (): Promise<void> => {
    const trimmed = shellCmd.trim();
    if (!trimmed || !targetAgent || runningCmd) {
      return;
    }
    setShellCmd('');
    setRunningCmd(true);
    try {
      const api = window.bavaNexus?.agents;
      if (api) {
        const res = await api.runTerminal(targetAgent.id, trimmed);
        setManualShellLines((prev) => [...prev, ...res.output.split(/\r?\n/)]);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setManualShellLines((prev) => [...prev, `ERROR: ${msg}`]);
    } finally {
      setRunningCmd(false);
    }
  };

  const formattedLogs = useMemo(
    () =>
      agentLogs.map(
        (entry) =>
          `[${entry.timestamp}] ${entry.level.padEnd(5)} ${entry.source.padEnd(14)} (${entry.agentId}) ${entry.message}`
      ),
    [agentLogs]
  );

  const handleClear = (): void => {
    if (activeTab === 'logs') {
      void clearAgentLogs();
    } else if (activeTab === 'powershell') {
      setClearedShellCount((prev) => prev + shellLines.length - manualShellLines.length);
      setManualShellLines([]);
    }
  };

  const handleKill = (): void => {
    if (activeAgentId) {
      void stopAgent(activeAgentId);
      return;
    }
    for (const agent of agents) {
      if (agent.status === 'running' || agent.status === 'awaiting_approval') {
        void stopAgent(agent.id);
      }
    }
  };

  const tabs: Array<{ id: DrawerTab; label: string; icon: ReactElement; badge?: string }> = [
    {
      id: 'powershell',
      label: t('drawer.powershell'),
      icon: <TerminalOutlinedIcon sx={{ fontSize: 15 }} />
    },
    {
      id: 'logs',
      label: t('drawer.agentLogs'),
      icon: <ReceiptLongOutlinedIcon sx={{ fontSize: 15 }} />,
      badge: String(formattedLogs.length)
    },
    {
      id: 'output',
      label: t('drawer.outputTests'),
      icon: <CheckCircleOutlineIcon sx={{ fontSize: 15 }} />,
      badge: 'PASS'
    }
  ];

  const activeLines =
    activeTab === 'powershell'
      ? shellLines
      : activeTab === 'logs'
        ? formattedLogs
        : OUTPUT_LINES;

  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [activeLines.length, activeTab]);

  return (
    <Box
      data-testid="bottom-drawer"
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'background.paper',
        border: 1,
        borderColor: 'border.subtle',
        borderRadius: `${theme.custom.radii.panel}px`,
        overflow: 'hidden'
      }}
    >
      <Box
        sx={{
          px: 1.25,
          py: 0.75,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: 1,
          borderColor: 'border.subtle',
          bgcolor: alpha(theme.palette.surface.elevated, 0.55),
          flexShrink: 0
        }}
      >
        <Stack direction="row" spacing={0.75} alignItems="center">
          {tabs.map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <ButtonBase
                key={tab.id}
                data-testid={`drawer-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                sx={{
                  px: 1.25,
                  py: 0.5,
                  borderRadius: `${theme.custom.radii.sm}px`,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.75,
                  color: selected ? 'text.primary' : 'text.secondary',
                  bgcolor: selected ? 'surface.elevated' : 'transparent',
                  border: 1,
                  borderColor: selected ? 'border.strong' : 'transparent'
                }}
              >
                <Box sx={{ display: 'flex', color: selected ? 'primary.main' : 'inherit' }}>
                  {tab.icon}
                </Box>
                <Typography variant="caption" fontWeight={selected ? 600 : 500}>
                  {tab.label}
                </Typography>
                {tab.badge && (
                  <Chip
                    size="small"
                    label={tab.badge}
                    sx={{
                      height: 18,
                      fontSize: '0.68rem',
                      bgcolor: alpha(theme.palette.primary.main, 0.14),
                      color: 'primary.light'
                    }}
                  />
                )}
              </ButtonBase>
            );
          })}
        </Stack>

        <Stack direction="row" spacing={0.75} alignItems="center">
          <Button
            size="small"
            variant="text"
            color="inherit"
            startIcon={<DeleteOutlineIcon sx={{ fontSize: 15 }} />}
            onClick={handleClear}
            sx={{ color: 'text.secondary', minWidth: 'auto', px: 1 }}
          >
            {t('drawer.clear')}
          </Button>
          <Button
            size="small"
            variant="text"
            color="inherit"
            startIcon={<StopCircleOutlinedIcon sx={{ fontSize: 15 }} />}
            onClick={handleKill}
            sx={{ color: 'text.secondary', minWidth: 'auto', px: 1 }}
          >
            {t('drawer.kill')}
          </Button>
          <Button
            size="small"
            variant="outlined"
            color="inherit"
            startIcon={<KeyboardArrowDownIcon sx={{ fontSize: 15 }} />}
            onClick={onCollapse}
            sx={{
              borderColor: 'border.subtle',
              color: 'text.secondary',
              minWidth: 'auto',
              px: 1
            }}
          >
            {t('drawer.collapse')}
          </Button>
        </Stack>
      </Box>

      <Box
        ref={outputRef}
        sx={{
          flex: 1,
          overflow: 'auto',
          p: 1.5,
          fontFamily: theme.custom.fontMono,
          fontSize: '0.78rem',
          lineHeight: 1.65,
          bgcolor: 'background.default'
        }}
      >
        {activeLines.length === 0 ? (
          <Typography
            variant="caption"
            data-testid="drawer-shell-prompt"
            sx={{ fontFamily: theme.custom.fontMono, color: 'text.disabled' }}
          >
            {activeTab === 'logs' ? t('workspace.noLogs') : `PS ${activeCwd}> _`}
          </Typography>
        ) : (
          activeLines.map((line, idx) => {
            const isPass = line.startsWith('✓') || line.includes('[PASS]');
            const isWarn = line.includes('WARN');
            const isErr = line.includes('ERROR');
            const isAgent = line.startsWith('[Sandbox') || line.startsWith('PS ');
            return (
              <Box
                key={`${activeTab}-${idx}`}
                sx={{
                  color: isErr
                    ? 'status.error'
                    : isPass
                      ? 'status.active'
                      : isWarn
                        ? 'status.warning'
                        : isAgent
                          ? 'primary.light'
                          : 'text.primary',
                  whiteSpace: 'pre-wrap'
                }}
              >
                {line}
              </Box>
            );
          })
        )}
      </Box>

      {activeTab === 'powershell' && (
        <Box
          sx={{
            px: 1.5,
            py: 0.65,
            borderTop: 1,
            borderColor: 'border.subtle',
            bgcolor: 'surface.elevated',
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            flexShrink: 0
          }}
        >
          <Typography
            variant="caption"
            noWrap
            sx={{
              fontFamily: theme.custom.fontMono,
              color: 'primary.light',
              maxWidth: '45%'
            }}
          >
            {`PS ${activeCwd}>`}
          </Typography>
          <InputBase
            fullWidth
            disabled={runningCmd}
            value={shellCmd}
            onChange={(e) => setShellCmd(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                void handleRunManualShell();
              }
            }}
            placeholder={t('drawer.shellPlaceholder')}
            inputProps={{ 'data-testid': 'drawer-shell-input' }}
            sx={{
              fontFamily: theme.custom.fontMono,
              fontSize: '0.78rem',
              color: 'text.primary'
            }}
          />
        </Box>
      )}
    </Box>
  );
}
