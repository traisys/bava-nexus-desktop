export type OrchestratorRunStatus =
  | 'idle'
  | 'running'
  | 'completed'
  | 'failed'
  | 'cancelled';

export type OrchestratorStageStatus =
  | 'queued'
  | 'running'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface OrchestratorStageDefinition {
  id: string;
  title: string;
  description: string;
  agentId: 'coding' | 'workspace' | 'knowledge' | 'research';
  dependsOn: string[];
  outputArtifactName: string;
  promptTemplate: string;
  maxRetries?: number;
}

export interface OrchestratorTemplate {
  id: string;
  name: string;
  description: string;
  mode: 'sequential' | 'parallel';
  stages: OrchestratorStageDefinition[];
}

export interface OrchestratorStageArtifact {
  artifact: string;
  producer: string;
  stageId: string;
  status: OrchestratorStageStatus;
  tokensUsed: number;
  summary: string;
  generatedAt: string;
}

export interface OrchestratorStageRun {
  id: string;
  title: string;
  description: string;
  agentId: 'coding' | 'workspace' | 'knowledge' | 'research';
  dependsOn: string[];
  outputArtifactName: string;
  status: OrchestratorStageStatus;
  attempts: number;
  maxRetries: number;
  startedAt?: string;
  finishedAt?: string;
  durationMs?: number;
  tokensUsed: number;
  inputArtifacts: string[];
  outputContent: string;
  artifactMeta?: OrchestratorStageArtifact;
  error?: string;
}

export interface OrchestratorPipelineRun {
  id: string;
  templateId: string;
  templateName: string;
  goal: string;
  status: OrchestratorRunStatus;
  createdAt: string;
  startedAt: string;
  finishedAt?: string;
  totalTokens: number;
  stages: OrchestratorStageRun[];
}

export interface StartOrchestratorRunPayload {
  templateId: string;
  goal: string;
}

export interface OrchestratorAPI {
  listTemplates: () => Promise<OrchestratorTemplate[]>;
  listRuns: () => Promise<OrchestratorPipelineRun[]>;
  getRun: (runId: string) => Promise<OrchestratorPipelineRun | null>;
  startRun: (payload: StartOrchestratorRunPayload) => Promise<OrchestratorPipelineRun>;
  cancelRun: (runId: string) => Promise<OrchestratorPipelineRun | null>;
  deleteRun: (runId: string) => Promise<void>;
  onRunUpdated: (listener: (run: OrchestratorPipelineRun) => void) => () => void;
}

export const ORCHESTRATOR_TEMPLATES: OrchestratorTemplate[] = [
  {
    id: 'research_to_code',
    name: 'Research → Coding → Workspace Audit',
    description:
      'Sequential 3-stage pipeline: synthesize requirements, produce implementation artifacts, and verify workspace deliverables.',
    mode: 'sequential',
    stages: [
      {
        id: 'research',
        title: 'Spec & Architecture Brief',
        description: 'Analyze user goal, constraints, and technical approach',
        agentId: 'research',
        dependsOn: [],
        outputArtifactName: 'research_brief.md',
        promptTemplate:
          'You are the Research Agent in a multi-agent pipeline.\nGoal: {{goal}}\nProduce a concise technical brief with scope, architecture constraints, and acceptance criteria.',
        maxRetries: 1
      },
      {
        id: 'coding',
        title: 'Implementation & Patch Plan',
        description: 'Turn the technical brief into concrete code or file edits',
        agentId: 'coding',
        dependsOn: ['research'],
        outputArtifactName: 'implementation_output.md',
        promptTemplate:
          'You are the Coding Agent in a multi-agent pipeline.\nGoal: {{goal}}\nUpstream artifacts:\n{{upstream}}\nImplement or outline the exact code changes and summarize modified artifacts.',
        maxRetries: 1
      },
      {
        id: 'workspace',
        title: 'Workspace Verification',
        description: 'Inspect deliverables, structure, and security boundaries',
        agentId: 'workspace',
        dependsOn: ['coding'],
        outputArtifactName: 'workspace_audit.md',
        promptTemplate:
          'You are the Workspace Agent in a multi-agent pipeline.\nGoal: {{goal}}\nUpstream artifacts:\n{{upstream}}\nVerify project structure, safety boundaries, and produce a concise sign-off checklist.',
        maxRetries: 1
      }
    ]
  },
  {
    id: 'rag_parallel_synthesis',
    name: 'Knowledge ∥ Research → Coding Synthesis',
    description:
      'Parallel fan-out / fan-in DAG: Knowledge Agent (RAG) and Research Agent run concurrently, then hand off combined artifacts to Coding Agent.',
    mode: 'parallel',
    stages: [
      {
        id: 'knowledge',
        title: 'Local RAG Evidence Retrieval',
        description: 'Query local Knowledge & RAG collections for relevant citations',
        agentId: 'knowledge',
        dependsOn: [],
        outputArtifactName: 'rag_citations.md',
        promptTemplate:
          'You are the Knowledge Agent in a multi-agent pipeline.\nGoal: {{goal}}\nRetrieve relevant facts and citations from local RAG collections and summarize key constraints.',
        maxRetries: 1
      },
      {
        id: 'research',
        title: 'Solution Design Brief',
        description: 'Formulate solution architecture in parallel with RAG retrieval',
        agentId: 'research',
        dependsOn: [],
        outputArtifactName: 'architecture_brief.md',
        promptTemplate:
          'You are the Research Agent in a multi-agent pipeline.\nGoal: {{goal}}\nPropose a modular design and edge-case checklist.',
        maxRetries: 1
      },
      {
        id: 'coding',
        title: 'Integrated Coding Synthesis',
        description: 'Merge RAG citations and architecture brief into actionable output',
        agentId: 'coding',
        dependsOn: ['knowledge', 'research'],
        outputArtifactName: 'synthesis_plan.md',
        promptTemplate:
          'You are the Coding Agent in a multi-agent pipeline.\nGoal: {{goal}}\nCombined upstream artifacts:\n{{upstream}}\nProduce a unified implementation summary referencing both upstream artifacts.',
        maxRetries: 1
      }
    ]
  }
];
