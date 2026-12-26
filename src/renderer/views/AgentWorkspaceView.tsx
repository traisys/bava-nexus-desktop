import { useState, type ReactElement } from 'react';
import CodeOutlinedIcon from '@mui/icons-material/CodeOutlined';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import FolderOpenOutlinedIcon from '@mui/icons-material/FolderOpenOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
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
import { BottomDrawer } from '../components/BottomDrawer';
import { useI18n } from '../i18n/I18nProvider';
import type { TranslationKey } from '../i18n/en';
import { useAppState } from '../state/AppStateProvider';

type AgentKey = 'coding' | 'workspace' | 'knowledge' | 'research';

interface AgentCardItem {
  id: AgentKey;
  name: string;
  model: string;
  statusKey: TranslationKey;
  detail: string;
  tone: 'active' | 'idle' | 'warning' | 'info';
  icon: ReactElement;
}

const AGENTS: AgentCardItem[] = [
  {
    id: 'coding',
    name: 'Coding Agent',
    model: 'claude-3.7-sonnet',
    statusKey: 'status.active',
    detail: 'editing agent_core.ts',
    tone: 'active',
    icon: <CodeOutlinedIcon sx={{ fontSize: 16 }} />
  },
  {
    id: 'workspace',
    name: 'Workspace Agent',
    model: 'gemini-2.5-flash',
    statusKey: 'status.idle',
    detail: 'watching 18 files',
    tone: 'idle',
    icon: <FolderOpenOutlinedIcon sx={{ fontSize: 16 }} />
  },
  {
    id: 'knowledge',
    name: 'Knowledge Agent',
    model: 'gemini-2.5-pro',
    statusKey: 'status.indexing',
    detail: '142 chunks synced',
    tone: 'warning',
    icon: <MenuBookOutlinedIcon sx={{ fontSize: 16 }} />
  },
  {
    id: 'research',
    name: 'Research Agent',
    model: 'gpt-4.1',
    statusKey: 'status.ready',
    detail: '3 briefs cached',
    tone: 'info',
    icon: <SearchOutlinedIcon sx={{ fontSize: 16 }} />
  }
];

const PROJECT_FILES = [
  { path: 'src/agent_core.ts', indent: 1 },
  { path: 'src/orchestrator.ts', indent: 1 },
  { path: 'src/utils.ts', indent: 1 },
  { path: 'agents/coding_agent.ts', indent: 1 },
  { path: 'tools/shell_exec.ts', indent: 1 },
  { path: 'tests/agent_core.spec.ts', indent: 1 }
];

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
  '  constructor(policy: ToolPolicy, memory: VectorMemory) {',
  '    this.policy = policy;',
  '    this.memory = memory;',
  '  }',
  '',
  '  async dispatch(task: AgentTask): Promise<string> {',
  '    SandboxGuard.assertWithinRoot(task.workspace);',
  '    if (this.policy.requiresApproval(task.toolName)) {',
  "      return 'awaiting_approval';",
  '    }',
  '    return this.memory.recordExecution(task.id);',
  '  }',
  '}'
];

interface ChatMessage {
  sender: string;
  time: string;
  text: string;
}

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    sender: 'Operator',
    time: '10:41:12',
    text: 'Audit SandboxGuard inside agent_core.ts and verify that shell commands trigger an approval receipt before running Playwright tests.'
  },
  {
    sender: 'Coding Agent',
    time: '10:41:18',
    text: 'I inspected src/agent_core.ts and tools/shell_exec.ts. The sandbox gate properly intercepts run_shell invocations and returns an awaiting_approval receipt before touching the child process.'
  }
];

export function AgentWorkspaceView(): ReactElement {
  const theme = useTheme();
  const { t } = useI18n();
  const { preferences, setDrawerOpen, updatePreferences } = useAppState();
  const [selectedAgent, setSelectedAgent] = useState<AgentKey>('coding');
  const [selectedFile, setSelectedFile] = useState<string>('src/agent_core.ts');
  const [approvalState, setApprovalState] = useState<'pending' | 'approved' | 'denied'>('pending');
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [draft, setDraft] = useState<string>('');

  const activeAgent = AGENTS.find((a) => a.id === selectedAgent) ?? AGENTS[0];

  const getToneColor = (tone: AgentCardItem['tone']): string => {
    if (tone === 'active') return theme.palette.status.active;
    if (tone === 'warning') return theme.palette.status.warning;
    if (tone === 'info') return theme.palette.status.info;
    return theme.palette.status.idle;
  };

  const handleSend = (): void => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    const now = new Date().toTimeString().slice(0, 8);
    setMessages((prev) => [
      ...prev,
      { sender: 'Operator', time: now, text: trimmed },
      {
        sender: activeAgent.name,
        time: now,
        text: `[Sandbox Mode] Queued instruction for ${activeAgent.name} on ${selectedFile}.`
      }
    ]);
    setDraft('');
  };

  const renderCanvasBody = (): ReactElement => {
    if (selectedAgent === 'coding') {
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
        <Typography variant="subtitle1" sx={{ mb: 1 }}>
          {activeAgent.name} — Dynamic Content Canvas
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {activeAgent.detail} · {activeAgent.model}
        </Typography>
        <Paper
          sx={{
            p: 2,
            bgcolor: 'surface.elevated',
            border: 1,
            borderColor: 'border.subtle',
            fontFamily: theme.custom.fontMono,
            fontSize: '0.78rem'
          }}
        >
          {selectedAgent === 'workspace' &&
            'Workspace Root: C:\\BavaNexus\\project_alpha (Sandboxed)\nTracked files: 18 | Guarded write operations: enabled'}
          {selectedAgent === 'knowledge' &&
            'Collection: Architecture Docs (142 chunks)\nLast indexed: BavaNexus_Architecture_v2.pdf · Cosine threshold: 0.78'}
          {selectedAgent === 'research' &&
            '# Research Brief: Multi-Agent IPC Isolation\n- Renderer isolated via contextBridge\n- Zero plaintext API keys in SQLite\n- 3 verified citations attached'}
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
        <Panel defaultSize={64} minSize={40}>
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
              <Stack direction="row" spacing={1} alignItems="center">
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
                  sx={{ fontFamily: theme.custom.fontMono, color: 'text.secondary' }}
                >
                  bavanexus-workspace / {selectedFile}
                </Typography>
              </Stack>

              <Stack direction="row" spacing={1} alignItems="center">
                <Chip
                  size="small"
                  label={`${activeAgent.name} · ${t(activeAgent.statusKey)}`}
                  sx={{
                    bgcolor: alpha(theme.palette.primary.main, 0.14),
                    color: 'primary.light',
                    fontSize: '0.72rem'
                  }}
                />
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

        <Panel defaultSize={36} minSize={25}>
          <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <Box
              sx={{
                px: 1.5,
                py: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottom: 1,
                borderColor: 'border.subtle',
                bgcolor: alpha(theme.palette.surface.elevated, 0.55)
              }}
            >
              <Typography variant="subtitle2">{t('workspace.dialogueTitle')}</Typography>
              <Typography
                variant="caption"
                sx={{ fontFamily: theme.custom.fontMono, color: 'text.secondary' }}
              >
                {activeAgent.model}
              </Typography>
            </Box>

            <Stack spacing={1.25} sx={{ flex: 1, overflow: 'auto', p: 1.5 }}>
              {messages.map((msg, idx) => (
                <Box
                  key={idx}
                  sx={{
                    p: 1.25,
                    borderRadius: `${theme.custom.radii.md}px`,
                    bgcolor: 'surface.elevated',
                    border: 1,
                    borderColor: 'border.subtle'
                  }}
                >
                  <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
                    <Typography
                      variant="caption"
                      fontWeight={700}
                      sx={{
                        color: msg.sender === 'Operator' ? 'text.secondary' : 'primary.light'
                      }}
                    >
                      {msg.sender}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{ fontFamily: theme.custom.fontMono, color: 'text.disabled' }}
                    >
                      {msg.time}
                    </Typography>
                  </Stack>
                  <Typography variant="body2" color="text.primary" sx={{ lineHeight: 1.5 }}>
                    {msg.text}
                  </Typography>
                </Box>
              ))}

              <Box
                data-testid="security-approval-card"
                sx={{
                  p: 1.5,
                  borderRadius: `${theme.custom.radii.md}px`,
                  bgcolor: alpha(theme.palette.status.warning, 0.08),
                  border: 1,
                  borderColor: alpha(theme.palette.status.warning, 0.4)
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
                  npx playwright test --reporter=list
                </Box>

                {approvalState === 'pending' ? (
                  <Stack direction="row" spacing={1}>
                    <Button
                      size="small"
                      variant="contained"
                      onClick={() => setApprovalState('approved')}
                    >
                      {t('workspace.approve')}
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      color="error"
                      onClick={() => setApprovalState('denied')}
                    >
                      {t('workspace.deny')}
                    </Button>
                  </Stack>
                ) : (
                  <Typography
                    variant="caption"
                    fontWeight={600}
                    sx={{
                      color: approvalState === 'approved' ? 'status.active' : 'status.error'
                    }}
                  >
                    {approvalState === 'approved'
                      ? t('workspace.approvedNotice')
                      : t('workspace.deniedNotice')}
                  </Typography>
                )}
              </Box>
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
              <IconButton size="small" color="primary" onClick={handleSend}>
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
              4/4
            </Typography>
          </Stack>

          <Box>
            <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ mb: 0.75, display: 'block' }}>
              {t('workspace.activeAgents')}
            </Typography>
            <Stack spacing={0.75}>
              {AGENTS.map((agent) => {
                const selected = selectedAgent === agent.id;
                const dotColor = getToneColor(agent.tone);
                return (
                  <ButtonBase
                    key={agent.id}
                    onClick={() => setSelectedAgent(agent.id)}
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
                      {agent.icon}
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
                          {t(agent.statusKey)} · {agent.detail}
                        </Typography>
                      </Stack>
                    </Box>
                  </ButtonBase>
                );
              })}
            </Stack>
          </Box>

          <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
            <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ mb: 0.75 }}>
              {t('workspace.projectFiles')}
            </Typography>
            <Stack spacing={0.25} sx={{ overflow: 'auto', flex: 1 }}>
              {PROJECT_FILES.map((file) => {
                const active = selectedFile === file.path;
                return (
                  <ButtonBase
                    key={file.path}
                    onClick={() => setSelectedFile(file.path)}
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
                      {file.path}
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
              <BottomDrawer onCollapse={() => setDrawerOpen(false)} />
            </Panel>
          </PanelGroup>
        ) : (
          mainTopSplit
        )}
      </Panel>
    </PanelGroup>
  );
}
