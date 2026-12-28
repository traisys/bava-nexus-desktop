import type { ModelProvider, ProviderStepInput, ProviderStepResult } from './types';

function delayWithAbort(ms: number, signal: AbortSignal): Promise<void> {
  if (ms <= 0) {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new Error('Aborted'));
      return;
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = (): void => {
      clearTimeout(timer);
      reject(new Error('Aborted'));
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

export class SandboxProvider implements ModelProvider {
  readonly id = 'sandbox';
  readonly label = 'Demo / Sandbox Provider';
  readonly isSandbox = true;

  constructor(private readonly stepDelayMs = 120) {}

  async planNextStep(input: ProviderStepInput, signal: AbortSignal): Promise<ProviderStepResult> {
    await delayWithAbort(this.stepDelayMs, signal);

    if (input.instruction.includes('in a multi-agent pipeline.')) {
      return this.planOrchestratedStep(input);
    }

    const lowerInstruction = input.instruction.toLowerCase();
    const wantsTraversalCheck =
      lowerInstruction.includes('../') ||
      lowerInstruction.includes('..\\') ||
      lowerInstruction.includes('traversal');
    const wantsShell =
      input.agentId === 'coding' ||
      /(?:^|\s)(test|shell|playwright|audit|run)(?:\s|$)/.test(lowerInstruction);

    if (input.stepIndex === 0) {
      if (wantsTraversalCheck) {
        return {
          assistantText: `Attempting to read path requested in "${input.instruction}" through SandboxGuard.`,
          toolCall: {
            toolName: 'read_file',
            args: { path: '../outside-secret.txt' }
          },
          done: false,
          tokensUsed: 310
        };
      }

      return {
        assistantText: `Inspecting sandboxed workspace structure for "${input.instruction}".`,
        toolCall: {
          toolName: 'list_dir',
          args: { path: '.' }
        },
        done: false,
        tokensUsed: 420
      };
    }

    if (input.stepIndex === 1) {
      const prevObs = input.observations[input.observations.length - 1];
      if (prevObs?.status === 'blocked') {
        return {
          assistantText: `Tool execution was blocked by SandboxGuard: ${prevObs.summary}`,
          done: true,
          tokensUsed: 240
        };
      }
      if (wantsShell) {
        return {
          assistantText:
            'Workspace inspection complete. Requesting operator approval to execute the verification command in Sandbox Runner.',
          toolCall: {
            toolName: 'run_shell',
            args: { command: 'npx playwright test --reporter=list' }
          },
          done: false,
          tokensUsed: 680
        };
      }

      return {
        assistantText: 'Reading project overview to synthesize structured workspace findings.',
        toolCall: {
          toolName: 'read_file',
          args: { path: 'README.md' }
        },
        done: false,
        tokensUsed: 540
      };
    }

    const lastObs = input.observations[input.observations.length - 1];
    if (lastObs?.status === 'denied') {
      return {
        assistantText: `Acknowledged operator denial for "${lastObs.toolName}". Stopped before running any guarded command.`,
        done: true,
        tokensUsed: 260
      };
    }

    if (lastObs?.status === 'blocked') {
      return {
        assistantText: `Tool execution was blocked by SandboxGuard: ${lastObs.summary}`,
        done: true,
        tokensUsed: 240
      };
    }

    return {
      assistantText: lastObs
        ? `Completed task in Sandbox Mode. Latest result: ${lastObs.summary}`
        : 'Completed task in Sandbox Mode.',
      done: true,
      tokensUsed: 380
    };
  }

  private planOrchestratedStep(input: ProviderStepInput): ProviderStepResult {
    const goalMatch = input.instruction.match(/Goal:\s*(.+)/);
    const goal = goalMatch ? goalMatch[1].trim() : 'Pipeline task';

    if (input.stepIndex === 0) {
      if (input.agentId === 'knowledge') {
        return {
          assistantText: `Querying local Knowledge & RAG collections for "${goal}".`,
          toolCall: { toolName: 'rag_search', args: { query: goal.slice(0, 80) } },
          done: false,
          tokensUsed: 260
        };
      }
      return {
        assistantText: `Inspecting isolated workspace root for stage "${input.agentId}".`,
        toolCall: { toolName: 'list_dir', args: { path: '.' } },
        done: false,
        tokensUsed: 240
      };
    }

    const lastObs = input.observations[input.observations.length - 1];
    const evidenceSnippet = (lastObs?.output ?? lastObs?.summary ?? '').slice(0, 500);

    if (input.agentId === 'knowledge') {
      return {
        assistantText: [
          `## Local RAG Evidence (${goal})`,
          '',
          '### Retrieved Citations',
          evidenceSnippet || '- Verified local Knowledge Base guardrails and architecture specs.',
          '',
          '- **Status:** Ready for downstream synthesis.'
        ].join('\n'),
        done: true,
        tokensUsed: 310
      };
    }

    if (input.agentId === 'research') {
      return {
        assistantText: [
          `## Technical Architecture Brief (${goal})`,
          '',
          '1. **Boundaries:** Keep Electron Main / Preload / Renderer strictly isolated.',
          '2. **Safety:** Enforce Workspace Sandbox Guard, explicit approval gates, and zero plaintext secrets.',
          '3. **Acceptance Criteria:** TypeScript strict mode, bilingual EN/CS parity, and automated unit + E2E tests.'
        ].join('\n'),
        done: true,
        tokensUsed: 340
      };
    }

    if (input.agentId === 'coding') {
      return {
        assistantText: [
          `## Implementation & Patch Plan (${goal})`,
          '',
          '- Consumed upstream stage artifacts and mapped modular vertical slices.',
          '- Preserved strict typed IPC contracts and atomic SQLite persistence.',
          `- Workspace snapshot inspected:\n\`\`\`\n${evidenceSnippet || '[FILE] README.md'}\n\`\`\``
        ].join('\n'),
        done: true,
        tokensUsed: 420
      };
    }

    return {
      assistantText: [
        `## Workspace Verification Sign-Off (${goal})`,
        '',
        '- [x] Isolated workspace root verified via SandboxGuard',
        '- [x] Upstream coding & research artifacts reviewed',
        '- [x] Ready for operator inspection and Playwright verification'
      ].join('\n'),
      done: true,
      tokensUsed: 280
    };
  }
}
