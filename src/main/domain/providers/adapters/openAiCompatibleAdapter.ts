import type { ProviderStepInput, ProviderStepResult } from '../types';
import {
  buildFinalStepResult,
  buildSystemPrompt,
  buildUserPrompt,
  type AdapterCallContext,
  type AdapterHealthResult
} from './httpClient';

interface OpenAiChatResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
  usage?: {
    total_tokens?: number;
  };
  error?: {
    message?: string;
  };
}

function buildHeaders(ctx: AdapterCallContext): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  if (ctx.apiKey) {
    headers.Authorization = `Bearer ${ctx.apiKey}`;
  }
  if (ctx.providerId === 'openrouter') {
    headers['HTTP-Referer'] = 'https://bavanexus.local';
    headers['X-Title'] = 'BavaNexus Desktop';
  }
  return headers;
}

export async function runOpenAiCompatibleStep(
  ctx: AdapterCallContext,
  input: ProviderStepInput,
  signal: AbortSignal
): Promise<ProviderStepResult> {
  const url = `${ctx.baseUrl}/chat/completions`;
  const response = await ctx.fetchFn(url, {
    method: 'POST',
    headers: buildHeaders(ctx),
    body: JSON.stringify({
      model: ctx.model,
      messages: [
        { role: 'system', content: buildSystemPrompt(input) },
        { role: 'user', content: buildUserPrompt(input) }
      ],
      temperature: 0.2
    }),
    signal
  });

  const data = (await response.json().catch(() => ({}))) as OpenAiChatResponse;
  if (!response.ok) {
    const detail = data.error?.message || `HTTP ${response.status} ${response.statusText}`;
    throw new Error(`${ctx.providerId} request failed: ${detail}`);
  }

  const content = data.choices?.[0]?.message?.content ?? '';
  const tokens = data.usage?.total_tokens ?? 0;
  return buildFinalStepResult(content, tokens);
}

export async function runOpenAiCompatibleChat(
  ctx: AdapterCallContext,
  messages: Array<{ role: 'user' | 'assistant'; content: string }>,
  signal: AbortSignal
): Promise<{ content: string; tokensUsed: number }> {
  const url = `${ctx.baseUrl}/chat/completions`;
  const response = await ctx.fetchFn(url, {
    method: 'POST',
    headers: buildHeaders(ctx),
    body: JSON.stringify({
      model: ctx.model,
      messages: [
        {
          role: 'system',
          content: 'You are BavaNexus AI Assistant. Provide clear, accurate, well-structured Markdown answers.'
        },
        ...messages
      ],
      temperature: 0.4
    }),
    signal
  });

  const data = (await response.json().catch(() => ({}))) as OpenAiChatResponse;
  if (!response.ok) {
    const detail = data.error?.message || `HTTP ${response.status} ${response.statusText}`;
    throw new Error(`${ctx.providerId} chat request failed: ${detail}`);
  }

  return {
    content: (data.choices?.[0]?.message?.content ?? '').trim() || 'Provider returned an empty response.',
    tokensUsed: Math.max(0, Math.round(data.usage?.total_tokens ?? 0))
  };
}

export async function fetchOpenAiCompatibleModels(
  ctx: AdapterCallContext,
  signal: AbortSignal
): Promise<string[]> {
  const url = `${ctx.baseUrl}/models`;
  const response = await ctx.fetchFn(url, {
    method: 'GET',
    headers: buildHeaders(ctx),
    signal
  });

  if (!response.ok) {
    throw new Error(`Endpoint returned HTTP ${response.status} while listing models`);
  }

  const data = (await response.json().catch(() => ({}))) as {
    data?: Array<{ id?: string }>;
  };

  const models = (data.data ?? [])
    .map((m) => m.id)
    .filter((id): id is string => typeof id === 'string' && id.trim().length > 0);

  return Array.from(new Set(models)).sort();
}

export async function testOpenAiCompatibleConnection(
  ctx: AdapterCallContext,
  signal: AbortSignal
): Promise<AdapterHealthResult> {
  const url = `${ctx.baseUrl}/models`;
  const response = await ctx.fetchFn(url, {
    method: 'GET',
    headers: buildHeaders(ctx),
    signal
  });

  if (!response.ok) {
    return {
      ok: false,
      message: `Endpoint returned HTTP ${response.status} (${response.statusText || 'error'})`
    };
  }

  return {
    ok: true,
    message: `Connected to ${ctx.baseUrl} (${ctx.model})`
  };
}
