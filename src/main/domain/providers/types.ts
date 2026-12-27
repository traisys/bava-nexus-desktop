export interface PlannedToolCall {
  toolName: string;
  args: Record<string, unknown>;
}

export interface ToolStepObservation {
  toolName: string;
  status: 'executed' | 'approved' | 'denied' | 'blocked';
  summary: string;
  output: string;
}

export interface ProviderStepInput {
  agentId: string;
  agentName: string;
  role: string;
  instruction: string;
  stepIndex: number;
  observations: ToolStepObservation[];
}

export interface ProviderStepResult {
  assistantText: string;
  toolCall?: PlannedToolCall;
  done: boolean;
  tokensUsed: number;
}

export interface ModelProvider {
  readonly id: string;
  readonly label: string;
  readonly isSandbox: boolean;
  isAgentSandbox?(agentId: string): boolean;
  getAgentProviderId?(agentId: string): string;
  planNextStep(input: ProviderStepInput, signal: AbortSignal): Promise<ProviderStepResult>;
}
