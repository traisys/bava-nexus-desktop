import { describe, expect, it } from 'vitest';
import { sanitizePreferencesPatch, VIEW_IDS } from '@shared/types';
import { parseMarkdownBlocks } from '@renderer/components/MarkdownViewer';
import { BLUEPRINT_DOCS, BLUEPRINT_PHASES } from '@renderer/data/blueprintDocs';

describe('Help & Docs Center (Phase 3.5)', () => {
  it('registers help as a valid view and accepts it in preference patches', () => {
    expect(VIEW_IDS).toContain('help');
    expect(VIEW_IDS).toContain('chat');
    expect(VIEW_IDS.length).toBe(8);
    expect(sanitizePreferencesPatch({ activeView: 'help' })).toEqual({ activeView: 'help' });
    expect(sanitizePreferencesPatch({ activeView: 'chat' })).toEqual({ activeView: 'chat' });
  });

  it('bundles all curated engineering blueprint markdown documents', () => {
    expect(BLUEPRINT_DOCS.length).toBeGreaterThanOrEqual(10);
    const ids = BLUEPRINT_DOCS.map((doc) => doc.id);
    expect(ids).toContain('roadmap');
    expect(ids).toContain('agents');
    expect(ids).toContain('architecture-overview');
    expect(ids).toContain('spec-phase-3-5');
    expect(ids).toContain('spec-phase-4');

    for (const doc of BLUEPRINT_DOCS) {
      expect(doc.content.trim().length).toBeGreaterThan(100);
    }
  });

  it('marks Phase 0 through Phase 4 as completed roadmap milestones', () => {
    const doneIds = BLUEPRINT_PHASES.filter((phase) => phase.status === 'done').map((p) => p.id);
    expect(doneIds).toContain('phase-3-5');
    expect(doneIds).toContain('phase-4');
  });

  it('parses headings, code blocks, lists, blockquotes, and tables safely', () => {
    const sample = [
      '# Title',
      '',
      'Intro paragraph with `code` and **bold**.',
      '',
      '> Quoted note',
      '',
      '- [x] Completed item',
      '- [ ] Pending item',
      '',
      '| Col A | Col B |',
      '| --- | --- |',
      '| 1 | 2 |',
      '',
      '```ts',
      'const ok = true;',
      '```'
    ].join('\n');

    const blocks = parseMarkdownBlocks(sample);
    expect(blocks.map((b) => b.type)).toEqual([
      'heading',
      'paragraph',
      'blockquote',
      'list',
      'table',
      'code'
    ]);
  });
});
