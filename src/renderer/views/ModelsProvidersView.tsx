import { useEffect, useState, type ReactElement } from 'react';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import HubOutlinedIcon from '@mui/icons-material/HubOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import TuneOutlinedIcon from '@mui/icons-material/TuneOutlined';
import {
  Alert,
  Box,
  Button,
  ButtonBase,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Switch,
  TextField,
  Typography
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import {
  PROVIDER_CATALOG,
  type AgentModelAssignment,
  type ProviderConfigView,
  type ProviderConnectionResult,
  type ProviderId
} from '@shared/providerTypes';
import { useI18n } from '../i18n/I18nProvider';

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

const DEFAULT_FALLBACK_ASSIGNMENTS: AgentModelAssignment[] = [
  { agentId: 'coding', providerId: 'sandbox', model: 'bavanexus-sandbox-v1' },
  { agentId: 'workspace', providerId: 'sandbox', model: 'bavanexus-sandbox-v1' },
  { agentId: 'knowledge', providerId: 'sandbox', model: 'bavanexus-sandbox-v1' },
  { agentId: 'research', providerId: 'sandbox', model: 'bavanexus-sandbox-v1' }
];

const AGENT_LABELS: Record<string, string> = {
  coding: 'Coding Agent',
  workspace: 'Workspace Agent',
  knowledge: 'Knowledge Agent',
  research: 'Research Agent'
};

export function ModelsProvidersView(): ReactElement {
  const theme = useTheme();
  const { t } = useI18n();

  const [configs, setConfigs] = useState<ProviderConfigView[]>(() => buildFallbackConfigs());
  const [assignments, setAssignments] = useState<AgentModelAssignment[]>(
    DEFAULT_FALLBACK_ASSIGNMENTS
  );
  const [testingId, setTestingId] = useState<ProviderId | null>(null);
  const [testResults, setTestResults] = useState<Partial<Record<ProviderId, ProviderConnectionResult>>>({});

  // Config dialog state
  const [editingProvider, setEditingProvider] = useState<ProviderConfigView | null>(null);
  const [formEnabled, setFormEnabled] = useState<boolean>(false);
  const [formModel, setFormModel] = useState<string>('');
  const [formBaseUrl, setFormBaseUrl] = useState<string>('');
  const [formApiKey, setFormApiKey] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState<boolean>(false);
  const [liveModels, setLiveModels] = useState<string[]>([]);
  const [loadingModels, setLoadingModels] = useState<boolean>(false);
  const [modelFilter, setModelFilter] = useState<string>('');

  useEffect(() => {
    let active = true;
    const api = window.bavaNexus?.providers;
    if (!api) {
      return;
    }

    void (async () => {
      try {
        const [loadedConfigs, loadedAssignments] = await Promise.all([
          api.list(),
          api.getAssignments()
        ]);
        if (active) {
          setConfigs(loadedConfigs);
          setAssignments(loadedAssignments);
        }
      } catch {
        // Keep fallback state if IPC unavailable
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const openConfigDialog = (provider: ProviderConfigView): void => {
    setEditingProvider(provider);
    setFormEnabled(provider.enabled);
    setFormModel(provider.model);
    setFormBaseUrl(provider.baseUrl);
    setFormApiKey('');
    setFormError(null);
    setLiveModels([]);
    setModelFilter('');
  };

  const closeConfigDialog = (): void => {
    setEditingProvider(null);
    setFormApiKey('');
    setFormError(null);
    setLiveModels([]);
    setModelFilter('');
  };

  const handleFetchModels = async (): Promise<void> => {
    if (!editingProvider) {
      return;
    }
    const api = window.bavaNexus?.providers;
    if (!api) {
      return;
    }
    setLoadingModels(true);
    setFormError(null);
    try {
      const models = await api.fetchModels(editingProvider.id);
      setLiveModels(models);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoadingModels(false);
    }
  };

  const handleSaveConfig = async (): Promise<void> => {
    if (!editingProvider) {
      return;
    }
    const api = window.bavaNexus?.providers;
    setSaving(true);
    setFormError(null);

    try {
      const payload = {
        providerId: editingProvider.id,
        enabled: formEnabled,
        model: formModel.trim(),
        ...(editingProvider.editableBaseUrl ? { baseUrl: formBaseUrl.trim() } : {}),
        ...(formApiKey.trim().length > 0 ? { apiKey: formApiKey.trim() } : {})
      };

      if (api) {
        const updated = await api.update(payload);
        setConfigs((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      } else {
        setConfigs((prev) =>
          prev.map((item) =>
            item.id === editingProvider.id
              ? {
                  ...item,
                  enabled: formEnabled,
                  model: formModel.trim() || item.model,
                  baseUrl: editingProvider.editableBaseUrl ? formBaseUrl.trim() : item.baseUrl,
                  hasApiKey: item.hasApiKey || formApiKey.trim().length > 0,
                  maskedKey: formApiKey.trim().length > 0 ? '••••saved' : item.maskedKey
                }
              : item
          )
        );
      }
      closeConfigDialog();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const handleClearKey = async (): Promise<void> => {
    if (!editingProvider) {
      return;
    }
    const api = window.bavaNexus?.providers;
    setSaving(true);
    setFormError(null);
    try {
      if (api) {
        const updated = await api.clearKey(editingProvider.id);
        setConfigs((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        setEditingProvider(updated);
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const handleTestConnection = async (providerId: ProviderId): Promise<void> => {
    const api = window.bavaNexus?.providers;
    setTestingId(providerId);
    try {
      if (api) {
        const result = await api.testConnection(providerId);
        setTestResults((prev) => ({ ...prev, [providerId]: result }));
      } else {
        setTestResults((prev) => ({
          ...prev,
          [providerId]: {
            providerId,
            ok: providerId === 'sandbox',
            latencyMs: 1,
            message:
              providerId === 'sandbox'
                ? 'Sandbox Mode online.'
                : 'Preview mode: Electron IPC bridge unavailable.',
            checkedAt: new Date().toISOString()
          }
        }));
      }
    } finally {
      setTestingId(null);
    }
  };

  const handleAssignmentChange = async (
    agentId: string,
    nextProviderId: ProviderId
  ): Promise<void> => {
    const targetConfig = configs.find((c) => c.id === nextProviderId);
    const nextModel = targetConfig?.model ?? 'bavanexus-sandbox-v1';
    const nextAssignment: AgentModelAssignment = {
      agentId,
      providerId: nextProviderId,
      model: nextModel
    };

    setAssignments((prev) =>
      prev.map((item) => (item.agentId === agentId ? nextAssignment : item))
    );

    const api = window.bavaNexus?.providers;
    if (api) {
      try {
        const saved = await api.setAssignment(nextAssignment);
        setAssignments((prev) => prev.map((item) => (item.agentId === agentId ? saved : item)));
      } catch {
        // Keep optimistic UI state
      }
    }
  };

  const pricingLabel = (tier: ProviderConfigView['pricingTier']): string => {
    switch (tier) {
      case 'free-sandbox':
        return t('providers.tier.sandbox');
      case 'local-or-custom':
        return t('providers.tier.local');
      case 'paid-cloud':
        return t('providers.tier.cloud');
    }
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
      <Paper sx={{ px: 2.5, py: 2, border: 1, borderColor: 'border.subtle', flexShrink: 0 }}>
        <Typography variant="h5">{t('providers.title')}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
          {t('providers.subtitle')}
        </Typography>
      </Paper>

      <Paper
        sx={{
          p: 2,
          border: 1,
          borderColor: alpha(theme.palette.primary.main, 0.45),
          bgcolor: alpha(theme.palette.primary.main, 0.08),
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          flexShrink: 0
        }}
      >
        <ShieldOutlinedIcon sx={{ color: 'primary.light', fontSize: 24 }} />
        <Box>
          <Typography variant="subtitle2" sx={{ color: 'primary.light' }}>
            {t('providers.sandboxBannerTitle')}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {t('providers.sandboxBannerDesc')}
          </Typography>
        </Box>
      </Paper>

      {/* Provider Cards Grid */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', xl: 'repeat(3, 1fr)' },
          gap: `${theme.custom.layout.panelGap}px`
        }}
      >
        {configs.map((provider) => {
          const testResult = testResults[provider.id];
          const isTesting = testingId === provider.id;
          return (
            <Paper
              key={provider.id}
              data-testid={`provider-card-${provider.id}`}
              sx={{
                p: 2.25,
                border: 1,
                borderColor: provider.enabled ? 'primary.main' : 'border.subtle',
                display: 'flex',
                flexDirection: 'column',
                gap: 1.25
              }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                <Typography variant="subtitle1" noWrap>
                  {provider.name}
                </Typography>
                <Stack direction="row" spacing={0.75} alignItems="center">
                  <Chip
                    size="small"
                    label={pricingLabel(provider.pricingTier)}
                    sx={{
                      height: 22,
                      fontSize: '0.68rem',
                      bgcolor: 'surface.elevated',
                      color: 'text.secondary',
                      border: 1,
                      borderColor: 'border.subtle'
                    }}
                  />
                  <Chip
                    size="small"
                    label={provider.enabled ? t('providers.enabled') : t('providers.standby')}
                    sx={{
                      height: 22,
                      fontSize: '0.7rem',
                      fontWeight: 600,
                      color: provider.enabled ? 'status.active' : 'text.secondary',
                      bgcolor: provider.enabled
                        ? alpha(theme.palette.status.active, 0.14)
                        : 'surface.elevated'
                    }}
                  />
                </Stack>
              </Stack>

              <Typography
                variant="caption"
                sx={{ fontFamily: theme.custom.fontMono, color: 'primary.light' }}
              >
                {provider.model}
              </Typography>

              {provider.baseUrl && (
                <Typography
                  variant="caption"
                  noWrap
                  sx={{ fontFamily: theme.custom.fontMono, color: 'text.secondary', fontSize: '0.72rem' }}
                >
                  {provider.baseUrl}
                </Typography>
              )}

              <Stack direction="row" spacing={0.75} alignItems="center">
                <LockOutlinedIcon sx={{ fontSize: 14, color: 'text.secondary' }} />
                <Typography variant="caption" color="text.secondary">
                  {provider.id === 'sandbox'
                    ? t('providers.noKeyNeeded')
                    : provider.hasApiKey && provider.maskedKey
                      ? `${t('providers.keySaved')}: ${provider.maskedKey}`
                      : provider.requiresApiKey
                        ? t('providers.apiKeyEncrypted')
                        : t('providers.customEndpoint')}
                </Typography>
              </Stack>

              {testResult && (
                <Box
                  data-testid={`provider-test-result-${provider.id}`}
                  sx={{
                    px: 1.25,
                    py: 0.75,
                    borderRadius: `${theme.custom.radii.sm}px`,
                    bgcolor: testResult.ok
                      ? alpha(theme.palette.success.main, 0.1)
                      : alpha(theme.palette.error.main, 0.1),
                    border: 1,
                    borderColor: testResult.ok
                      ? alpha(theme.palette.success.main, 0.35)
                      : alpha(theme.palette.error.main, 0.35),
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.75
                  }}
                >
                  {testResult.ok ? (
                    <CheckCircleOutlineRoundedIcon sx={{ fontSize: 16, color: 'success.main' }} />
                  ) : (
                    <ErrorOutlineRoundedIcon sx={{ fontSize: 16, color: 'error.main' }} />
                  )}
                  <Typography variant="caption" color="text.primary" sx={{ lineHeight: 1.35 }}>
                    {testResult.message} ({testResult.latencyMs}ms)
                  </Typography>
                </Box>
              )}

              <Stack direction="row" spacing={1} sx={{ mt: 'auto', pt: 0.5 }}>
                <Button
                  size="small"
                  variant="outlined"
                  data-testid={`provider-test-${provider.id}`}
                  disabled={isTesting}
                  onClick={() => void handleTestConnection(provider.id)}
                  startIcon={isTesting ? <CircularProgress size={12} /> : undefined}
                  sx={{ borderColor: 'border.subtle' }}
                >
                  {t('providers.testConnection')}
                </Button>
                <Button
                  size="small"
                  variant="contained"
                  data-testid={`provider-config-${provider.id}`}
                  disabled={provider.id === 'sandbox'}
                  startIcon={<TuneOutlinedIcon sx={{ fontSize: 15 }} />}
                  onClick={() => openConfigDialog(provider)}
                >
                  {t('providers.configure')}
                </Button>
              </Stack>
            </Paper>
          );
        })}
      </Box>

      {/* Per-Agent Model Routing */}
      <Paper
        data-testid="agent-model-assignments"
        sx={{ p: 2.5, border: 1, borderColor: 'border.subtle', flexShrink: 0 }}
      >
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
          <HubOutlinedIcon sx={{ fontSize: 18, color: 'primary.main' }} />
          <Typography variant="subtitle1">{t('providers.routingTitle')}</Typography>
        </Stack>
        <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1.5 }}>
          {t('providers.routingSubtitle')}
        </Typography>

        <Alert
          severity="info"
          variant="outlined"
          sx={{
            mb: 2,
            borderColor: 'border.strong',
            bgcolor: 'surface.elevated',
            color: 'text.secondary',
            '& .MuiAlert-icon': { color: 'primary.light' }
          }}
        >
          {t('providers.liveToolCallingNote')}
        </Alert>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
            gap: 1.5
          }}
        >
          {assignments.map((assignment) => (
            <Box
              key={assignment.agentId}
              sx={{
                p: 1.5,
                borderRadius: `${theme.custom.radii.md}px`,
                bgcolor: 'surface.elevated',
                border: 1,
                borderColor: 'border.subtle',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 1.5
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="subtitle2" noWrap>
                  {AGENT_LABELS[assignment.agentId] ?? assignment.agentId}
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  noWrap
                  sx={{ fontFamily: theme.custom.fontMono }}
                >
                  {assignment.model}
                </Typography>
              </Box>

              <Select
                size="small"
                value={assignment.providerId}
                inputProps={{ 'data-testid': `agent-provider-select-${assignment.agentId}` }}
                onChange={(event) =>
                  void handleAssignmentChange(
                    assignment.agentId,
                    event.target.value as ProviderId
                  )
                }
                sx={{ minWidth: 185, fontSize: '0.82rem' }}
              >
                {configs.map((cfg) => (
                  <MenuItem key={cfg.id} value={cfg.id}>
                    {cfg.name}
                  </MenuItem>
                ))}
              </Select>
            </Box>
          ))}
        </Box>
      </Paper>

      {/* Provider Configuration Dialog */}
      <Dialog
        open={Boolean(editingProvider)}
        onClose={closeConfigDialog}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            bgcolor: 'background.paper',
            border: 1,
            borderColor: 'border.strong',
            borderRadius: `${theme.custom.radii.panel}px`
          }
        }}
      >
        {editingProvider && (
          <>
            <DialogTitle>{editingProvider.name}</DialogTitle>
            <DialogContent>
              <Stack spacing={2} sx={{ pt: 1 }}>
                {formError && <Alert severity="error">{formError}</Alert>}

                <FormControlLabel
                  control={
                    <Switch
                      checked={formEnabled}
                      onChange={(_, checked) => setFormEnabled(checked)}
                      color="primary"
                      inputProps={{ 'aria-label': t('providers.dialog.enable') }}
                    />
                  }
                  label={t('providers.dialog.enable')}
                />

                <Box>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <TextField
                      size="small"
                      fullWidth
                      label={t('providers.dialog.model')}
                      value={formModel}
                      onChange={(event) => setFormModel(event.target.value)}
                      inputProps={{ 'data-testid': 'provider-dialog-model' }}
                    />
                    <Button
                      size="small"
                      variant="outlined"
                      data-testid="provider-dialog-fetch-models"
                      disabled={loadingModels}
                      onClick={() => void handleFetchModels()}
                      startIcon={
                        loadingModels ? (
                          <CircularProgress size={12} />
                        ) : (
                          <RefreshRoundedIcon fontSize="small" />
                        )
                      }
                      sx={{ flexShrink: 0, height: 40, borderColor: 'border.subtle' }}
                    >
                      {t('providers.dialog.fetchModels')}
                    </Button>
                  </Stack>

                  {liveModels.length > 8 && (
                    <TextField
                      size="small"
                      fullWidth
                      value={modelFilter}
                      onChange={(event) => setModelFilter(event.target.value)}
                      placeholder={t('providers.dialog.filterModels')}
                      sx={{ mt: 1 }}
                    />
                  )}

                  {liveModels.length > 0 && (
                    <Typography
                      variant="caption"
                      color="primary.light"
                      display="block"
                      sx={{ mt: 0.75 }}
                    >
                      {t('providers.dialog.modelsLoaded')}: {liveModels.length}
                    </Typography>
                  )}

                  <Box
                    sx={{
                      mt: 1,
                      maxHeight: 190,
                      overflowY: 'auto',
                      borderRadius: `${theme.custom.radii.md}px`,
                      border: 1,
                      borderColor: 'border.subtle',
                      bgcolor: 'background.default',
                      p: 0.5,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 0.35
                    }}
                  >
                    {(liveModels.length > 0 ? liveModels : editingProvider.availableModels)
                      .filter(
                        (m) =>
                          !modelFilter.trim() ||
                          m.toLowerCase().includes(modelFilter.trim().toLowerCase())
                      )
                      .slice(0, 100)
                      .map((preset) => {
                        const selected = formModel === preset;
                        return (
                          <ButtonBase
                            key={preset}
                            onClick={() => setFormModel(preset)}
                            sx={{
                              width: '100%',
                              px: 1.25,
                              py: 0.65,
                              borderRadius: `${theme.custom.radii.sm}px`,
                              justifyContent: 'space-between',
                              textAlign: 'left',
                              fontFamily: theme.custom.fontMono,
                              fontSize: '0.76rem',
                              color: selected ? 'primary.light' : 'text.primary',
                              bgcolor: selected
                                ? alpha(theme.palette.primary.main, 0.16)
                                : 'transparent',
                              '&:hover': {
                                bgcolor: selected
                                  ? alpha(theme.palette.primary.main, 0.22)
                                  : alpha(theme.palette.text.primary, 0.06)
                              }
                            }}
                          >
                            <span>{preset}</span>
                            {selected && (
                              <CheckCircleOutlineRoundedIcon
                                sx={{ fontSize: 15, color: 'primary.light' }}
                              />
                            )}
                          </ButtonBase>
                        );
                      })}
                  </Box>
                </Box>

                {editingProvider.editableBaseUrl && (
                  <TextField
                    size="small"
                    fullWidth
                    label={t('providers.dialog.baseUrl')}
                    value={formBaseUrl}
                    onChange={(event) => setFormBaseUrl(event.target.value)}
                    inputProps={{ 'data-testid': 'provider-dialog-baseurl' }}
                  />
                )}

                <Box>
                  <TextField
                    size="small"
                    fullWidth
                    type="password"
                    label={t('providers.dialog.apiKey')}
                    placeholder={
                      editingProvider.hasApiKey
                        ? `${t('providers.keySaved')}: ${editingProvider.maskedKey ?? '••••'}`
                        : t('providers.dialog.apiKeyPlaceholder')
                    }
                    value={formApiKey}
                    onChange={(event) => {
                      const val = event.target.value;
                      setFormApiKey(val);
                      if (val.trim().length > 0 && !formEnabled) {
                        setFormEnabled(true);
                      }
                    }}
                    inputProps={{ 'data-testid': 'provider-dialog-apikey' }}
                    helperText={t('providers.apiKeyEncrypted')}
                  />
                  {editingProvider.hasApiKey && (
                    <Button
                      size="small"
                      color="error"
                      startIcon={<DeleteOutlineOutlinedIcon fontSize="small" />}
                      onClick={() => void handleClearKey()}
                      disabled={saving}
                      sx={{ mt: 0.75 }}
                    >
                      {t('providers.dialog.clearKey')}
                    </Button>
                  )}
                </Box>
              </Stack>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2 }}>
              <Button onClick={closeConfigDialog} disabled={saving}>
                {t('providers.dialog.cancel')}
              </Button>
              <Button
                variant="contained"
                data-testid="provider-dialog-save"
                onClick={() => void handleSaveConfig()}
                disabled={saving || formModel.trim().length === 0}
              >
                {t('providers.dialog.save')}
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  );
}
