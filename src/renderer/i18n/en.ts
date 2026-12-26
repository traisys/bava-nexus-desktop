export const en = {
  // App & Shell
  'app.name': 'BavaNexus',
  'app.subtitle': 'Modular Multi-Agent AI Platform',
  'app.sandboxMode': 'Sandbox Mode',
  'app.agentsActive': '4 Agents Active',
  'app.branch': 'main',
  'app.modelsSummary': 'Sandbox + OpenAI + Gemini + Claude',

  // Navigation (Activity Bar)
  'nav.dashboard': 'Mission Dashboard',
  'nav.workspace': 'Agent Workspace',
  'nav.orchestrator': 'Multi-Agent Orchestrator',
  'nav.knowledge': 'Knowledge & RAG',
  'nav.providers': 'Models & Providers',
  'nav.settings': 'Platform Settings',

  // Status labels
  'status.active': 'Active',
  'status.idle': 'Idle',
  'status.indexing': 'Indexing',
  'status.ready': 'Ready',
  'status.running': 'Running',
  'status.completed': 'Completed',
  'status.queued': 'Queued',
  'status.awaitingApproval': 'Awaiting Approval',
  'status.stopped': 'Stopped',
  'status.error': 'Error',

  // Dashboard View
  'dashboard.title': 'Mission Dashboard',
  'dashboard.subtitle': 'Live fleet telemetry, active agent tasks, and multi-agent templates',
  'dashboard.runPipeline': 'Run Pipeline',
  'dashboard.kpi.activeAgents': 'Active Agents',
  'dashboard.kpi.activeAgentsMeta': '1 editing · 1 indexing · 2 standby',
  'dashboard.kpi.completedTasks': 'Completed Tasks',
  'dashboard.kpi.completedTasksMeta': '+14 today · 99.2% pass rate',
  'dashboard.kpi.tokenThroughput': 'Token Throughput',
  'dashboard.kpi.tokenThroughputMeta': '42,840 tok active session',
  'dashboard.kpi.estimatedCost': 'Estimated Cost',
  'dashboard.kpi.estimatedCostMeta': 'Sandbox Mode active ($0.00 real spend)',
  'dashboard.fleetStatus': 'Agent Fleet Status',
  'dashboard.recentTasks': 'Recent Agent Tasks',
  'dashboard.templates': 'Quick-Launch Templates',
  'dashboard.templatesSubtitle': 'Pre-configured multi-agent workflows',
  'dashboard.col.agent': 'Agent',
  'dashboard.col.model': 'Model',
  'dashboard.col.tokens': 'Tokens',
  'dashboard.col.state': 'State',
  'dashboard.filter.all': 'All',
  'dashboard.filter.running': 'Running',
  'dashboard.filter.approval': 'Approval',
  'dashboard.filter.completed': 'Completed',

  // Agent Workspace View
  'workspace.sidebarTitle': 'Agents & Workspace',
  'workspace.activeAgents': 'Active Agents',
  'workspace.projectFiles': 'Project Files',
  'workspace.dialogueTitle': 'Agent Dialogue & Action Feed',
  'workspace.inputPlaceholder': 'Send instruction or @mention an agent...',
  'workspace.copy': 'Copy',
  'workspace.approvalTitle': 'Security Approval Required',
  'workspace.approvalDesc': 'Coding Agent requests permission to execute a workspace command:',
  'workspace.approve': 'Approve',
  'workspace.deny': 'Deny',
  'workspace.approvedNotice': 'Command approved by operator.',
  'workspace.deniedNotice': 'Command denied by operator.',
  'workspace.stopAgent': 'Stop / Kill',
  'workspace.runAudit': 'Run Sandbox Audit',
  'workspace.noMessages': 'Send an instruction below or click Run Sandbox Audit to start this agent.',
  'workspace.noLogs': 'No live agent logs yet. Run an agent to stream redacted telemetry.',

  // Bottom Drawer
  'drawer.powershell': 'PowerShell',
  'drawer.agentLogs': 'Agent Logs',
  'drawer.outputTests': 'Output / Tests',
  'drawer.clear': 'Clear',
  'drawer.kill': 'Kill',
  'drawer.collapse': 'Collapse',
  'drawer.expand': 'Expand Console',

  // Orchestrator View
  'orchestrator.title': 'Multi-Agent Orchestrator',
  'orchestrator.subtitle': 'Connected workflow pipeline with live stage status and artifact handoff',
  'orchestrator.runPipeline': 'Run Pipeline',
  'orchestrator.advanceStep': 'Advance Step',
  'orchestrator.reset': 'Reset',
  'orchestrator.handoff': 'handoff',
  'orchestrator.handoffPreview': 'Data Handoff Preview',
  'orchestrator.inputArtifact': 'Input Artifact',
  'orchestrator.outputArtifact': 'Output Artifact',
  'orchestrator.traceNotes': 'Execution Trace Notes',

  // Knowledge & RAG View
  'knowledge.title': 'Knowledge & RAG Management',
  'knowledge.subtitle': 'Local document collections, chunking pipeline, and citation-backed retrieval',
  'knowledge.addDocs': 'Add Documents',
  'knowledge.reindex': 'Re-index',
  'knowledge.collections': 'Knowledge Collections',
  'knowledge.searchPlaceholder': 'Semantic query across local collections...',
  'knowledge.searchBtn': 'Search',
  'knowledge.indexedDocs': 'Indexed Documents',
  'knowledge.retrievedChunks': 'Top Retrieved Chunks',

  // Models & Providers View
  'providers.title': 'Models & Providers',
  'providers.subtitle': 'Unified Model Provider Gateway with Sandbox Mode and encrypted credentials',
  'providers.sandboxBannerTitle': 'Sandbox Mode Active — Zero API Keys Required',
  'providers.sandboxBannerDesc':
    'Simulated agent execution, tool calls, and approval prompts work out-of-the-box. Add cloud or local providers below when ready.',
  'providers.testConnection': 'Test Connection',
  'providers.configure': 'Configure',
  'providers.enabled': 'Enabled',
  'providers.standby': 'Standby',
  'providers.apiKeyEncrypted': 'Stored via Electron safeStorage',
  'providers.customEndpoint': 'OpenAI-Compatible Endpoint (Ollama / LM Studio / OpenRouter)',

  // Settings View
  'settings.title': 'Platform Settings',
  'settings.subtitle': 'Desktop preferences, theme presets, localization, and execution guardrails',
  'settings.appearance': 'Appearance & Theme Presets',
  'settings.general': 'General & Localization',
  'settings.language': 'Interface Language',
  'settings.languageDesc': 'Instant bilingual UI switching (English / Čeština)',
  'settings.shortcuts': 'Keyboard Shortcuts',
  'settings.shortcut.views': 'Switch Activity Views',
  'settings.shortcut.theme': 'Cycle Color Themes',
  'settings.shortcut.locale': 'Toggle EN / CS',
  'settings.shortcut.drawer': 'Toggle Bottom Console',
  'settings.guardrails': 'Execution Guardrails & Sandbox',
  'settings.guardrail.readOnly': 'Auto-approve read-only file & vector tools',
  'settings.guardrail.readOnlyDesc':
    'Allows read_file, list_dir, and rag_query without interrupting operator flow.',
  'settings.guardrail.shell': 'Require explicit approval before shell commands',
  'settings.guardrail.shellDesc':
    'Pauses run_shell invocations and displays an interactive Security Approval Card.',
  'settings.guardrail.sandbox': 'Enforce strict workspace directory sandboxing',
  'settings.guardrail.sandboxDesc':
    'Blocks relative path traversal outside the mounted workspace directory.'
} as const;

export type TranslationKey = keyof typeof en;
