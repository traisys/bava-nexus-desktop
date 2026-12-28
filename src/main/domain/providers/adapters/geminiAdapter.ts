import type { ProviderStepInput, ProviderStepResult } from '../types';
import {
  buildFinalStepResult,
  buildSystemPrompt,
  buildUserPrompt,
  type AdapterCallContext,
  type AdapterHealthResult
} from './httpClient';

interface GeminiPart {
  text?: string;
  functionCall?: {
    name?: string;
    args?: Record<string, unknown>;
  };
}

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: GeminiPart[];
    };
  }>;
  usageMetadata?: {
    totalTokenCount?: number;
  };
  error?: {
    message?: string;
  };
}

const GEMINI_TOOL_DECLARATIONS = [
  {
    functionDeclarations: [
      {
        name: 'list_dir',
        description:
          'List up to 80 files and subdirectories inside the active workspace folder. Prefer this over run_shell Get-ChildItem.',
        parameters: {
          type: 'OBJECT',
          properties: {
            path: { type: 'STRING', description: 'Relative directory path (default ".")' }
          }
        }
      },
      {
        name: 'read_file',
        description:
          'Read text content of a file inside the workspace. Automatically decodes UTF-8, Windows-1251, and extracts readable text from Word .doc and .docx documents. Always use read_file instead of run_shell Get-Content.',
        parameters: {
          type: 'OBJECT',
          properties: {
            path: { type: 'STRING', description: 'Relative file path inside the workspace' }
          },
          required: ['path']
        }
      },
      {
        name: 'search_files',
        description: 'Search text across files inside the workspace.',
        parameters: {
          type: 'OBJECT',
          properties: {
            query: { type: 'STRING', description: 'Case-insensitive text to search for' }
          },
          required: ['query']
        }
      },
      {
        name: 'write_file',
        description:
          'Create or overwrite a UTF-8 file inside the workspace. Always write complete, working file content.',
        parameters: {
          type: 'OBJECT',
          properties: {
            path: { type: 'STRING', description: 'Relative file path (e.g. "index.html", "css/style.css")' },
            content: { type: 'STRING', description: 'Full UTF-8 file content to write' }
          },
          required: ['path', 'content']
        }
      },
      {
        name: 'delete_file',
        description: 'Delete a file inside the workspace.',
        parameters: {
          type: 'OBJECT',
          properties: {
            path: { type: 'STRING', description: 'Relative file path to delete' }
          },
          required: ['path']
        }
      },
      {
        name: 'run_shell',
        description:
          'Run a PowerShell command inside the workspace root (e.g. build/test/verify). Do NOT use Get-Content to read .doc/.docx/text files — use read_file instead.',
        parameters: {
          type: 'OBJECT',
          properties: {
            command: { type: 'STRING', description: 'PowerShell command to execute' }
          },
          required: ['command']
        }
      },
      {
        name: 'rag_search',
        description: 'Search local Knowledge & RAG collections and return cited document chunks.',
        parameters: {
          type: 'OBJECT',
          properties: {
            query: { type: 'STRING', description: 'Semantic / keyword query to search local docs' }
          },
          required: ['query']
        }
      }
    ]
  }
];

export async function runGeminiStep(
  ctx: AdapterCallContext,
  input: ProviderStepInput,
  signal: AbortSignal
): Promise<ProviderStepResult> {
  const url = `${ctx.baseUrl}/models/${encodeURIComponent(ctx.model)}:generateContent`;
  const toolPrompt = [
    buildSystemPrompt(input),
    'You have real workspace tools: list_dir, read_file, search_files, write_file, delete_file, run_shell.',
    'Use write_file to create or edit files directly in the workspace rather than only pasting code in chat.',
    'Execute one tool call per step when building or inspecting files; when all requested files are complete and verified, reply with a concise summary and no tool call.'
  ].join(' ');

  const response = await ctx.fetchFn(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(ctx.apiKey ? { 'x-goog-api-key': ctx.apiKey } : {})
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: toolPrompt }]
      },
      tools: GEMINI_TOOL_DECLARATIONS,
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

  const parts = data.candidates?.[0]?.content?.parts ?? [];
  const tokens = Math.max(0, Math.round(data.usageMetadata?.totalTokenCount ?? 0));
  const text = parts
    .map((part) => part.text ?? '')
    .filter((t) => t.trim().length > 0)
    .join('\n');

  const fnCall = parts.find((part) => part.functionCall?.name)?.functionCall;
  if (fnCall?.name) {
    return {
      assistantText: text || `Executing tool \`${fnCall.name}\`...`,
      toolCall: {
        toolName: fnCall.name,
        args: fnCall.args ?? {}
      },
      done: false,
      tokensUsed: tokens
    };
  }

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
