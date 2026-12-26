import { useState, type ReactElement } from 'react';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import StopCircleOutlinedIcon from '@mui/icons-material/StopCircleOutlined';
import TerminalOutlinedIcon from '@mui/icons-material/TerminalOutlined';
import { Box, Button, ButtonBase, Chip, Stack, Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { useI18n } from '../i18n/I18nProvider';

type DrawerTab = 'powershell' | 'logs' | 'output';

const INITIAL_LINES: Record<DrawerTab, string[]> = {
  powershell: [
    'PS C:\\BavaNexus\\project_alpha> npx playwright test --reporter=list',
    '[BavaNexus Engine] Booting Sandbox Runner (Node v22, Playwright 1.51)...',
    '[Agent: Coding] Tool Call: read_file on src/agent_core.ts (42ms)',
    '[Agent: Coding] Tool Call: read_file on tools/shell_exec.ts (28ms)',
    '✓ [electron] › tests/agent_core.spec.ts:4:1 › requests approval for shell execution (114ms)',
    '✓ [electron] › tests/agent_core.spec.ts:22:1 › blocks path traversal outside workspace (68ms)',
    '✓ [electron] › tests/e2e_flow.spec.ts:11:1 › switches agent canvas dynamically (192ms)'
  ],
  logs: [
    '[10:41:12] INFO  agent.manager   Spawned Coding Agent (mode=sandbox, model=claude-3.7-sonnet)',
    '[10:41:14] INFO  security.guard  Validated workspace root C:\\BavaNexus\\project_alpha',
    '[10:41:15] INFO  tool.system     read_file(src/agent_core.ts) -> OK (64 lines)',
    '[10:41:17] WARN  security.guard  Intercepted run_shell -> awaiting operator approval',
    '[10:41:18] INFO  telemetry       Session tokens: 18,420 | Redacted secrets: 0'
  ],
  output: [
    'Test Suites: 2 passed, 2 total',
    'Tests:       6 passed, 6 total',
    'i18n Parity: EN (94 keys) == CS (94 keys) [PASS]',
    'Themes:      cyber-emerald, deep-indigo, titanium-slate [PASS]',
    'Security:    contextIsolation=true, nodeIntegration=false [PASS]'
  ]
};

interface BottomDrawerProps {
  onCollapse: () => void;
}

export function BottomDrawer({ onCollapse }: BottomDrawerProps): ReactElement {
  const theme = useTheme();
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<DrawerTab>('powershell');
  const [linesByTab, setLinesByTab] = useState<Record<DrawerTab, string[]>>(INITIAL_LINES);

  const handleClear = (): void => {
    setLinesByTab((prev) => ({ ...prev, [activeTab]: [] }));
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
      badge: String(linesByTab.logs.length)
    },
    {
      id: 'output',
      label: t('drawer.outputTests'),
      icon: <CheckCircleOutlineIcon sx={{ fontSize: 15 }} />,
      badge: '6/6'
    }
  ];

  const activeLines = linesByTab[activeTab];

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
            sx={{ fontFamily: theme.custom.fontMono, color: 'text.disabled' }}
          >
            PS C:\BavaNexus\project_alpha&gt; _
          </Typography>
        ) : (
          activeLines.map((line, idx) => {
            const isPass = line.startsWith('✓') || line.includes('[PASS]');
            const isWarn = line.includes('WARN');
            const isAgent = line.startsWith('[Agent:') || line.startsWith('[BavaNexus');
            return (
              <Box
                key={`${activeTab}-${idx}`}
                sx={{
                  color: isPass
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
    </Box>
  );
}
