import agentsMd from '@repo/AGENTS.md?raw';
import readmeMd from '@repo/README.md?raw';
import roadmapMd from '@repo/ROADMAP.md?raw';
import designMd from '@repo/design/design.md?raw';
import adr0001Md from '@repo/docs/adr/0001-tech-stack-and-modular-architecture.md?raw';
import overviewMd from '@repo/docs/architecture/OVERVIEW.md?raw';
import testingStrategyMd from '@repo/docs/qa/TESTING_STRATEGY.md?raw';
import uatPhase2Md from '@repo/docs/qa/UAT_PHASE_2.md?raw';
import uatPhase3Md from '@repo/docs/qa/UAT_PHASE_3.md?raw';
import uatPhase4Md from '@repo/docs/qa/UAT_PHASE_4.md?raw';
import uatPhase5Md from '@repo/docs/qa/UAT_PHASE_5.md?raw';
import uatPhase6Md from '@repo/docs/qa/UAT_PHASE_6.md?raw';
import uatPhase7Md from '@repo/docs/qa/UAT_PHASE_7.md?raw';
import specPhase2Md from '@repo/docs/specs/PHASE_2_APP_SHELL.md?raw';
import specPhase3Md from '@repo/docs/specs/PHASE_3_AGENT_CORE.md?raw';
import specPhase35Md from '@repo/docs/specs/PHASE_3_5_HELP_DOCS.md?raw';
import specPhase4Md from '@repo/docs/specs/PHASE_4_MODEL_PROVIDER_GATEWAY.md?raw';
import specPhase45Md from '@repo/docs/specs/PHASE_4_5_GENERAL_CHAT.md?raw';
import specPhase5Md from '@repo/docs/specs/PHASE_5_SPECIALIZED_AGENTS_TOOLS.md?raw';
import specPhase6Md from '@repo/docs/specs/PHASE_6_LOCAL_RAG.md?raw';
import specPhase7Md from '@repo/docs/specs/PHASE_7_ORCHESTRATOR.md?raw';

export type BlueprintDocGroup = 'governance' | 'architecture' | 'specs';

export interface BlueprintDocEntry {
  id: string;
  title: string;
  path: string;
  group: BlueprintDocGroup;
  content: string;
}

export type PhaseStatus = 'done' | 'current' | 'planned';

export interface BlueprintPhase {
  id: string;
  code: string;
  version: string;
  title: string;
  status: PhaseStatus;
}

export const BLUEPRINT_PHASES: readonly BlueprintPhase[] = [
  { id: 'phase-0', code: 'P0', version: 'v0.0.1', title: 'Governance', status: 'done' },
  { id: 'phase-1', code: 'P1', version: 'v0.0.2', title: 'Design Spec', status: 'done' },
  { id: 'phase-2', code: 'P2', version: 'v0.1.0', title: 'App Shell', status: 'done' },
  { id: 'phase-3', code: 'P3', version: 'v0.2.0', title: 'Agent Core', status: 'done' },
  { id: 'phase-3-5', code: 'P3.5', version: 'v0.2.1', title: 'Help & Docs', status: 'done' },
  { id: 'phase-4', code: 'P4', version: 'v0.3.0', title: 'Providers', status: 'done' },
  { id: 'phase-4-5', code: 'P4.5', version: 'v0.3.1', title: 'AI Chat', status: 'done' },
  { id: 'phase-5', code: 'P5', version: 'v0.4.0', title: 'Tools & Agents', status: 'done' },
  { id: 'phase-6', code: 'P6', version: 'v0.5.0', title: 'Local RAG', status: 'done' },
  { id: 'phase-7', code: 'P7', version: 'v0.6.0', title: 'Orchestrator', status: 'done' },
  { id: 'phase-8', code: 'P8', version: 'v1.0.0', title: 'QA & Release', status: 'planned' }
] as const;

export const BLUEPRINT_DOCS: readonly BlueprintDocEntry[] = [
  {
    id: 'roadmap',
    title: 'Delivery Roadmap',
    path: 'ROADMAP.md',
    group: 'governance',
    content: roadmapMd
  },
  {
    id: 'readme',
    title: 'Project Overview',
    path: 'README.md',
    group: 'governance',
    content: readmeMd
  },
  {
    id: 'agents',
    title: 'AI Engineering Governance',
    path: 'AGENTS.md',
    group: 'governance',
    content: agentsMd
  },
  {
    id: 'architecture-overview',
    title: 'System Architecture',
    path: 'docs/architecture/OVERVIEW.md',
    group: 'architecture',
    content: overviewMd
  },
  {
    id: 'adr-0001',
    title: 'ADR-0001: Tech Stack & Modular Monolith',
    path: 'docs/adr/0001-tech-stack-and-modular-architecture.md',
    group: 'architecture',
    content: adr0001Md
  },
  {
    id: 'design-spec',
    title: 'UI/UX Design Specification',
    path: 'design/design.md',
    group: 'architecture',
    content: designMd
  },
  {
    id: 'spec-phase-7',
    title: 'Phase 7 Spec — Multi-Agent Orchestrator',
    path: 'docs/specs/PHASE_7_ORCHESTRATOR.md',
    group: 'specs',
    content: specPhase7Md
  },
  {
    id: 'spec-phase-6',
    title: 'Phase 6 Spec — Local Knowledge & RAG',
    path: 'docs/specs/PHASE_6_LOCAL_RAG.md',
    group: 'specs',
    content: specPhase6Md
  },
  {
    id: 'spec-phase-5',
    title: 'Phase 5 Spec — Specialized Agents & Tools',
    path: 'docs/specs/PHASE_5_SPECIALIZED_AGENTS_TOOLS.md',
    group: 'specs',
    content: specPhase5Md
  },
  {
    id: 'spec-phase-4-5',
    title: 'Phase 4.5 Spec — General AI Chat',
    path: 'docs/specs/PHASE_4_5_GENERAL_CHAT.md',
    group: 'specs',
    content: specPhase45Md
  },
  {
    id: 'spec-phase-4',
    title: 'Phase 4 Spec — Model Provider Gateway',
    path: 'docs/specs/PHASE_4_MODEL_PROVIDER_GATEWAY.md',
    group: 'specs',
    content: specPhase4Md
  },
  {
    id: 'spec-phase-3-5',
    title: 'Phase 3.5 Spec — Help & Docs',
    path: 'docs/specs/PHASE_3_5_HELP_DOCS.md',
    group: 'specs',
    content: specPhase35Md
  },
  {
    id: 'spec-phase-3',
    title: 'Phase 3 Spec — Agent Core & Sandbox',
    path: 'docs/specs/PHASE_3_AGENT_CORE.md',
    group: 'specs',
    content: specPhase3Md
  },
  {
    id: 'spec-phase-2',
    title: 'Phase 2 Spec — Application Shell',
    path: 'docs/specs/PHASE_2_APP_SHELL.md',
    group: 'specs',
    content: specPhase2Md
  },
  {
    id: 'testing-strategy',
    title: 'QA & Testing Strategy',
    path: 'docs/qa/TESTING_STRATEGY.md',
    group: 'specs',
    content: testingStrategyMd
  },
  {
    id: 'uat-phase-7',
    title: 'UAT Report — Phase 7',
    path: 'docs/qa/UAT_PHASE_7.md',
    group: 'specs',
    content: uatPhase7Md
  },
  {
    id: 'uat-phase-6',
    title: 'UAT Report — Phase 6',
    path: 'docs/qa/UAT_PHASE_6.md',
    group: 'specs',
    content: uatPhase6Md
  },
  {
    id: 'uat-phase-5',
    title: 'UAT Report — Phase 5',
    path: 'docs/qa/UAT_PHASE_5.md',
    group: 'specs',
    content: uatPhase5Md
  },
  {
    id: 'uat-phase-4',
    title: 'UAT Report — Phase 4',
    path: 'docs/qa/UAT_PHASE_4.md',
    group: 'specs',
    content: uatPhase4Md
  },
  {
    id: 'uat-phase-3',
    title: 'UAT Report — Phase 3',
    path: 'docs/qa/UAT_PHASE_3.md',
    group: 'specs',
    content: uatPhase3Md
  },
  {
    id: 'uat-phase-2',
    title: 'UAT Report — Phase 2',
    path: 'docs/qa/UAT_PHASE_2.md',
    group: 'specs',
    content: uatPhase2Md
  }
] as const;
