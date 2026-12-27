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
    .map((obs, idx) => {
      const trimmedOutput = obs.output ? obs.output.slice(0, 1800) : '';
      return trimmedOutput
        ? `Step ${idx + 1} [${obs.toolName}:${obs.status}] ${obs.summary}\nOutput:\n${trimmedOutput}`
        : `Step ${idx + 1} [${obs.toolName}:${obs.status}] ${obs.summary}`;
    })
    .join('\n\n');
  return [
    `Original task: ${input.instruction}`,
    '',
    `Completed tool steps so far (${input.observations.length}):`,
    obsSummary,
    '',
    'Continue from the results above. Do NOT repeat an identical read/list tool call if its output is already shown above. Proceed to the next required write_file/run_shell step or provide your final summary if the task is complete.'
  ].join('\n');
}

export function buildFinalStepResult(text: string, tokensUsed: number): ProviderStepResult {
  return {
    assistantText: text.trim() || 'Provider returned an empty response.',
    done: true,
    tokensUsed: Math.max(0, Math.round(tokensUsed))
  };
}
