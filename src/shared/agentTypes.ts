export type AgentStatus =
  | 'idle'
  | 'running'
  | 'awaiting_approval'
  | 'completed'
  | 'stopped'
  | 'error';

export type ToolRiskTier = 'read-only' | 'write' | 'exec';

export type ApprovalDecision = 'approve' | 'deny';

export interface PendingApproval {
  id: string;
  agentId: string;
  toolName: string;
  riskTier: ToolRiskTier;
  commandPreview: string;
  args: Record<string, unknown>;
  createdAt: string;
}

export interface AgentToolCallRecord {
  toolName: string;
  riskTier: ToolRiskTier;
  status: 'executed' | 'awaiting_approval' | 'approved' | 'denied' | 'blocked';
  summary: string;
}

export interface AgentMessage {
  id: string;
  sender: 'operator' | 'agent' | 'system';
  senderName: string;
  timestamp: string;
  text: string;
  toolCall?: AgentToolCallRecord;
}

export interface AgentLogEntry {
  id: string;
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR';
  source: string;
  agentId: string;
  message: string;
}

export interface AgentSnapshot {
  id: string;
  name: string;
  role: string;
  model: string;
  workspaceRoot: string;
  status: AgentStatus;
  tokensUsed: number;
  estimatedCostUsd: number;
  stepsCompleted: number;
  messages: AgentMessage[];
  pendingApproval: PendingApproval | null;
}

export interface WorkspaceFileEntry {
  relativePath: string;
  name: string;
  type: 'file' | 'directory';
  sizeBytes: number;
}

export interface WorkspaceFileContent {
  path: string;
  content: string;
  lines: number;
  readOnly: boolean;
  isBinary: boolean;
  encoding: string;
  notice?: string;
}
