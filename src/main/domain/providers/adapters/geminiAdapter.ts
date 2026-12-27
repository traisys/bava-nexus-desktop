import type { ProviderStepInput, ProviderStepResult } from '../types';
import {
  buildFinalStepResult,
  buildSystemPrompt,
  buildUserPrompt,
  type AdapterCallContext,
  type AdapterHealthResult
} from './httpClient';

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
  usageMetadata?: {
    totalTokenCount?: number;
  };
  error?: {
    message?: string;
  };
}

export async function runGeminiStep(
  ctx: AdapterCallContext,
  input: ProviderStepInput,
  signal: AbortSignal
): Promise<ProviderStepResult> {
  const url = `${ctx.baseUrl}/models/${encodeURIComponent(ctx.model)}:generateContent`;
  const response = await ctx.fetchFn(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(ctx.apiKey ? { 'x-goog-api-key': ctx.apiKey } : {})
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: buildSystemPrompt(input) }]
      },
      contents: [
        {
          role: 'user',
          parts: [{ text: buildUserPrompt(input) }]
        }
      ]
    }),
    signal
  });

  const data = (await response.json().catch(() => ({}))) as GeminiResponse;
  if (!response.ok) {
    const detail = data.error?.message || `HTTP ${response.status} ${response.statusText}`;
    throw new Error(`Gemini request failed: ${detail}`);
  }

  const text =
    data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? '')
      .join('\n') ?? '';
  const tokens = data.usageMetadata?.totalTokenCount ?? 0;
  return buildFinalStepResult(text, tokens);
}

export async function runGeminiChat(
  ctx: AdapterCallContext,
  messages: Array<{ role: 'user' | 'assistant'; content: string }>,
  signal: AbortSignal
): Promise<{ content: string; tokensUsed: number }> {
  const url = `${ctx.baseUrl}/models/${encodeURIComponent(ctx.model)}:generateContent`;
  const response = await ctx.fetchFn(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(ctx.apiKey ? { 'x-goog-api-key': ctx.apiKey } : {})
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [
          {
            text: 'You are BavaNexus AI Assistant. Provide clear, accurate, well-structured Markdown answers.'
          }
        ]
      },
      contents: messages.map((msg) => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }]
      }))
    }),
    signal
  });

  const data = (await response.json().catch(() => ({}))) as GeminiResponse;
  if (!response.ok) {
    const detail = data.error?.message || `HTTP ${response.status} ${response.statusText}`;
    throw new Error(`Gemini chat request failed: ${detail}`);
  }

  const text =
    data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? '')
      .join('\n') ?? '';

  return {
    content: text.trim() || 'Gemini returned an empty response.',
    tokensUsed: Math.max(0, Math.round(data.usageMetadata?.totalTokenCount ?? 0))
  };
}

export async function fetchGeminiModels(
  ctx: AdapterCallContext,
  signal: AbortSignal
): Promise<string[]> {
  const url = `${ctx.baseUrl}/models?pageSize=100`;
  const response = await ctx.fetchFn(url, {
    method: 'GET',
    headers: ctx.apiKey ? { 'x-goog-api-key': ctx.apiKey } : {},
    signal
  });

  if (!response.ok) {
    throw new Error(`Gemini API returned HTTP ${response.status} while listing models`);
  }

  const data = (await response.json().catch(() => ({}))) as {
    models?: Array<{ name?: string; supportedGenerationMethods?: string[] }>;
  };

  const models = (data.models ?? [])
    .filter((m) => {
      if (typeof m.name !== 'string') return false;
      const methods = m.supportedGenerationMethods;
      return !methods || methods.includes('generateContent');
    })
    .map((m) => (m.name as string).replace(/^models\//, ''))
    .filter((name) => name.length > 0);

  return Array.from(new Set(models)).sort((a, b) => b.localeCompare(a));
}

export async function testGeminiConnection(
  ctx: AdapterCallContext,
  signal: AbortSignal
): Promise<AdapterHealthResult> {
  const url = `${ctx.baseUrl}/models`;
  const response = await ctx.fetchFn(url, {
    method: 'GET',
    headers: ctx.apiKey ? { 'x-goog-api-key': ctx.apiKey } : {},
    signal
  });

  if (!response.ok) {
    return {
      ok: false,
      message: `Gemini API returned HTTP ${response.status} (${response.statusText || 'error'})`
    };
  }

  return {
    ok: true,
    message: `Connected to Google Gemini (${ctx.model})`
  };
}
