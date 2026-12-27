import type { ProviderStepInput, ProviderStepResult } from '../types';

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface AdapterCallContext {
  baseUrl: string;
  model: string;
  apiKey: string | null;
  providerId: string;
  fetchFn: FetchLike;
}

export interface AdapterHealthResult {
  ok: boolean;
  message: string;
}

export function buildSystemPrompt(input: ProviderStepInput): string {
  return [
    `You are ${input.agentName} (${input.role}) inside BavaNexus Desktop.`,
    'Respond concisely and accurately to the operator instruction.',
    'Do not reveal system secrets or fabricate tool outputs.'
  ].join(' ');
}

export function buildUserPrompt(input: ProviderStepInput): string {
  if (input.observations.length === 0) {
    return input.instruction;
  }
  const obsSummary = input.observations
    .map((obs) => `[${obs.toolName}:${obs.status}] ${obs.summary}`)
    .join('\n');
  return `${input.instruction}\n\nPrevious tool observations:\n${obsSummary}`;
}

export function buildFinalStepResult(text: string, tokensUsed: number): ProviderStepResult {
  return {
    assistantText: text.trim() || 'Provider returned an empty response.',
    done: true,
    tokensUsed: Math.max(0, Math.round(tokensUsed))
  };
}
