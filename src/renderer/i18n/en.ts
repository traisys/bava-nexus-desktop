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
  'nav.help': 'Help & Docs',
  'nav.chat': 'AI Chat',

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
  'dashboard.kpi.estimatedCostLiveMeta': 'Estimated blended cloud API spend (session)',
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
  'workspace.selectFolder': 'Open Folder',
  'workspace.emptyFolder': 'Folder is empty. Ask Coding Agent to create files here.',
  'workspace.emptyFolderTitle': 'Empty Workspace Folder',
  'workspace.emptyFolderDesc':
    'Select a provider and access mode in the chat panel on the right, then ask Coding Agent to create your project files here.',
  'workspace.saveFile': 'Save',

  // Bottom Drawer
  'drawer.powershell': 'PowerShell',
  'drawer.agentLogs': 'Agent Logs',
  'drawer.outputTests': 'Output / Tests',
  'drawer.clear': 'Clear',
  'drawer.kill': 'Kill',
  'drawer.collapse': 'Collapse',
  'drawer.expand': 'Expand Console',
  'drawer.shellPlaceholder': 'Type a PowerShell command inside this workspace and press Enter...',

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
  'knowledge.newCollection': 'New Collection',
  'knowledge.deleteCollection': 'Delete collection',
  'knowledge.collectionName': 'Collection Name',
  'knowledge.collectionDesc': 'Description (optional)',
  'knowledge.createBtn': 'Create',
  'knowledge.indexed': 'Indexed',
  'knowledge.noDocs': 'No documents indexed yet. Click Add Documents to ingest local files.',
  'knowledge.noHits': 'No matching chunks found. Enter a query and click Search.',
  'knowledge.col.document': 'Document',
  'knowledge.col.format': 'Format',
  'knowledge.col.chunks': 'Chunks',
  'knowledge.col.status': 'Status',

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
  'providers.customEndpoint': 'OpenAI-Compatible Endpoint (Ollama / LM Studio / vLLM)',
  'providers.noKeyNeeded': 'Offline simulation · no API key required',
  'providers.keySaved': 'Encrypted key saved',
  'providers.tier.sandbox': 'Sandbox',
  'providers.tier.local': 'Local / Custom',
  'providers.tier.cloud': 'Cloud API',
  'providers.routingTitle': 'Per-Agent Model Assignment',
  'providers.routingSubtitle':
    'Assign each specialized agent to Sandbox, local Ollama/LM Studio, or an enabled cloud provider. No silent paid fallbacks are allowed.',
  'providers.liveToolCallingNote':
    'Live cloud and local providers currently execute direct text reasoning (single-turn). Full live multi-step tool calling arrives in Phase 5; Sandbox Mode simulates the full tool & approval loop.',
  'providers.dialog.enable': 'Enable provider for live agent routing',
  'providers.dialog.model': 'Default Model ID',
  'providers.dialog.baseUrl': 'API Base URL',
  'providers.dialog.apiKey': 'API Key (encrypted at rest)',
  'providers.dialog.apiKeyPlaceholder': 'Paste API key to encrypt via OS safeStorage...',
  'providers.dialog.clearKey': 'Remove saved key',
  'providers.dialog.cancel': 'Cancel',
  'providers.dialog.save': 'Save Configuration',
  'providers.dialog.fetchModels': 'Load Models',
  'providers.dialog.modelsLoaded': 'Live models loaded from API',
  'providers.dialog.filterModels': 'Filter loaded models...',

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
    'Blocks relative path traversal outside the mounted workspace directory.',
  'settings.permission.strict': 'Strict (Ask Every Write)',
  'settings.permission.strictDesc':
    'Auto-approves reading files. Requires Approve / Deny before every file edit, delete, or shell command.',
  'settings.permission.autoEdit': 'Auto-Edit (Recommended)',
  'settings.permission.autoEditDesc':
    'Auto-approves reading and writing files inside the mounted folder. Still requires Approve / Deny for delete & PowerShell.',
  'settings.permission.fullAuto': 'Full Auto (In Workspace)',
  'settings.permission.fullAutoDesc':
    'Auto-approves file edits and PowerShell commands inside the mounted folder. SandboxGuard path boundary stays enforced.',

  // Help & Docs View (Phase 3.5)
  'help.title': 'Help & Docs',
  'help.subtitle': 'Frequently asked questions, agent roles, platform architecture, and project blueprint',
  'help.tab.faq': 'FAQ',
  'help.tab.agents': 'Agents & Tech',
  'help.tab.blueprint': 'Project Blueprint',

  'help.faq.searchPlaceholder': 'Search FAQ (e.g. Sandbox, Approve, API keys, RAG)...',
  'help.faq.empty': 'No FAQ entries match your search. Try another keyword or reset the category filter.',
  'help.faq.cat.all': 'All',
  'help.faq.cat.sandbox': 'Sandbox',
  'help.faq.cat.security': 'Security',
  'help.faq.cat.agents': 'Agents',
  'help.faq.cat.platform': 'Platform',

  'help.faq.q1': 'Does Sandbox Mode cost money or require API keys?',
  'help.faq.a1':
    'No. Sandbox Mode runs completely locally with zero API keys and $0.00 spend. It simulates multi-step agent runs, tool calls, and security approvals so you can explore BavaNexus safely out-of-the-box.',
  'help.faq.q2': 'Can an agent run shell commands or delete files without my permission?',
  'help.faq.a2':
    'No. Risky operations such as shell execution or destructive file edits automatically pause and display an interactive Approve / Deny security card. Nothing executes until you explicitly approve it.',
  'help.faq.q3': 'How does SandboxGuard protect my local filesystem?',
  'help.faq.a3':
    'Every file tool resolves canonical paths against the agent workspace root and rejects path traversal attempts (such as ../) outside the assigned directory.',
  'help.faq.q4': 'How do I stop an agent that is running or stuck?',
  'help.faq.a4':
    'Use the Stop / Kill control in Agent Workspace at any time. Every agent run also enforces step limits and timeouts to prevent runaway execution.',
  'help.faq.q5': 'Can multiple agents work in parallel without conflicting?',
  'help.faq.a5':
    'Yes. Agent Manager runs independent Agent Core loops concurrently, each bound to its own isolated workspace context and live telemetry log stream.',
  'help.faq.q6': 'How are API keys and local models handled in Live Mode?',
  'help.faq.a6':
    'The Model Provider Gateway supports OpenAI, Google Gemini, Anthropic Claude, NVIDIA NIM, OpenRouter, and Custom OpenAI-compatible servers (Ollama, LM Studio). API keys are encrypted via Electron safeStorage in the Main process and never saved in plaintext, with strict No Silent Paid Fallback enforcement.',
  'help.faq.q7': 'Does Local RAG send my private documents to external clouds?',
  'help.faq.a7':
    'No. The Phase 6 Knowledge & RAG pipeline runs locally in Node.js/TypeScript, indexing Markdown, TXT, PDF, and DOCX files into a local vector store with source chunk citations.',
  'help.faq.q8': 'How do I switch themes or toggle English / Czech quickly?',
  'help.faq.a8':
    'Press Alt + T to cycle across Cyber Emerald, Deep Indigo, and Titanium Slate, or press Alt + L (or use the top-right EN/CS pill) to switch languages instantaneously.',

  'help.quickRef.shortcuts': 'Keyboard Shortcuts',
  'help.quickRef.buildTitle': 'Living In-App Documentation',
  'help.quickRef.buildDesc':
    'This Help & Docs center grows incrementally with every roadmap phase — new providers, specialized tools, RAG, and orchestration guides are added as each milestone ships.',

  'help.agents.sectionTitle': 'Specialized Agent Fleet',
  'help.agents.sectionSubtitle':
    'All specialized agents share the same Agent Core execution loop and SandboxGuard security model.',
  'help.agents.status.sandboxReady': 'Sandbox Ready',
  'help.agents.status.planned': 'Planned',
  'help.agents.coding.name': 'Coding Agent',
  'help.agents.coding.role':
    'Inspects repositories, proposes structured edits, previews diffs, and runs build/test commands behind explicit approval gates.',
  'help.agents.coding.tools': 'read_file · write_file · run_shell',
  'help.agents.workspace.name': 'Workspace Agent',
  'help.agents.workspace.role':
    'Scans project trees, audits directory structure, searches files, and performs guarded workspace hygiene operations.',
  'help.agents.workspace.tools': 'list_dir · read_file · search_files',
  'help.agents.research.name': 'Research Agent',
  'help.agents.research.role':
    'Synthesizes technical briefs, compares architectural options, and generates structured Markdown specifications.',
  'help.agents.research.tools': 'read_file · summarize · write_report',
  'help.agents.knowledge.name': 'Knowledge / RAG Agent',
  'help.agents.knowledge.role':
    'Indexes local document collections into chunks and answers domain questions with exact source citations.',
  'help.agents.knowledge.tools': 'rag_index · rag_search · cite_chunks',
  'help.agents.qa.name': 'QA / Tester Agent',
  'help.agents.qa.role':
    'Executes automated unit and Playwright E2E suites, verifies acceptance criteria, and compiles UAT reports.',
  'help.agents.qa.tools': 'run_tests · verify_uat · report_diff',

  'help.tech.sectionTitle': 'Core Platform Technologies',
  'help.tech.sectionSubtitle':
    'High-level overview of the modular monolith architecture powering BavaNexus Desktop.',
  'help.tech.agentCore.title': 'Agent Core & Tool System',
  'help.tech.agentCore.desc':
    'Deterministic execution loop handling task intake, typed tool schemas, step limits, cancellation, and structured action telemetry.',
  'help.tech.sandboxGuard.title': 'SandboxGuard & Approval Gate',
  'help.tech.sandboxGuard.desc':
    'Canonical path sandboxing combined with risk-classified tool execution (read-only, write, exec) and mandatory operator approvals.',
  'help.tech.providerGateway.title': 'Model Provider Gateway',
  'help.tech.providerGateway.desc':
    'Unified routing across Sandbox Mode, OpenAI, Gemini, Claude, and local OpenAI-compatible servers with encrypted safeStorage keys.',
  'help.tech.localRag.title': 'Local Knowledge & RAG',
  'help.tech.localRag.desc':
    'In-process document ingestion, chunking, embeddings, and local semantic retrieval without requiring an external Python runtime.',
  'help.tech.orchestrator.title': 'Multi-Agent Orchestrator',
  'help.tech.orchestrator.desc':
    'Coordinated sequential and parallel pipelines with explicit JSON/Markdown artifact handoffs between specialized agents.',

  'help.blueprint.phasesTitle': 'Delivery Lifecycle (Phase 0 → Phase 8)',
  'help.blueprint.phasesSubtitle': 'Spec-Driven Development milestones tracked directly in this repository',
  'help.blueprint.group.governance': 'Governance & Plan',
  'help.blueprint.group.architecture': 'Architecture & Design',
  'help.blueprint.group.specs': 'Specs & QA Reports',
  'help.blueprint.sourceBadge': 'Source Doc · EN',

  // General AI Chat View (Phase 4.5)
  'chat.title': 'General AI Chat',
  'chat.subtitle': 'Direct multi-turn conversation powered by your configured Model Provider Gateway',
  'chat.newChat': 'New Chat',
  'chat.sessions': 'Conversations',
  'chat.deleteSession': 'Delete conversation',
  'chat.copyAll': 'Copy Full Chat',
  'chat.copyQuestion': 'Copy question',
  'chat.copyAnswer': 'Copy answer',
  'chat.copied': 'Copied',
  'chat.regenerate': 'Regenerate answer',
  'chat.clear': 'Clear',
  'chat.send': 'Send',
  'chat.thinking': 'Generating response...',
  'chat.inputPlaceholder': 'Ask anything... (Enter to send, Shift+Enter for new line)',
  'chat.enterHint': 'Enter to send · Shift+Enter for newline',
  'chat.role.user': 'You',
  'chat.role.assistant': 'BavaNexus AI',
  'chat.emptyTitle': 'Start a direct AI conversation',
  'chat.emptyDesc':
    'Choose Sandbox Mode or any enabled provider below (Gemini, OpenAI, Claude, NVIDIA NIM, OpenRouter, or local Ollama).',
  'chat.starter.1': 'Compare modular monolith vs microservices for a local-first Electron app',
  'chat.starter.2': 'Explain how Electron safeStorage protects API keys on Windows',
  'chat.starter.3': 'Draft a clean TypeScript interface for a multi-agent task queue',
  'chat.starter.4': 'Summarize best practices for local RAG document chunking',
  'chat.refreshModels': 'Fetch live models from provider API'
} as const;

export type TranslationKey = keyof typeof en;
