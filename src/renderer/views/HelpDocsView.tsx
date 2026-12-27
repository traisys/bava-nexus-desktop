import { useMemo, useState, type ReactElement } from 'react';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import ArticleOutlinedIcon from '@mui/icons-material/ArticleOutlined';
import AutoStoriesOutlinedIcon from '@mui/icons-material/AutoStoriesOutlined';
import BugReportOutlinedIcon from '@mui/icons-material/BugReportOutlined';
import CodeOutlinedIcon from '@mui/icons-material/CodeOutlined';
import ExpandMoreOutlinedIcon from '@mui/icons-material/ExpandMoreOutlined';
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined';
import HelpOutlineOutlinedIcon from '@mui/icons-material/HelpOutlineOutlined';
import HubOutlinedIcon from '@mui/icons-material/HubOutlined';
import KeyboardOutlinedIcon from '@mui/icons-material/KeyboardOutlined';
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import MemoryOutlinedIcon from '@mui/icons-material/MemoryOutlined';
import ScienceOutlinedIcon from '@mui/icons-material/ScienceOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  ButtonBase,
  Chip,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Typography
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { MarkdownViewer } from '../components/MarkdownViewer';
import {
  BLUEPRINT_DOCS,
  BLUEPRINT_PHASES,
  type BlueprintDocGroup
} from '../data/blueprintDocs';
import { useI18n } from '../i18n/I18nProvider';
import type { TranslationKey } from '../i18n/en';
import { useAppState } from '../state/AppStateProvider';

type HelpTabId = 'faq' | 'agents' | 'blueprint';
type FaqCategory = 'all' | 'sandbox' | 'security' | 'agents' | 'platform';

interface FaqItemDef {
  id: string;
  category: Exclude<FaqCategory, 'all'>;
  questionKey: TranslationKey;
  answerKey: TranslationKey;
}

interface AgentGuideDef {
  id: string;
  nameKey: TranslationKey;
  roleKey: TranslationKey;
  toolsKey: TranslationKey;
  status: 'sandboxReady' | 'planned';
  phaseTag: string;
  icon: ReactElement;
}

interface TechCardDef {
  id: string;
  titleKey: TranslationKey;
  descKey: TranslationKey;
  icon: ReactElement;
}

const FAQ_ITEMS: readonly FaqItemDef[] = [
  {
    id: 'sandbox-cost',
    category: 'sandbox',
    questionKey: 'help.faq.q1',
    answerKey: 'help.faq.a1'
  },
  {
    id: 'approval-gate',
    category: 'security',
    questionKey: 'help.faq.q2',
    answerKey: 'help.faq.a2'
  },
  {
    id: 'sandbox-guard',
    category: 'security',
    questionKey: 'help.faq.q3',
    answerKey: 'help.faq.a3'
  },
  {
    id: 'stop-agent',
    category: 'agents',
    questionKey: 'help.faq.q4',
    answerKey: 'help.faq.a4'
  },
  {
    id: 'multi-agents',
    category: 'agents',
    questionKey: 'help.faq.q5',
    answerKey: 'help.faq.a5'
  },
  {
    id: 'providers-keys',
    category: 'platform',
    questionKey: 'help.faq.q6',
    answerKey: 'help.faq.a6'
  },
  {
    id: 'local-rag',
    category: 'platform',
    questionKey: 'help.faq.q7',
    answerKey: 'help.faq.a7'
  },
  {
    id: 'themes-locales',
    category: 'platform',
    questionKey: 'help.faq.q8',
    answerKey: 'help.faq.a8'
  }
];

const AGENT_GUIDES: readonly AgentGuideDef[] = [
  {
    id: 'coding',
    nameKey: 'help.agents.coding.name',
    roleKey: 'help.agents.coding.role',
    toolsKey: 'help.agents.coding.tools',
    status: 'sandboxReady',
    phaseTag: 'Phase 3 · 5',
    icon: <CodeOutlinedIcon fontSize="small" />
  },
  {
    id: 'workspace',
    nameKey: 'help.agents.workspace.name',
    roleKey: 'help.agents.workspace.role',
    toolsKey: 'help.agents.workspace.tools',
    status: 'sandboxReady',
    phaseTag: 'Phase 3 · 5',
    icon: <FolderOutlinedIcon fontSize="small" />
  },
  {
    id: 'research',
    nameKey: 'help.agents.research.name',
    roleKey: 'help.agents.research.role',
    toolsKey: 'help.agents.research.tools',
    status: 'sandboxReady',
    phaseTag: 'Phase 3 · 5',
    icon: <ScienceOutlinedIcon fontSize="small" />
  },
  {
    id: 'knowledge',
    nameKey: 'help.agents.knowledge.name',
    roleKey: 'help.agents.knowledge.role',
    toolsKey: 'help.agents.knowledge.tools',
    status: 'sandboxReady',
    phaseTag: 'Phase 6',
    icon: <LayersOutlinedIcon fontSize="small" />
  },
  {
    id: 'qa',
    nameKey: 'help.agents.qa.name',
    roleKey: 'help.agents.qa.role',
    toolsKey: 'help.agents.qa.tools',
    status: 'planned',
    phaseTag: 'Phase 8',
    icon: <BugReportOutlinedIcon fontSize="small" />
  }
];

const TECH_CARDS: readonly TechCardDef[] = [
  {
    id: 'agent-core',
    titleKey: 'help.tech.agentCore.title',
    descKey: 'help.tech.agentCore.desc',
    icon: <MemoryOutlinedIcon fontSize="small" />
  },
  {
    id: 'sandbox-guard',
    titleKey: 'help.tech.sandboxGuard.title',
    descKey: 'help.tech.sandboxGuard.desc',
    icon: <ShieldOutlinedIcon fontSize="small" />
  },
  {
    id: 'provider-gateway',
    titleKey: 'help.tech.providerGateway.title',
    descKey: 'help.tech.providerGateway.desc',
    icon: <HubOutlinedIcon fontSize="small" />
  },
  {
    id: 'local-rag',
    titleKey: 'help.tech.localRag.title',
    descKey: 'help.tech.localRag.desc',
    icon: <LayersOutlinedIcon fontSize="small" />
  },
  {
    id: 'orchestrator',
    titleKey: 'help.tech.orchestrator.title',
    descKey: 'help.tech.orchestrator.desc',
    icon: <AccountTreeOutlinedIcon fontSize="small" />
  }
];

const DOC_GROUPS: readonly { id: BlueprintDocGroup; labelKey: TranslationKey }[] = [
  { id: 'governance', labelKey: 'help.blueprint.group.governance' },
  { id: 'architecture', labelKey: 'help.blueprint.group.architecture' },
  { id: 'specs', labelKey: 'help.blueprint.group.specs' }
];

export function HelpDocsView(): ReactElement {
  const theme = useTheme();
  const { t } = useI18n();
  const { version } = useAppState();
  const [activeTab, setActiveTab] = useState<HelpTabId>('faq');
  const [faqQuery, setFaqQuery] = useState<string>('');
  const [faqCategory, setFaqCategory] = useState<FaqCategory>('all');
  const [expandedFaq, setExpandedFaq] = useState<string | false>('sandbox-cost');
  const [selectedDocId, setSelectedDocId] = useState<string>(BLUEPRINT_DOCS[0].id);

  const filteredFaqs = useMemo(() => {
    const query = faqQuery.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      if (faqCategory !== 'all' && item.category !== faqCategory) {
        return false;
      }
      if (!query) {
        return true;
      }
      const qText = t(item.questionKey).toLowerCase();
      const aText = t(item.answerKey).toLowerCase();
      return qText.includes(query) || aText.includes(query);
    });
  }, [faqCategory, faqQuery, t]);

  const selectedDoc = useMemo(
    () => BLUEPRINT_DOCS.find((doc) => doc.id === selectedDocId) ?? BLUEPRINT_DOCS[0],
    [selectedDocId]
  );

  const tabs: { id: HelpTabId; label: string; icon: ReactElement }[] = [
    { id: 'faq', label: t('help.tab.faq'), icon: <HelpOutlineOutlinedIcon sx={{ fontSize: 16 }} /> },
    {
      id: 'agents',
      label: t('help.tab.agents'),
      icon: <AutoStoriesOutlinedIcon sx={{ fontSize: 16 }} />
    },
    {
      id: 'blueprint',
      label: t('help.tab.blueprint'),
      icon: <ArticleOutlinedIcon sx={{ fontSize: 16 }} />
    }
  ];

  const categories: { id: FaqCategory; label: string }[] = [
    { id: 'all', label: t('help.faq.cat.all') },
    { id: 'sandbox', label: t('help.faq.cat.sandbox') },
    { id: 'security', label: t('help.faq.cat.security') },
    { id: 'agents', label: t('help.faq.cat.agents') },
    { id: 'platform', label: t('help.faq.cat.platform') }
  ];

  const shortcuts = [
    { label: t('settings.shortcut.views'), keys: '1 - 8' },
    { label: t('settings.shortcut.theme'), keys: 'Alt + T' },
    { label: t('settings.shortcut.locale'), keys: 'Alt + L' },
    { label: t('settings.shortcut.drawer'), keys: 'Ctrl + `' }
  ];

  return (
    <Box
      sx={{
        flex: 1,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: `${theme.custom.layout.panelGap}px`,
        overflow: 'hidden'
      }}
    >
      {/* Header + 3-Tab Switcher */}
      <Paper
        sx={{
          px: 2.5,
          py: 2,
          border: 1,
          borderColor: 'border.subtle',
          flexShrink: 0,
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 2
        }}
      >
        <Box>
          <Typography variant="h5">{t('help.title')}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
            {t('help.subtitle')}
          </Typography>
        </Box>

        <Box
          role="tablist"
          sx={{
            display: 'flex',
            p: 0.4,
            borderRadius: `${theme.custom.radii.md}px`,
            bgcolor: 'surface.elevated',
            border: 1,
            borderColor: 'border.subtle',
            gap: 0.5
          }}
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <ButtonBase
                key={tab.id}
                role="tab"
                aria-selected={active}
                data-testid={`help-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                sx={{
                  px: 1.5,
                  py: 0.75,
                  borderRadius: `${theme.custom.radii.sm}px`,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.75,
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  color: active ? 'primary.contrastText' : 'text.secondary',
                  bgcolor: active ? 'primary.main' : 'transparent',
                  '&:hover': {
                    bgcolor: active ? 'primary.main' : alpha(theme.palette.text.primary, 0.06),
                    color: active ? 'primary.contrastText' : 'text.primary'
                  }
                }}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </ButtonBase>
            );
          })}
        </Box>
      </Paper>

      {/* TAB 1: FAQ */}
      {activeTab === 'faq' && (
        <Box
          data-testid="help-panel-faq"
          sx={{
            flex: 1,
            minHeight: 0,
            overflow: 'auto',
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', lg: '2fr 1fr' },
            gap: `${theme.custom.layout.panelGap}px`,
            alignContent: 'start'
          }}
        >
          <Paper sx={{ p: 2.5, border: 1, borderColor: 'border.subtle' }}>
            <Stack spacing={2}>
              <TextField
                size="small"
                fullWidth
                value={faqQuery}
                onChange={(event) => setFaqQuery(event.target.value)}
                placeholder={t('help.faq.searchPlaceholder')}
                inputProps={{ 'data-testid': 'help-faq-search' }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchOutlinedIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                    </InputAdornment>
                  )
                }}
              />

              <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                {categories.map((cat) => {
                  const selected = faqCategory === cat.id;
                  return (
                    <Chip
                      key={cat.id}
                      label={cat.label}
                      size="small"
                      onClick={() => setFaqCategory(cat.id)}
                      sx={{
                        fontWeight: 600,
                        bgcolor: selected
                          ? alpha(theme.palette.primary.main, 0.2)
                          : 'surface.elevated',
                        color: selected ? 'primary.light' : 'text.secondary',
                        border: 1,
                        borderColor: selected ? 'primary.main' : 'border.subtle'
                      }}
                    />
                  );
                })}
              </Stack>

              {filteredFaqs.length === 0 ? (
                <Box
                  data-testid="help-faq-empty"
                  sx={{
                    p: 3,
                    textAlign: 'center',
                    borderRadius: `${theme.custom.radii.md}px`,
                    bgcolor: 'surface.elevated',
                    border: 1,
                    borderColor: 'border.subtle'
                  }}
                >
                  <Typography variant="body2" color="text.secondary">
                    {t('help.faq.empty')}
                  </Typography>
                </Box>
              ) : (
                <Stack spacing={1}>
                  {filteredFaqs.map((item) => (
                    <Accordion
                      key={item.id}
                      expanded={expandedFaq === item.id}
                      onChange={(_, isExpanded) => setExpandedFaq(isExpanded ? item.id : false)}
                      disableGutters
                      elevation={0}
                      sx={{
                        bgcolor: 'surface.elevated',
                        border: 1,
                        borderColor:
                          expandedFaq === item.id ? 'primary.main' : 'border.subtle',
                        borderRadius: `${theme.custom.radii.md}px !important`,
                        '&::before': { display: 'none' }
                      }}
                    >
                      <AccordionSummary
                        expandIcon={<ExpandMoreOutlinedIcon sx={{ color: 'text.secondary' }} />}
                      >
                        <Typography variant="subtitle2" color="text.primary">
                          {t(item.questionKey)}
                        </Typography>
                      </AccordionSummary>
                      <AccordionDetails sx={{ pt: 0 }}>
                        <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.65 }}>
                          {t(item.answerKey)}
                        </Typography>
                      </AccordionDetails>
                    </Accordion>
                  ))}
                </Stack>
              )}
            </Stack>
          </Paper>

          {/* Right Reference Card */}
          <Stack spacing={`${theme.custom.layout.panelGap}px`}>
            <Paper sx={{ p: 2.5, border: 1, borderColor: 'border.subtle' }}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                <KeyboardOutlinedIcon sx={{ fontSize: 18, color: 'primary.main' }} />
                <Typography variant="subtitle1">{t('help.quickRef.shortcuts')}</Typography>
              </Stack>
              <Stack spacing={1}>
                {shortcuts.map((sc) => (
                  <Box
                    key={sc.keys}
                    sx={{
                      px: 1.25,
                      py: 0.9,
                      borderRadius: `${theme.custom.radii.md}px`,
                      bgcolor: 'surface.elevated',
                      border: 1,
                      borderColor: 'border.subtle',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <Typography variant="caption" color="text.secondary">
                      {sc.label}
                    </Typography>
                    <Box
                      sx={{
                        px: 0.75,
                        py: 0.2,
                        borderRadius: `${theme.custom.radii.sm}px`,
                        bgcolor: 'background.default',
                        border: 1,
                        borderColor: 'border.strong',
                        fontFamily: theme.custom.fontMono,
                        fontSize: '0.72rem',
                        color: 'primary.light'
                      }}
                    >
                      {sc.keys}
                    </Box>
                  </Box>
                ))}
              </Stack>
            </Paper>

            <Paper sx={{ p: 2.5, border: 1, borderColor: 'border.subtle' }}>
              <Typography variant="subtitle1" sx={{ mb: 1 }}>
                {t('help.quickRef.buildTitle')}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                {t('help.quickRef.buildDesc')}
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                <Chip
                  size="small"
                  label={`v${version}`}
                  sx={{
                    fontFamily: theme.custom.fontMono,
                    bgcolor: 'surface.elevated',
                    border: 1,
                    borderColor: 'border.subtle'
                  }}
                />
                <Chip
                  size="small"
                  label={t('app.sandboxMode')}
                  sx={{
                    bgcolor: alpha(theme.palette.primary.main, 0.16),
                    color: 'primary.light',
                    border: 1,
                    borderColor: alpha(theme.palette.primary.main, 0.4)
                  }}
                />
                <Chip
                  size="small"
                  label="Phase 3.5"
                  sx={{
                    fontFamily: theme.custom.fontMono,
                    bgcolor: 'surface.elevated',
                    border: 1,
                    borderColor: 'border.subtle'
                  }}
                />
              </Stack>
            </Paper>
          </Stack>
        </Box>
      )}

      {/* TAB 2: AGENTS & TECH */}
      {activeTab === 'agents' && (
        <Box
          data-testid="help-panel-agents"
          sx={{
            flex: 1,
            minHeight: 0,
            overflow: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: `${theme.custom.layout.panelGap}px`
          }}
        >
          <Paper sx={{ p: 2.5, border: 1, borderColor: 'border.subtle' }}>
            <Typography variant="subtitle1" sx={{ mb: 0.5 }}>
              {t('help.agents.sectionTitle')}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {t('help.agents.sectionSubtitle')}
            </Typography>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)', xl: 'repeat(3, 1fr)' },
                gap: 1.5
              }}
            >
              {AGENT_GUIDES.map((agent) => {
                const isReady = agent.status === 'sandboxReady';
                return (
                  <Box
                    key={agent.id}
                    sx={{
                      p: 2,
                      borderRadius: `${theme.custom.radii.panel}px`,
                      bgcolor: 'surface.elevated',
                      border: 1,
                      borderColor: 'border.subtle',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 1
                    }}
                  >
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Box
                          sx={{
                            width: 30,
                            height: 30,
                            borderRadius: `${theme.custom.radii.sm}px`,
                            bgcolor: alpha(theme.palette.primary.main, 0.14),
                            color: 'primary.light',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          {agent.icon}
                        </Box>
                        <Typography variant="subtitle2">{t(agent.nameKey)}</Typography>
                      </Stack>
                      <Chip
                        size="small"
                        label={
                          isReady
                            ? t('help.agents.status.sandboxReady')
                            : t('help.agents.status.planned')
                        }
                        sx={{
                          height: 22,
                          fontSize: '0.7rem',
                          fontWeight: 600,
                          bgcolor: isReady
                            ? alpha(theme.palette.primary.main, 0.16)
                            : alpha(theme.palette.text.secondary, 0.14),
                          color: isReady ? 'primary.light' : 'text.secondary'
                        }}
                      />
                    </Stack>

                    <Typography variant="body2" color="text.secondary">
                      {t(agent.roleKey)}
                    </Typography>

                    <Typography
                      variant="caption"
                      sx={{
                        mt: 'auto',
                        pt: 0.75,
                        borderTop: 1,
                        borderColor: 'border.subtle',
                        fontFamily: theme.custom.fontMono,
                        color: 'text.secondary'
                      }}
                    >
                      {t(agent.toolsKey)} · {agent.phaseTag}
                    </Typography>
                  </Box>
                );
              })}
            </Box>
          </Paper>

          <Paper sx={{ p: 2.5, border: 1, borderColor: 'border.subtle' }}>
            <Typography variant="subtitle1" sx={{ mb: 0.5 }}>
              {t('help.tech.sectionTitle')}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {t('help.tech.sectionSubtitle')}
            </Typography>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
                gap: 1.5
              }}
            >
              {TECH_CARDS.map((card) => (
                <Box
                  key={card.id}
                  sx={{
                    p: 2,
                    borderRadius: `${theme.custom.radii.panel}px`,
                    bgcolor: 'surface.elevated',
                    border: 1,
                    borderColor: 'border.subtle',
                    display: 'flex',
                    gap: 1.5,
                    alignItems: 'flex-start'
                  }}
                >
                  <Box
                    sx={{
                      width: 32,
                      height: 32,
                      borderRadius: `${theme.custom.radii.sm}px`,
                      bgcolor: alpha(theme.palette.primary.main, 0.14),
                      color: 'primary.light',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}
                  >
                    {card.icon}
                  </Box>
                  <Box>
                    <Typography variant="subtitle2" sx={{ mb: 0.35 }}>
                      {t(card.titleKey)}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {t(card.descKey)}
                    </Typography>
                  </Box>
                </Box>
              ))}
            </Box>
          </Paper>
        </Box>
      )}

      {/* TAB 3: PROJECT BLUEPRINT (ENGINEERING DOCS) */}
      {activeTab === 'blueprint' && (
        <Box
          data-testid="help-panel-blueprint"
          sx={{
            flex: 1,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: `${theme.custom.layout.panelGap}px`,
            overflow: 'hidden'
          }}
        >
          {/* Phase Progress Strip */}
          <Paper sx={{ px: 2, py: 1.5, border: 1, borderColor: 'border.subtle', flexShrink: 0 }}>
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              sx={{ mb: 1 }}
            >
              <Typography variant="subtitle2">{t('help.blueprint.phasesTitle')}</Typography>
              <Typography variant="caption" color="text.secondary">
                {t('help.blueprint.phasesSubtitle')}
              </Typography>
            </Stack>

            <Box
              sx={{
                display: 'flex',
                gap: 0.75,
                overflowX: 'auto',
                pb: 0.25
              }}
            >
              {BLUEPRINT_PHASES.map((phase) => {
                const isDone = phase.status === 'done';
                const isCurrent = phase.status === 'current';
                return (
                  <Box
                    key={phase.id}
                    sx={{
                      px: 1.25,
                      py: 0.75,
                      minWidth: 108,
                      borderRadius: `${theme.custom.radii.md}px`,
                      bgcolor: isCurrent
                        ? alpha(theme.palette.primary.main, 0.18)
                        : isDone
                          ? alpha(theme.palette.success.main, 0.08)
                          : 'surface.elevated',
                      border: 1,
                      borderColor: isCurrent
                        ? 'primary.main'
                        : isDone
                          ? alpha(theme.palette.success.main, 0.35)
                          : 'border.subtle',
                      flexShrink: 0
                    }}
                  >
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography
                        variant="caption"
                        sx={{
                          fontFamily: theme.custom.fontMono,
                          fontWeight: 700,
                          color: isCurrent
                            ? 'primary.light'
                            : isDone
                              ? 'success.main'
                              : 'text.secondary'
                        }}
                      >
                        {phase.code}
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{ fontFamily: theme.custom.fontMono, color: 'text.disabled', fontSize: '0.68rem' }}
                      >
                        {phase.version}
                      </Typography>
                    </Stack>
                    <Typography variant="caption" color="text.primary" noWrap display="block">
                      {phase.title}
                    </Typography>
                  </Box>
                );
              })}
            </Box>
          </Paper>

          {/* Two-Column Markdown Docs Browser */}
          <Box
            sx={{
              flex: 1,
              minHeight: 0,
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '270px 1fr' },
              gap: `${theme.custom.layout.panelGap}px`,
              overflow: 'hidden'
            }}
          >
            {/* Left Document Tree */}
            <Paper
              sx={{
                p: 1.5,
                border: 1,
                borderColor: 'border.subtle',
                overflow: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 1.5
              }}
            >
              {DOC_GROUPS.map((group) => {
                const docs = BLUEPRINT_DOCS.filter((doc) => doc.group === group.id);
                return (
                  <Box key={group.id}>
                    <Typography
                      variant="caption"
                      sx={{
                        px: 1,
                        mb: 0.5,
                        display: 'block',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                        color: 'text.secondary'
                      }}
                    >
                      {t(group.labelKey)}
                    </Typography>
                    <Stack spacing={0.4}>
                      {docs.map((doc) => {
                        const active = doc.id === selectedDoc.id;
                        return (
                          <ButtonBase
                            key={doc.id}
                            data-testid={`blueprint-doc-${doc.id}`}
                            onClick={() => setSelectedDocId(doc.id)}
                            sx={{
                              px: 1.25,
                              py: 0.85,
                              borderRadius: `${theme.custom.radii.sm}px`,
                              textAlign: 'left',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'flex-start',
                              bgcolor: active
                                ? alpha(theme.palette.primary.main, 0.16)
                                : 'transparent',
                              border: 1,
                              borderColor: active
                                ? alpha(theme.palette.primary.main, 0.45)
                                : 'transparent',
                              '&:hover': {
                                bgcolor: active
                                  ? alpha(theme.palette.primary.main, 0.2)
                                  : alpha(theme.palette.text.primary, 0.05)
                              }
                            }}
                          >
                            <Typography
                              variant="body2"
                              fontWeight={active ? 700 : 500}
                              color={active ? 'primary.light' : 'text.primary'}
                              noWrap
                              sx={{ width: '100%' }}
                            >
                              {doc.title}
                            </Typography>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              noWrap
                              sx={{
                                width: '100%',
                                fontFamily: theme.custom.fontMono,
                                fontSize: '0.7rem'
                              }}
                            >
                              {doc.path}
                            </Typography>
                          </ButtonBase>
                        );
                      })}
                    </Stack>
                  </Box>
                );
              })}
            </Paper>

            {/* Right Rendered Document */}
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
              <Box
                sx={{
                  px: 2.5,
                  py: 1.25,
                  borderBottom: 1,
                  borderColor: 'border.subtle',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 1,
                  flexShrink: 0
                }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="subtitle2" noWrap>
                    {selectedDoc.title}
                  </Typography>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ fontFamily: theme.custom.fontMono }}
                  >
                    {selectedDoc.path}
                  </Typography>
                </Box>
                <Chip
                  size="small"
                  label={t('help.blueprint.sourceBadge')}
                  sx={{
                    fontFamily: theme.custom.fontMono,
                    fontSize: '0.7rem',
                    bgcolor: 'surface.elevated',
                    border: 1,
                    borderColor: 'border.subtle',
                    flexShrink: 0
                  }}
                />
              </Box>

              <Box sx={{ flex: 1, minHeight: 0, overflow: 'auto', p: 2.5 }}>
                <MarkdownViewer content={selectedDoc.content} />
              </Box>
            </Paper>
          </Box>
        </Box>
      )}
    </Box>
  );
}
