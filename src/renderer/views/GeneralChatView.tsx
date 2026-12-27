import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactElement } from 'react';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import ForumOutlinedIcon from '@mui/icons-material/ForumOutlined';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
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
  TextField,
  Tooltip,
  Typography
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import type { ChatMessage, ChatSession } from '@shared/chatTypes';
import {
  PROVIDER_CATALOG,
  type ProviderConfigView,
  type ProviderId
} from '@shared/providerTypes';
import { MarkdownViewer } from '../components/MarkdownViewer';
import { useI18n } from '../i18n/I18nProvider';
import type { TranslationKey } from '../i18n/en';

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

function formatTranscriptMarkdown(title: string, messages: ChatMessage[]): string {
  const header = `# ${title}\n\n`;
  const body = messages
    .map((msg) => {
      const heading =
        msg.role === 'user'
          ? '## User'
          : `## Assistant (${msg.providerId} / ${msg.model})`;
      return `${heading}\n\n${msg.content}`;
    })
    .join('\n\n---\n\n');
  return `${header}${body}\n`;
}

async function copyTextToClipboard(text: string): Promise<void> {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
}

const STARTER_PROMPT_KEYS: readonly TranslationKey[] = [
  'chat.starter.1',
  'chat.starter.2',
  'chat.starter.3',
  'chat.starter.4'
];

export function GeneralChatView(): ReactElement {
  const theme = useTheme();
  const { t } = useI18n();

  const [providers, setProviders] = useState<ProviderConfigView[]>(() => buildFallbackConfigs());
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [selectedProviderId, setSelectedProviderId] = useState<ProviderId>('sandbox');
  const [selectedModel, setSelectedModel] = useState<string>('bavanexus-sandbox-v1');
  const [draft, setDraft] = useState<string>('');
  const [sending, setSending] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [liveModelMap, setLiveModelMap] = useState<Partial<Record<ProviderId, string[]>>>({});
  const [loadingModels, setLoadingModels] = useState<boolean>(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const activeProviderConfig = useMemo(
    () => providers.find((p) => p.id === selectedProviderId) ?? providers[0],
    [providers, selectedProviderId]
  );

  const modelChoices = useMemo(() => {
    const set = new Set<string>();
    if (selectedModel) {
      set.add(selectedModel);
    }
    if (activeProviderConfig?.model) {
      set.add(activeProviderConfig.model);
    }
    for (const m of liveModelMap[selectedProviderId] ?? []) {
      set.add(m);
    }
    for (const m of activeProviderConfig?.availableModels ?? []) {
      set.add(m);
    }
    return Array.from(set);
  }, [activeProviderConfig, liveModelMap, selectedModel, selectedProviderId]);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) ?? sessions[0] ?? null,
    [sessions, activeSessionId]
  );

  useEffect(() => {
    let mounted = true;
    const api = window.bavaNexus;
    if (!api) {
      const localSession: ChatSession = {
        id: 'preview-session',
        title: 'New Chat',
        providerId: 'sandbox',
        model: 'bavanexus-sandbox-v1',
        updatedAt: new Date().toISOString(),
        messageCount: 0
      };
      setSessions([localSession]);
      setActiveSessionId(localSession.id);
      return;
    }

    void (async () => {
      try {
        const [loadedProviders, loadedSessions] = await Promise.all([
          api.providers.list(),
          api.chat.listSessions()
        ]);
        if (!mounted) {
          return;
        }
        setProviders(loadedProviders);
        setSessions(loadedSessions);
        if (loadedSessions.length > 0) {
          const first = loadedSessions[0];
          setActiveSessionId(first.id);
          setSelectedProviderId(first.providerId);
          setSelectedModel(first.model);
          const loadedMessages = await api.chat.getMessages(first.id);
          if (mounted) {
            setMessages(loadedMessages);
          }
        }
      } catch (err) {
        if (mounted) {
          setErrorMsg(err instanceof Error ? err.message : String(err));
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sending]);

  const flashCopied = (key: string): void => {
    setCopiedId(key);
    setTimeout(() => {
      setCopiedId((prev) => (prev === key ? null : prev));
    }, 1500);
  };

  const handleSelectSession = async (session: ChatSession): Promise<void> => {
    setActiveSessionId(session.id);
    setSelectedProviderId(session.providerId);
    setSelectedModel(session.model);
    setErrorMsg(null);
    const api = window.bavaNexus?.chat;
    if (api) {
      const loaded = await api.getMessages(session.id);
      setMessages(loaded);
    }
  };

  const handleNewChat = async (): Promise<void> => {
    setErrorMsg(null);
    const api = window.bavaNexus?.chat;
    if (api) {
      const created = await api.createSession(selectedProviderId, selectedModel);
      setSessions((prev) => [created, ...prev]);
      setActiveSessionId(created.id);
      setMessages([]);
    }
  };

  const handleDeleteSession = async (sessionId: string): Promise<void> => {
    const api = window.bavaNexus?.chat;
    if (!api) {
      return;
    }
    await api.deleteSession(sessionId);
    const refreshed = await api.listSessions();
    setSessions(refreshed);
    if (refreshed.length > 0) {
      await handleSelectSession(refreshed[0]);
    } else {
      setActiveSessionId('');
      setMessages([]);
    }
  };

  const handleClearChat = async (): Promise<void> => {
    if (!activeSessionId) {
      return;
    }
    setErrorMsg(null);
    const api = window.bavaNexus?.chat;
    if (api) {
      const res = await api.clearSession(activeSessionId);
      setMessages(res.messages);
      setSessions((prev) => prev.map((s) => (s.id === res.session.id ? res.session : s)));
    } else {
      setMessages([]);
    }
  };

  const handleProviderChange = (nextProviderId: ProviderId): void => {
    setSelectedProviderId(nextProviderId);
    const cfg = providers.find((p) => p.id === nextProviderId);
    if (cfg) {
      setSelectedModel(cfg.model);
    }
    setErrorMsg(null);
  };

  const handleRefreshChatModels = async (): Promise<void> => {
    const api = window.bavaNexus?.providers;
    if (!api || selectedProviderId === 'sandbox') {
      return;
    }
    setLoadingModels(true);
    setErrorMsg(null);
    try {
      const fetched = await api.fetchModels(selectedProviderId);
      setLiveModelMap((prev) => ({ ...prev, [selectedProviderId]: fetched }));
      if (fetched.length > 0 && !fetched.includes(selectedModel)) {
        setSelectedModel(fetched[0]);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setLoadingModels(false);
    }
  };

  const handleSend = async (overrideText?: string): Promise<void> => {
    const text = (overrideText ?? draft).trim();
    if (!text || !activeSessionId || sending) {
      return;
    }

    setSending(true);
    setErrorMsg(null);
    setDraft('');

    const api = window.bavaNexus?.chat;
    try {
      if (api) {
        const res = await api.sendMessage({
          sessionId: activeSessionId,
          content: text,
          providerId: selectedProviderId,
          model: selectedModel
        });
        setMessages(res.messages);
        setSessions((prev) => {
          const rest = prev.filter((s) => s.id !== res.session.id);
          return [res.session, ...rest];
        });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
      // Refresh messages so the saved user prompt remains visible even if provider errored
      if (api) {
        const refreshed = await api.getMessages(activeSessionId);
        setMessages(refreshed);
      }
    } finally {
      setSending(false);
    }
  };

  const handleRegenerate = async (): Promise<void> => {
    if (!activeSessionId || sending || messages.length === 0) {
      return;
    }
    setSending(true);
    setErrorMsg(null);
    const api = window.bavaNexus?.chat;
    try {
      if (api) {
        const res = await api.regenerateLast({
          sessionId: activeSessionId,
          providerId: selectedProviderId,
          model: selectedModel
        });
        setMessages(res.messages);
        setSessions((prev) => prev.map((s) => (s.id === res.session.id ? res.session : s)));
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setSending(false);
    }
  };

  const handleCopyMessage = async (msg: ChatMessage): Promise<void> => {
    await copyTextToClipboard(msg.content);
    flashCopied(msg.id);
  };

  const handleCopyFullChat = async (): Promise<void> => {
    if (messages.length === 0) {
      return;
    }
    const transcript = formatTranscriptMarkdown(activeSession?.title ?? 'BavaNexus Chat', messages);
    await copyTextToClipboard(transcript);
    flashCopied('full-chat');
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void handleSend();
    }
  };

  const lastAssistantId = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === 'assistant') {
        return messages[i].id;
      }
    }
    return null;
  }, [messages]);

  return (
    <Box
      sx={{
        flex: 1,
        minHeight: 0,
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '250px 1fr' },
        gap: `${theme.custom.layout.panelGap}px`,
        overflow: 'hidden'
      }}
    >
      {/* Left Sessions Sidebar */}
      <Paper
        sx={{
          p: 1.5,
          border: 1,
          borderColor: 'border.subtle',
          display: 'flex',
          flexDirection: 'column',
          gap: 1.25,
          minHeight: 0,
          overflow: 'hidden'
        }}
      >
        <Button
          variant="contained"
          size="small"
          fullWidth
          data-testid="chat-new-session"
          startIcon={<AddRoundedIcon />}
          onClick={() => void handleNewChat()}
        >
          {t('chat.newChat')}
        </Button>

        <Typography
          variant="caption"
          sx={{
            px: 0.75,
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            color: 'text.secondary'
          }}
        >
          {t('chat.sessions')}
        </Typography>

        <Stack spacing={0.5} sx={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
          {sessions.map((session) => {
            const selected = session.id === activeSessionId;
            return (
              <Box
                key={session.id}
                data-testid={`chat-session-${session.id}`}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.5,
                  borderRadius: `${theme.custom.radii.sm}px`,
                  bgcolor: selected ? alpha(theme.palette.primary.main, 0.16) : 'transparent',
                  border: 1,
                  borderColor: selected
                    ? alpha(theme.palette.primary.main, 0.45)
                    : 'transparent',
                  '&:hover': {
                    bgcolor: selected
                      ? alpha(theme.palette.primary.main, 0.2)
                      : alpha(theme.palette.text.primary, 0.05)
                  }
                }}
              >
                <ButtonBase
                  onClick={() => void handleSelectSession(session)}
                  sx={{
                    flex: 1,
                    minWidth: 0,
                    px: 1.25,
                    py: 0.9,
                    textAlign: 'left',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start'
                  }}
                >
                  <Typography
                    variant="body2"
                    fontWeight={selected ? 700 : 500}
                    color={selected ? 'primary.light' : 'text.primary'}
                    noWrap
                    sx={{ width: '100%' }}
                  >
                    {session.title}
                  </Typography>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    noWrap
                    sx={{ fontFamily: theme.custom.fontMono, fontSize: '0.68rem', width: '100%' }}
                  >
                    {session.providerId} · {session.messageCount}
                  </Typography>
                </ButtonBase>

                {sessions.length > 1 && (
                  <Tooltip title={t('chat.deleteSession')}>
                    <IconButton
                      size="small"
                      aria-label={t('chat.deleteSession')}
                      onClick={() => void handleDeleteSession(session.id)}
                      sx={{ mr: 0.5, color: 'text.secondary' }}
                    >
                      <DeleteOutlineOutlinedIcon sx={{ fontSize: 15 }} />
                    </IconButton>
                  </Tooltip>
                )}
              </Box>
            );
          })}
        </Stack>
      </Paper>

      {/* Main Chat Panel */}
      <Paper
        sx={{
          border: 1,
          borderColor: 'border.subtle',
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0,
          overflow: 'hidden'
        }}
      >
        {/* Top Chat Header */}
        <Box
          sx={{
            px: 2.5,
            py: 1.5,
            borderBottom: 1,
            borderColor: 'border.subtle',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 1.5,
            flexShrink: 0
          }}
        >
          <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}>
            <ForumOutlinedIcon sx={{ fontSize: 20, color: 'primary.main' }} />
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle1" noWrap>
                {activeSession?.title ?? t('chat.title')}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap display="block">
                {t('chat.subtitle')}
              </Typography>
            </Box>
          </Stack>

          <Stack direction="row" spacing={1} flexShrink={0}>
            <Button
              size="small"
              variant="outlined"
              data-testid="chat-copy-all"
              disabled={messages.length === 0}
              onClick={() => void handleCopyFullChat()}
              startIcon={
                copiedId === 'full-chat' ? (
                  <CheckRoundedIcon sx={{ fontSize: 15 }} />
                ) : (
                  <ContentCopyOutlinedIcon sx={{ fontSize: 15 }} />
                )
              }
              sx={{ borderColor: 'border.subtle' }}
            >
              {copiedId === 'full-chat' ? t('chat.copied') : t('chat.copyAll')}
            </Button>
            <Button
              size="small"
              variant="outlined"
              data-testid="chat-clear-btn"
              disabled={messages.length === 0 || sending}
              onClick={() => void handleClearChat()}
              startIcon={<RestartAltRoundedIcon sx={{ fontSize: 15 }} />}
              sx={{ borderColor: 'border.subtle' }}
            >
              {t('chat.clear')}
            </Button>
          </Stack>
        </Box>

        {/* Messages Feed */}
        <Box
          ref={scrollRef}
          data-testid="chat-messages-feed"
          sx={{
            flex: 1,
            minHeight: 0,
            overflow: 'auto',
            p: 2.5,
            display: 'flex',
            flexDirection: 'column',
            gap: 2
          }}
        >
          {messages.length === 0 ? (
            <Box
              data-testid="chat-empty-state"
              sx={{
                my: 'auto',
                mx: 'auto',
                maxWidth: 640,
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 2
              }}
            >
              <Box
                sx={{
                  width: 46,
                  height: 46,
                  borderRadius: '50%',
                  bgcolor: alpha(theme.palette.primary.main, 0.14),
                  color: 'primary.light',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <AutoAwesomeOutlinedIcon />
              </Box>
              <Box>
                <Typography variant="h6">{t('chat.emptyTitle')}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  {t('chat.emptyDesc')}
                </Typography>
              </Box>

              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                  gap: 1,
                  width: '100%'
                }}
              >
                {STARTER_PROMPT_KEYS.map((key, idx) => (
                  <ButtonBase
                    key={key}
                    data-testid={`chat-starter-${idx}`}
                    onClick={() => void handleSend(t(key))}
                    sx={{
                      p: 1.5,
                      textAlign: 'left',
                      borderRadius: `${theme.custom.radii.md}px`,
                      bgcolor: 'surface.elevated',
                      border: 1,
                      borderColor: 'border.subtle',
                      '&:hover': {
                        borderColor: 'primary.main',
                        bgcolor: alpha(theme.palette.primary.main, 0.08)
                      }
                    }}
                  >
                    <Typography variant="caption" color="text.primary" sx={{ lineHeight: 1.45 }}>
                      {t(key)}
                    </Typography>
                  </ButtonBase>
                ))}
              </Box>
            </Box>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              const isLastAssistant = !isUser && msg.id === lastAssistantId;
              const isCopied = copiedId === msg.id;

              return (
                <Box
                  key={msg.id}
                  data-testid={`chat-msg-${msg.role}`}
                  sx={{
                    alignSelf: isUser ? 'flex-end' : 'stretch',
                    maxWidth: isUser ? '80%' : '100%',
                    p: 2,
                    borderRadius: `${theme.custom.radii.panel}px`,
                    bgcolor: isUser
                      ? alpha(theme.palette.primary.main, 0.14)
                      : 'surface.elevated',
                    border: 1,
                    borderColor: isUser
                      ? alpha(theme.palette.primary.main, 0.4)
                      : 'border.subtle',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 1
                  }}
                >
                  <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography variant="caption" fontWeight={700} color="text.primary">
                        {isUser ? t('chat.role.user') : t('chat.role.assistant')}
                      </Typography>
                      {!isUser && (
                        <Chip
                          size="small"
                          label={`${msg.providerId} / ${msg.model}`}
                          sx={{
                            height: 20,
                            fontSize: '0.68rem',
                            fontFamily: theme.custom.fontMono,
                            bgcolor: 'background.default',
                            border: 1,
                            borderColor: 'border.subtle'
                          }}
                        />
                      )}
                      {!isUser && msg.tokensUsed > 0 && (
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ fontFamily: theme.custom.fontMono, fontSize: '0.68rem' }}
                        >
                          {msg.tokensUsed} tok
                        </Typography>
                      )}
                    </Stack>

                    <Stack direction="row" spacing={0.5} alignItems="center">
                      <Tooltip
                        title={
                          isCopied
                            ? t('chat.copied')
                            : isUser
                              ? t('chat.copyQuestion')
                              : t('chat.copyAnswer')
                        }
                      >
                        <IconButton
                          size="small"
                          data-testid={`chat-copy-msg-${msg.role}`}
                          onClick={() => void handleCopyMessage(msg)}
                          sx={{ color: isCopied ? 'primary.light' : 'text.secondary' }}
                        >
                          {isCopied ? (
                            <CheckRoundedIcon sx={{ fontSize: 15 }} />
                          ) : (
                            <ContentCopyOutlinedIcon sx={{ fontSize: 15 }} />
                          )}
                        </IconButton>
                      </Tooltip>

                      {isLastAssistant && (
                        <Tooltip title={t('chat.regenerate')}>
                          <IconButton
                            size="small"
                            data-testid="chat-regenerate-btn"
                            disabled={sending}
                            onClick={() => void handleRegenerate()}
                            sx={{ color: 'text.secondary' }}
                          >
                            <RefreshRoundedIcon sx={{ fontSize: 16 }} />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Stack>
                  </Stack>

                  {isUser ? (
                    <Typography
                      variant="body2"
                      color="text.primary"
                      sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}
                    >
                      {msg.content}
                    </Typography>
                  ) : (
                    <MarkdownViewer content={msg.content} />
                  )}
                </Box>
              );
            })
          )}

          {sending && (
            <Stack direction="row" spacing={1} alignItems="center" sx={{ px: 1 }}>
              <CircularProgress size={16} />
              <Typography variant="caption" color="text.secondary">
                {t('chat.thinking')}
              </Typography>
            </Stack>
          )}

          {errorMsg && (
            <Alert severity="error" onClose={() => setErrorMsg(null)}>
              {errorMsg}
            </Alert>
          )}
        </Box>

        {/* Bottom Composer + Provider / Model Switcher */}
        <Box
          sx={{
            p: 2,
            borderTop: 1,
            borderColor: 'border.subtle',
            bgcolor: 'surface.elevated',
            display: 'flex',
            flexDirection: 'column',
            gap: 1.25,
            flexShrink: 0
          }}
        >
          <Stack direction="row" spacing={1.25} alignItems="flex-end">
            <TextField
              fullWidth
              multiline
              maxRows={5}
              size="small"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t('chat.inputPlaceholder')}
              disabled={sending}
              inputProps={{ 'data-testid': 'chat-input' }}
            />
            <Button
              variant="contained"
              data-testid="chat-send-btn"
              disabled={sending || draft.trim().length === 0}
              onClick={() => void handleSend()}
              endIcon={<SendRoundedIcon sx={{ fontSize: 16 }} />}
              sx={{ height: 40, px: 2.25, flexShrink: 0 }}
            >
              {t('chat.send')}
            </Button>
          </Stack>

          <Stack
            direction="row"
            spacing={1.25}
            alignItems="center"
            justifyContent="space-between"
            flexWrap="wrap"
            useFlexGap
          >
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
              <Select
                size="small"
                value={selectedProviderId}
                inputProps={{ 'data-testid': 'chat-provider-select' }}
                onChange={(event) => handleProviderChange(event.target.value as ProviderId)}
                sx={{ minWidth: 180, fontSize: '0.78rem', height: 32 }}
              >
                {providers.map((prov) => (
                  <MenuItem key={prov.id} value={prov.id}>
                    {prov.name}
                    {prov.id !== 'sandbox' && !prov.enabled ? ` (${t('providers.standby')})` : ''}
                  </MenuItem>
                ))}
              </Select>

              <Select
                size="small"
                value={selectedModel}
                inputProps={{ 'data-testid': 'chat-model-select' }}
                onChange={(event) => setSelectedModel(event.target.value)}
                sx={{
                  minWidth: 210,
                  fontSize: '0.76rem',
                  fontFamily: theme.custom.fontMono,
                  height: 32
                }}
              >
                {modelChoices.map((modelName) => (
                  <MenuItem
                    key={modelName}
                    value={modelName}
                    sx={{ fontFamily: theme.custom.fontMono, fontSize: '0.76rem' }}
                  >
                    {modelName}
                  </MenuItem>
                ))}
              </Select>

              {selectedProviderId !== 'sandbox' && (
                <Tooltip title={t('chat.refreshModels')}>
                  <span>
                    <IconButton
                      size="small"
                      data-testid="chat-refresh-models"
                      disabled={loadingModels}
                      onClick={() => void handleRefreshChatModels()}
                      sx={{
                        border: 1,
                        borderColor: 'border.subtle',
                        borderRadius: `${theme.custom.radii.sm}px`,
                        width: 32,
                        height: 32
                      }}
                    >
                      {loadingModels ? (
                        <CircularProgress size={14} />
                      ) : (
                        <RefreshRoundedIcon sx={{ fontSize: 16 }} />
                      )}
                    </IconButton>
                  </span>
                </Tooltip>
              )}
            </Stack>

            <Typography variant="caption" color="text.secondary">
              {t('chat.enterHint')}
            </Typography>
          </Stack>
        </Box>
      </Paper>
    </Box>
  );
}
