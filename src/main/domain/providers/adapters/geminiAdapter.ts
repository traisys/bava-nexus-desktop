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
