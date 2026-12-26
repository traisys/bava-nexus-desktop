import type { TranslationKey } from './en';

export const cs: Record<TranslationKey, string> = {
  // App & Shell
  'app.name': 'BavaNexus',
  'app.subtitle': 'Modulární multi-agentní AI platforma',
  'app.sandboxMode': 'Sandbox režim',
  'app.agentsActive': '4 aktivní agenti',
  'app.branch': 'main',
  'app.modelsSummary': 'Sandbox + OpenAI + Gemini + Claude',

  // Navigation (Activity Bar)
  'nav.dashboard': 'Přehled misí',
  'nav.workspace': 'Pracovní prostor agentů',
  'nav.orchestrator': 'Multi-agentní orchestrátor',
  'nav.knowledge': 'Znalosti a RAG',
  'nav.providers': 'Modely a poskytovatelé',
  'nav.settings': 'Nastavení platformy',

  // Status labels
  'status.active': 'Aktivní',
  'status.idle': 'Nečinný',
  'status.indexing': 'Indexuje',
  'status.ready': 'Připraven',
  'status.running': 'Běží',
  'status.completed': 'Dokončeno',
  'status.queued': 'Ve frontě',
  'status.awaitingApproval': 'Čeká na schválení',
  'status.stopped': 'Zastaveno',
  'status.error': 'Chyba',

  // Dashboard View
  'dashboard.title': 'Přehled misí',
  'dashboard.subtitle': 'Živá telemetrie flotily, aktivní úlohy agentů a šablony workflow',
  'dashboard.runPipeline': 'Spustit pipeline',
  'dashboard.kpi.activeAgents': 'Aktivní agenti',
  'dashboard.kpi.activeAgentsMeta': '1 edituje · 1 indexuje · 2 připraveni',
  'dashboard.kpi.completedTasks': 'Dokončené úlohy',
  'dashboard.kpi.completedTasksMeta': '+14 dnes · 99,2 % úspěšnost',
  'dashboard.kpi.tokenThroughput': 'Průtok tokenů',
  'dashboard.kpi.tokenThroughputMeta': '42 840 tok v aktivní relaci',
  'dashboard.kpi.estimatedCost': 'Odhadované náklady',
  'dashboard.kpi.estimatedCostMeta': 'Aktivní Sandbox režim ($0.00 reálné náklady)',
  'dashboard.fleetStatus': 'Stav flotily agentů',
  'dashboard.recentTasks': 'Nedávné úlohy agentů',
  'dashboard.templates': 'Šablony rychlého spuštění',
  'dashboard.templatesSubtitle': 'Předkonfigurované multi-agentní scénáře',
  'dashboard.col.agent': 'Agent',
  'dashboard.col.model': 'Model',
  'dashboard.col.tokens': 'Tokeny',
  'dashboard.col.state': 'Stav',
  'dashboard.filter.all': 'Vše',
  'dashboard.filter.running': 'Běží',
  'dashboard.filter.approval': 'Schválení',
  'dashboard.filter.completed': 'Dokončeno',

  // Agent Workspace View
  'workspace.sidebarTitle': 'Agenti a projekt',
  'workspace.activeAgents': 'Aktivní agenti',
  'workspace.projectFiles': 'Soubory projektu',
  'workspace.dialogueTitle': 'Dialog agenta a přehled akcí',
  'workspace.inputPlaceholder': 'Zadejte instrukci nebo @zmínku agenta...',
  'workspace.copy': 'Kopírovat',
  'workspace.approvalTitle': 'Vyžadováno bezpečnostní schválení',
  'workspace.approvalDesc': 'Coding Agent žádá o povolení spustit příkaz v pracovním prostoru:',
  'workspace.approve': 'Schválit',
  'workspace.deny': 'Zamítnout',
  'workspace.approvedNotice': 'Příkaz byl schválen operátorem.',
  'workspace.deniedNotice': 'Příkaz byl zamítnut operátorem.',
  'workspace.stopAgent': 'Zastavit / Kill',
  'workspace.runAudit': 'Spustit Sandbox audit',
  'workspace.noMessages': 'Zadejte instrukci níže nebo klikněte na Spustit Sandbox audit.',
  'workspace.noLogs': 'Zatím žádné živé logy. Spusťte agenta pro sledování telemetrie.',

  // Bottom Drawer
  'drawer.powershell': 'PowerShell',
  'drawer.agentLogs': 'Logy agentů',
  'drawer.outputTests': 'Výstup / Testy',
  'drawer.clear': 'Vymazat',
  'drawer.kill': 'Ukončit',
  'drawer.collapse': 'Sbalit',
  'drawer.expand': 'Rozbalit konzoli',

  // Orchestrator View
  'orchestrator.title': 'Multi-agentní orchestrátor',
  'orchestrator.subtitle': 'Propojená workflow pipeline s živým stavem fází a předáváním artefaktů',
  'orchestrator.runPipeline': 'Spustit pipeline',
  'orchestrator.advanceStep': 'Další krok',
  'orchestrator.reset': 'Resetovat',
  'orchestrator.handoff': 'předání',
  'orchestrator.handoffPreview': 'Náhled předání dat',
  'orchestrator.inputArtifact': 'Vstupní artefakt',
  'orchestrator.outputArtifact': 'Výstupní artefakt',
  'orchestrator.traceNotes': 'Záznam kroků vykonání',

  // Knowledge & RAG View
  'knowledge.title': 'Správa znalostí a RAG',
  'knowledge.subtitle': 'Lokální kolekce dokumentů, chunking pipeline a vyhledávání s citacemi',
  'knowledge.addDocs': 'Přidat dokumenty',
  'knowledge.reindex': 'Přeindexovat',
  'knowledge.collections': 'Kolekce znalostí',
  'knowledge.searchPlaceholder': 'Sémantický dotaz napříč lokálními kolekcemi...',
  'knowledge.searchBtn': 'Hledat',
  'knowledge.indexedDocs': 'Indexované dokumenty',
  'knowledge.retrievedChunks': 'Nejrelevantnější fragmenty',

  // Models & Providers View
  'providers.title': 'Modely a poskytovatelé',
  'providers.subtitle': 'Jednotná brána pro LLM modely se Sandbox režimem a šifrovanými klíči',
  'providers.sandboxBannerTitle': 'Sandbox režim je aktivní — bez nutnosti API klíčů',
  'providers.sandboxBannerDesc':
    'Simulované spouštění agentů, volání nástrojů i bezpečnostní potvrzení fungují ihned. Cloudové nebo lokální modely můžete připojit kdykoliv níže.',
  'providers.testConnection': 'Otestovat spojení',
  'providers.configure': 'Nastavit',
  'providers.enabled': 'Aktivní',
  'providers.standby': 'Připraven',
  'providers.apiKeyEncrypted': 'Uloženo přes Electron safeStorage',
  'providers.customEndpoint': 'OpenAI-kompatibilní endpoint (Ollama / LM Studio / OpenRouter)',

  // Settings View
  'settings.title': 'Nastavení platformy',
  'settings.subtitle': 'Předvolby aplikace, barevná témata, lokalizace a bezpečnostní pravidla',
  'settings.appearance': 'Vzhled a barevná témata',
  'settings.general': 'Obecné a lokalizace',
  'settings.language': 'Jazyk rozhraní',
  'settings.languageDesc': 'Okamžité přepínání jazyka bez restartu (English / Čeština)',
  'settings.shortcuts': 'Klávesové zkratky',
  'settings.shortcut.views': 'Přepínání sekcí',
  'settings.shortcut.theme': 'Přepnout barevné téma',
  'settings.shortcut.locale': 'Přepnout EN / CS',
  'settings.shortcut.drawer': 'Skrýt / zobrazit konzoli',
  'settings.guardrails': 'Bezpečnostní pravidla a Sandbox',
  'settings.guardrail.readOnly': 'Automaticky schvalovat nástroje jen pro čtení a vektorové dotazy',
  'settings.guardrail.readOnlyDesc':
    'Povolí read_file, list_dir a rag_query bez přerušení práce operátora.',
  'settings.guardrail.shell': 'Vyžadovat explicitní schválení před shell příkazy',
  'settings.guardrail.shellDesc':
    'Pozastaví volání run_shell a zobrazí interaktivní kartu bezpečnostního schválení.',
  'settings.guardrail.sandbox': 'Vynutit striktní sandbox pracovního adresáře',
  'settings.guardrail.sandboxDesc':
    'Blokuje relativní přechod mimo připojený pracovní adresář agenta.'
};
