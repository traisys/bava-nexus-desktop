import type { ProviderStepInput, ProviderStepResult } from '../types';
import {
  buildFinalStepResult,
  buildSystemPrompt,
  buildUserPrompt,
  type AdapterCallContext,
  type AdapterHealthResult
} from './httpClient';

interface AnthropicResponse {
  content?: Array<{
    type?: string;
    text?: string;
  }>;
  usage?: {
    input_tokens?: number;
    output_tokens?: number;
  };
  error?: {
    message?: string;
  };
}

export async function runAnthropicStep(
  ctx: AdapterCallContext,
  input: ProviderStepInput,
  signal: AbortSignal
): Promise<ProviderStepResult> {
  const url = `${ctx.baseUrl}/messages`;
  const response = await ctx.fetchFn(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'anthropic-version': '2023-06-01',
      ...(ctx.apiKey ? { 'x-api-key': ctx.apiKey } : {})
    },
    body: JSON.stringify({
      model: ctx.model,
      max_tokens: 1024,
      system: buildSystemPrompt(input),
      messages: [{ role: 'user', content: buildUserPrompt(input) }]
    }),
    signal
  });

  const data = (await response.json().catch(() => ({}))) as AnthropicResponse;
  if (!response.ok) {
    const detail = data.error?.message || `HTTP ${response.status} ${response.statusText}`;
    throw new Error(`Anthropic request failed: ${detail}`);
  }

  const text =
    data.content
      ?.filter((block) => block.type === 'text')
      .map((block) => block.text ?? '')
      .join('\n') ?? '';
  const tokens = (data.usage?.input_tokens ?? 0) + (data.usage?.output_tokens ?? 0);
  return buildFinalStepResult(text, tokens);
}

export async function runAnthropicChat(
  ctx: AdapterCallContext,
  messages: Array<{ role: 'user' | 'assistant'; content: string }>,
  signal: AbortSignal
): Promise<{ content: string; tokensUsed: number }> {
  const url = `${ctx.baseUrl}/messages`;
  const response = await ctx.fetchFn(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'anthropic-version': '2023-06-01',
      ...(ctx.apiKey ? { 'x-api-key': ctx.apiKey } : {})
    },
    body: JSON.stringify({
      model: ctx.model,
      max_tokens: 2048,
      system: 'You are BavaNexus AI Assistant. Provide clear, accurate, well-structured Markdown answers.',
      messages: messages.map((msg) => ({ role: msg.role, content: msg.content }))
    }),
    signal
  });

  const data = (await response.json().catch(() => ({}))) as AnthropicResponse;
  if (!response.ok) {
    const detail = data.error?.message || `HTTP ${response.status} ${response.statusText}`;
    throw new Error(`Anthropic chat request failed: ${detail}`);
  }

  const text =
    data.content
      ?.filter((block) => block.type === 'text')
      .map((block) => block.text ?? '')
      .join('\n') ?? '';

  return {
    content: text.trim() || 'Claude returned an empty response.',
    tokensUsed: Math.max(
      0,
      Math.round((data.usage?.input_tokens ?? 0) + (data.usage?.output_tokens ?? 0))
    )
  };
}

export async function fetchAnthropicModels(
  ctx: AdapterCallContext,
  signal: AbortSignal
): Promise<string[]> {
  const url = `${ctx.baseUrl}/models`;
  const response = await ctx.fetchFn(url, {
    method: 'GET',
    headers: {
      'anthropic-version': '2023-06-01',
      ...(ctx.apiKey ? { 'x-api-key': ctx.apiKey } : {})
    },
    signal
  });

  if (!response.ok) {
    throw new Error(`Anthropic API returned HTTP ${response.status} while listing models`);
  }

  const data = (await response.json().catch(() => ({}))) as {
    data?: Array<{ id?: string }>;
  };

  const models = (data.data ?? [])
    .map((m) => m.id)
    .filter((id): id is string => typeof id === 'string' && id.trim().length > 0);

  return Array.from(new Set(models)).sort();
}

export async function testAnthropicConnection(
  ctx: AdapterCallContext,
  signal: AbortSignal
): Promise<AdapterHealthResult> {
  const url = `${ctx.baseUrl}/models`;
  const response = await ctx.fetchFn(url, {
    method: 'GET',
    headers: {
      'anthropic-version': '2023-06-01',
      ...(ctx.apiKey ? { 'x-api-key': ctx.apiKey } : {})
    },
    signal
  });

  if (!response.ok) {
    return {
      ok: false,
      message: `Anthropic API returned HTTP ${response.status} (${response.statusText || 'error'})`
    };
  }

  return {
    ok: true,
    message: `Connected to Anthropic Claude (${ctx.model})`
  };
}
