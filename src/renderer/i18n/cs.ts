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
  'nav.help': 'Nápověda a dokumentace',
  'nav.chat': 'AI Chat',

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
  'dashboard.kpi.estimatedCostLiveMeta': 'Odhadované náklady cloudových API (aktivní relace)',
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
  'workspace.selectFolder': 'Vybrat složku',
  'workspace.emptyFolder': 'Složka je prázdná. Zadejte Coding Agentovi vytvoření souborů.',
  'workspace.emptyFolderTitle': 'Prázdná pracovní složka',
  'workspace.emptyFolderDesc':
    'Vyberte poskytovatele a úroveň přístupu v pravém panelu a zadejte Coding Agentovi úkol pro vytvoření projektu v této složce.',
  'workspace.saveFile': 'Uložit',

  // Bottom Drawer
  'drawer.powershell': 'PowerShell',
  'drawer.agentLogs': 'Logy agentů',
  'drawer.outputTests': 'Výstup / Testy',
  'drawer.clear': 'Vymazat',
  'drawer.kill': 'Ukončit',
  'drawer.collapse': 'Sbalit',
  'drawer.expand': 'Rozbalit konzoli',
  'drawer.shellPlaceholder': 'Zadejte PowerShell příkaz v této složce a stiskněte Enter...',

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
  'knowledge.newCollection': 'Nová kolekce',
  'knowledge.deleteCollection': 'Smazat kolekci',
  'knowledge.collectionName': 'Název kolekce',
  'knowledge.collectionDesc': 'Popis (volitelné)',
  'knowledge.createBtn': 'Vytvořit',
  'knowledge.indexed': 'Indexováno',
  'knowledge.noDocs': 'Zatím nejsou indexovány žádné dokumenty. Klikněte na Přidat dokumenty.',
  'knowledge.noHits': 'Nebyly nalezeny žádné odpovídající fragmenty. Zadejte dotaz a klikněte na Hledat.',
  'knowledge.col.document': 'Dokument',
  'knowledge.col.format': 'Formát',
  'knowledge.col.chunks': 'Fragmenty',
  'knowledge.col.status': 'Stav',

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
  'providers.customEndpoint': 'OpenAI-kompatibilní endpoint (Ollama / LM Studio / vLLM)',
  'providers.noKeyNeeded': 'Offline simulace · bez nutnosti API klíče',
  'providers.keySaved': 'Šifrovaný klíč uložen',
  'providers.tier.sandbox': 'Sandbox',
  'providers.tier.local': 'Lokální / Vlastní',
  'providers.tier.cloud': 'Cloud API',
  'providers.routingTitle': 'Přiřazení modelů jednotlivým agentům',
  'providers.routingSubtitle':
    'Přiřaďte každému agentovi Sandbox, lokální Ollama/LM Studio nebo povolený cloudový model. Tiché přepnutí na placený model je zakázáno.',
  'providers.liveToolCallingNote':
    'Živí cloudoví a lokální poskytovatelé v této fázi provádějí přímé textové odpovědi. Plné živé volání nástrojů přibude ve Fázi 5; Sandbox režim simuluje kompletní smyčku nástrojů a schvalování.',
  'providers.dialog.enable': 'Povolit poskytovatele pro živé směrování agentů',
  'providers.dialog.model': 'Výchozí ID modelu',
  'providers.dialog.baseUrl': 'Základní URL API',
  'providers.dialog.apiKey': 'API klíč (šifrováno při uložení)',
  'providers.dialog.apiKeyPlaceholder': 'Vložte API klíč pro zašifrování přes OS safeStorage...',
  'providers.dialog.clearKey': 'Smazat uložený klíč',
  'providers.dialog.cancel': 'Zrušit',
  'providers.dialog.save': 'Uložit konfiguraci',
  'providers.dialog.fetchModels': 'Načíst modely',
  'providers.dialog.modelsLoaded': 'Načteno živých modelů z API',
  'providers.dialog.filterModels': 'Filtrovat načtené modely...',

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
    'Blokuje relativní přechod mimo připojený pracovní adresář agenta.',
  'settings.permission.strict': 'Přísný (Schvalovat vše)',
  'settings.permission.strictDesc':
    'Automaticky povoluje čtení. Vyžaduje Schválit / Zamítnout pro každý zápis, smazání i PowerShell příkaz.',
  'settings.permission.autoEdit': 'Auto-Edit (Doporučeno)',
  'settings.permission.autoEditDesc':
    'Automaticky povoluje čtení a zápis souborů v připojené složce. Mazání a PowerShell stále vyžadují schválení.',
  'settings.permission.fullAuto': 'Plný automat (V rámci složky)',
  'settings.permission.fullAutoDesc':
    'Automaticky povoluje úpravy souborů i PowerShell příkazy uvnitř složky. Hranice SandboxGuard zůstávají aktivní.',

  // Help & Docs View (Phase 3.5)
  'help.title': 'Nápověda a dokumentace',
  'help.subtitle': 'Časté dotazy, role agentů, architektura platformy a dokumentace vzniku projektu',
  'help.tab.faq': 'FAQ',
  'help.tab.agents': 'Agenti a technologie',
  'help.tab.blueprint': 'Plán projektu',

  'help.faq.searchPlaceholder': 'Hledat ve FAQ (např. Sandbox, schválení, API klíče, RAG)...',
  'help.faq.empty': 'Žádné položky FAQ neodpovídají hledání. Zkuste jiné klíčové slovo nebo resetujte filtr.',
  'help.faq.cat.all': 'Vše',
  'help.faq.cat.sandbox': 'Sandbox',
  'help.faq.cat.security': 'Bezpečnost',
  'help.faq.cat.agents': 'Agenti',
  'help.faq.cat.platform': 'Platforma',

  'help.faq.q1': 'Stojí Sandbox režim peníze nebo vyžaduje API klíče?',
  'help.faq.a1':
    'Ne. Sandbox režim běží zcela lokálně bez jakýchkoliv API klíčů a s náklady $0.00. Simuluje vícekrokové běhy agentů, volání nástrojů i bezpečnostní schvalování.',
  'help.faq.q2': 'Může agent spustit shell příkaz nebo smazat soubory bez mého souhlasu?',
  'help.faq.a2':
    'Ne. Rizikové operace jako spuštění shellu nebo destruktivní úpravy souborů se automaticky pozastaví a zobrazí interaktivní kartu Schválit / Zamítnout. Bez potvrzení se nic neprovede.',
  'help.faq.q3': 'Jak SandboxGuard chrání můj lokální souborový systém?',
  'help.faq.a3':
    'Každý souborový nástroj vyhodnocuje kanonickou cestu vůči kořenovému adresáři agenta a odmítá pokusy o únik mimo vymezený workspace (např. pomocí ../).',
  'help.faq.q4': 'Jak zastavím běžícího nebo zaseknutého agenta?',
  'help.faq.a4':
    'V Pracovním prostoru agentů můžete kdykoliv použít tlačítko Zastavit / Kill. Každý běh agenta má navíc nastavené limity kroků a časové limity.',
  'help.faq.q5': 'Mohou pracovat více agentů paralelně bez vzájemných konfliktů?',
  'help.faq.a5':
    'Ano. Agent Manager spouští nezávislé smyčky Agent Core souběžně, přičemž každý agent má vlastní izolovaný kontext pracovního prostoru a živý proud logů.',
  'help.faq.q6': 'Jak jsou řešeny API klíče a lokální modely v živém režimu?',
  'help.faq.a6':
    'Brána Model Provider Gateway podporuje OpenAI, Google Gemini, Anthropic Claude, NVIDIA NIM, OpenRouter i vlastní OpenAI-kompatibilní servery (Ollama, LM Studio). API klíče se šifrují přes Electron safeStorage v Main procesu, nikdy se neukládají v čitelné podobě a tiché přepnutí na placené modely je zakázáno.',
  'help.faq.q7': 'Odesílá lokální RAG moje soukromé dokumenty do cloudu?',
  'help.faq.a7':
    'Ne. Pipeline Znalostí a RAG (Fáze 6) běží lokálně v Node.js/TypeScriptu a indexuje soubory Markdown, TXT, PDF a DOCX do lokálního vektorového úložiště s citacemi zdrojových fragmentů.',
  'help.faq.q8': 'Jak rychle přepnu barevné téma nebo jazyk EN / CS?',
  'help.faq.a8':
    'Stiskněte Alt + T pro přepínání mezi Cyber Emerald, Deep Indigo a Titanium Slate, nebo Alt + L (případně tlačítko EN/CS v pravém horním rohu) pro okamžitou změnu jazyka.',

  'help.quickRef.shortcuts': 'Klávesové zkratky',
  'help.quickRef.buildTitle': 'Živá dokumentace v aplikaci',
  'help.quickRef.buildDesc':
    'Sekce Nápověda a dokumentace roste průběžně s každou fází roadmapy — s každým milníkem přibývají návody k poskytovatelům, nástrojům, RAG i orchestrátoru.',

  'help.agents.sectionTitle': 'Flotila specializovaných agentů',
  'help.agents.sectionSubtitle':
    'Všichni specializovaní agenti sdílejí stejnou smyčku Agent Core a bezpečnostní model SandboxGuard.',
  'help.agents.status.sandboxReady': 'Připraven v Sandboxu',
  'help.agents.status.planned': 'Plánováno',
  'help.agents.coding.name': 'Coding Agent',
  'help.agents.coding.role':
    'Analyzuje repozitáře, navrhuje strukturované úpravy, zobrazuje diffy a spouští build/testy po explicitním schválení.',
  'help.agents.coding.tools': 'read_file · write_file · run_shell',
  'help.agents.workspace.name': 'Workspace Agent',
  'help.agents.workspace.role':
    'Prochází strom projektu, kontroluje strukturu adresářů, vyhledává soubory a provádí hlídané operace nad workspace.',
  'help.agents.workspace.tools': 'list_dir · read_file · search_files',
  'help.agents.research.name': 'Research Agent',
  'help.agents.research.role':
    'Syntetizuje technické podklady, porovnává architektonické varianty a vytváří strukturované Markdown specifikace.',
  'help.agents.research.tools': 'read_file · summarize · write_report',
  'help.agents.knowledge.name': 'Knowledge / RAG Agent',
  'help.agents.knowledge.role':
    'Indexuje lokální kolekce dokumentů do fragmentů a odpovídá na doménové dotazy s přesnými citacemi zdrojů.',
  'help.agents.knowledge.tools': 'rag_index · rag_search · cite_chunks',
  'help.agents.qa.name': 'QA / Tester Agent',
  'help.agents.qa.role':
    'Spouští automatizované unit a Playwright E2E testy, ověřuje akceptační kritéria a sestavuje UAT reporty.',
  'help.agents.qa.tools': 'run_tests · verify_uat · report_diff',

  'help.tech.sectionTitle': 'Klíčové technologie platformy',
  'help.tech.sectionSubtitle':
    'Stručný přehled modulární monolitické architektury, na které běží BavaNexus Desktop.',
  'help.tech.agentCore.title': 'Agent Core a systém nástrojů',
  'help.tech.agentCore.desc':
    'Deterministická smyčka pro příjem úloh, typovaná schémata nástrojů, limity kroků, zrušení běhu a strukturovanou telemetrii.',
  'help.tech.sandboxGuard.title': 'SandboxGuard a schvalovací brána',
  'help.tech.sandboxGuard.desc':
    'Kanonický sandbox cest v kombinaci s klasifikací rizik nástrojů (čtení, zápis, spuštění) a povinným schválením operátorem.',
  'help.tech.providerGateway.title': 'Brána poskytovatelů modelů',
  'help.tech.providerGateway.desc':
    'Jednotné směrování mezi Sandbox režimem, OpenAI, Gemini, Claude a lokálními OpenAI-kompatibilními servery s šifrováním klíčů v safeStorage.',
  'help.tech.localRag.title': 'Lokální znalosti a RAG',
  'help.tech.localRag.desc':
    'Zpracování dokumentů, chunking, embeddingy a lokální sémantické vyhledávání přímo v procesu bez potřeby externího Pythonu.',
  'help.tech.orchestrator.title': 'Multi-agentní orchestrátor',
  'help.tech.orchestrator.desc':
    'Koordinované sekvenční i paralelní pipeline s explicitním předáváním JSON/Markdown artefaktů mezi specializovanými agenty.',

  'help.blueprint.phasesTitle': 'Životní cyklus vývoje (Fáze 0 → Fáze 8)',
  'help.blueprint.phasesSubtitle': 'Milníky Spec-Driven vývoje sledované přímo v tomto repozitáři',
  'help.blueprint.group.governance': 'Řízení a plán',
  'help.blueprint.group.architecture': 'Architektura a design',
  'help.blueprint.group.specs': 'Specifikace a QA reporty',
  'help.blueprint.sourceBadge': 'Zdrojový dokument · EN',

  // General AI Chat View (Phase 4.5)
  'chat.title': 'Obecný AI Chat',
  'chat.subtitle': 'Přímá konverzace poháněná vaší bránou Model Provider Gateway',
  'chat.newChat': 'Nový chat',
  'chat.sessions': 'Konverzace',
  'chat.deleteSession': 'Smazat konverzaci',
  'chat.copyAll': 'Kopírovat celý chat',
  'chat.copyQuestion': 'Kopírovat dotaz',
  'chat.copyAnswer': 'Kopírovat odpověď',
  'chat.copied': 'Zkopírováno',
  'chat.regenerate': 'Vygenerovat znovu',
  'chat.clear': 'Vymazat',
  'chat.send': 'Odeslat',
  'chat.thinking': 'Generuji odpověď...',
  'chat.inputPlaceholder': 'Zeptejte se na cokoliv... (Enter odešle, Shift+Enter nový řádek)',
  'chat.enterHint': 'Enter odešle · Shift+Enter nový řádek',
  'chat.role.user': 'Vy',
  'chat.role.assistant': 'BavaNexus AI',
  'chat.emptyTitle': 'Začněte přímou AI konverzaci',
  'chat.emptyDesc':
    'Vyberte Sandbox režim nebo libovolného povoleného poskytovatele níže (Gemini, OpenAI, Claude, NVIDIA NIM, OpenRouter nebo lokální Ollama).',
  'chat.starter.1': 'Porovnej modulární monolit a mikroslužby pro lokální Electron aplikaci',
  'chat.starter.2': 'Vysvětli, jak Electron safeStorage chrání API klíče ve Windows',
  'chat.starter.3': 'Navrhni čisté TypeScript rozhraní pro frontu úloh multi-agentního systému',
  'chat.starter.4': 'Shrň osvědčené postupy pro chunking dokumentů v lokálním RAG',
  'chat.refreshModels': 'Načíst živé modely z API poskytovatele'
};
