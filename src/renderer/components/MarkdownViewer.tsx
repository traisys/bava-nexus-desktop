import type { ReactElement, ReactNode } from 'react';
import {
  Box,
  Divider,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography
} from '@mui/material';
import { alpha, useTheme, type Theme } from '@mui/material/styles';

interface MarkdownViewerProps {
  content: string;
}

type MarkdownBlock =
  | { type: 'heading'; level: 1 | 2 | 3 | 4; text: string }
  | { type: 'code'; language: string; code: string }
  | { type: 'hr' }
  | { type: 'blockquote'; lines: string[] }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'paragraph'; text: string };

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  return /^\|?(\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?$/.test(trimmed);
}

export function parseMarkdownBlocks(markdown: string): MarkdownBlock[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (trimmed === '') {
      i += 1;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const language = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) {
        i += 1;
      }
      blocks.push({ type: 'code', language, code: codeLines.join('\n') });
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i += 1;
      continue;
    }

    // Headings (# to ####)
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1].length as 1 | 2 | 3 | 4;
      blocks.push({ type: 'heading', level, text: headingMatch[2].trim() });
      i += 1;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push({ type: 'blockquote', lines: quoteLines });
      continue;
    }

    // Markdown table
    if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(rawLine);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim() !== '') {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*+]\s+/, '').trim());
        i += 1;
      }
      blocks.push({ type: 'list', ordered: false, items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, '').trim());
        i += 1;
      }
      blocks.push({ type: 'list', ordered: true, items });
      continue;
    }

    // Paragraph (collect consecutive plain lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('>') &&
      !/^[-*+]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !/^(-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
    }
  }

  return blocks;
}

function renderInline(text: string, theme: Theme): ReactNode[] {
  const tokenRegex = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\)|\*[^*]+\*)/g;
  const parts: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null = tokenRegex.exec(text);
  let keyIdx = 0;

  while (match !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <Box
          key={`code-${keyIdx}`}
          component="code"
          sx={{
            px: 0.65,
            py: 0.15,
            borderRadius: `${theme.custom.radii.sm}px`,
            bgcolor: 'background.default',
            border: 1,
            borderColor: 'border.subtle',
            fontFamily: theme.custom.fontMono,
            fontSize: '0.8em',
            color: 'primary.light'
          }}
        >
          {token.slice(1, -1)}
        </Box>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <Box key={`bold-${keyIdx}`} component="strong" sx={{ color: 'text.primary', fontWeight: 700 }}>
          {token.slice(2, -2)}
        </Box>
      );
    } else if (token.startsWith('[') && token.includes('](')) {
      const labelMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (labelMatch) {
        parts.push(
          <Box
            key={`link-${keyIdx}`}
            component="span"
            title={labelMatch[2]}
            sx={{
              color: 'primary.light',
              textDecoration: 'underline',
              textDecorationColor: alpha(theme.palette.primary.main, 0.45),
              textUnderlineOffset: '2px'
            }}
          >
            {labelMatch[1]}
          </Box>
        );
      } else {
        parts.push(token);
      }
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <Box key={`em-${keyIdx}`} component="em" sx={{ fontStyle: 'italic' }}>
          {token.slice(1, -1)}
        </Box>
      );
    }

    lastIndex = match.index + token.length;
    keyIdx += 1;
    match = tokenRegex.exec(text);
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

export function MarkdownViewer({ content }: MarkdownViewerProps): ReactElement {
  const theme = useTheme();
  const blocks = parseMarkdownBlocks(content);

  return (
    <Box
      data-testid="markdown-viewer"
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 1.5,
        color: 'text.secondary',
        lineHeight: 1.65
      }}
    >
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'heading': {
            const variantMap = {
              1: 'h5',
              2: 'h6',
              3: 'subtitle1',
              4: 'subtitle2'
            } as const;
            return (
              <Typography
                key={`h-${index}`}
                variant={variantMap[block.level]}
                sx={{
                  color: 'text.primary',
                  fontWeight: 700,
                  mt: block.level === 1 ? 0 : 1,
                  pb: block.level <= 2 ? 0.5 : 0,
                  borderBottom: block.level <= 2 ? 1 : 0,
                  borderColor: 'border.subtle'
                }}
              >
                {renderInline(block.text, theme)}
              </Typography>
            );
          }

          case 'hr':
            return <Divider key={`hr-${index}`} sx={{ borderColor: 'border.subtle', my: 0.5 }} />;

          case 'code':
            return (
              <Box
                key={`code-${index}`}
                component="pre"
                sx={{
                  m: 0,
                  p: 1.5,
                  borderRadius: `${theme.custom.radii.md}px`,
                  bgcolor: 'background.default',
                  border: 1,
                  borderColor: 'border.subtle',
                  overflowX: 'auto',
                  fontFamily: theme.custom.fontMono,
                  fontSize: '0.78rem',
                  lineHeight: 1.55,
                  color: 'text.primary'
                }}
              >
                <code>{block.code}</code>
              </Box>
            );

          case 'blockquote':
            return (
              <Box
                key={`bq-${index}`}
                sx={{
                  pl: 1.75,
                  py: 0.75,
                  borderLeft: 3,
                  borderColor: 'primary.main',
                  bgcolor: alpha(theme.palette.primary.main, 0.06),
                  borderRadius: `0 ${theme.custom.radii.sm}px ${theme.custom.radii.sm}px 0`
                }}
              >
                {block.lines.map((line, lIdx) => (
                  <Typography key={`bql-${lIdx}`} variant="body2" color="text.secondary">
                    {renderInline(line, theme)}
                  </Typography>
                ))}
              </Box>
            );

          case 'list':
            return (
              <Box
                key={`list-${index}`}
                component={block.ordered ? 'ol' : 'ul'}
                sx={{
                  m: 0,
                  pl: 2.5,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 0.5
                }}
              >
                {block.items.map((item, itemIdx) => {
                  const checked = /^\[x\]\s+/i.test(item);
                  const unchecked = /^\[\s\]\s+/.test(item);
                  const cleanText =
                    checked || unchecked ? item.replace(/^\[[x\s]\]\s+/i, '') : item;
                  return (
                    <Box key={`li-${itemIdx}`} component="li" sx={{ fontSize: '0.86rem' }}>
                      {checked && (
                        <Box
                          component="span"
                          sx={{
                            mr: 0.75,
                            color: 'success.main',
                            fontFamily: theme.custom.fontMono,
                            fontWeight: 700
                          }}
                        >
                          [✓]
                        </Box>
                      )}
                      {unchecked && (
                        <Box
                          component="span"
                          sx={{
                            mr: 0.75,
                            color: 'text.disabled',
                            fontFamily: theme.custom.fontMono
                          }}
                        >
                          [ ]
                        </Box>
                      )}
                      {renderInline(cleanText, theme)}
                    </Box>
                  );
                })}
              </Box>
            );

          case 'table':
            return (
              <Box
                key={`tbl-${index}`}
                sx={{
                  overflowX: 'auto',
                  border: 1,
                  borderColor: 'border.subtle',
                  borderRadius: `${theme.custom.radii.md}px`
                }}
              >
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ bgcolor: 'surface.elevated' }}>
                      {block.headers.map((header, hIdx) => (
                        <TableCell
                          key={`th-${hIdx}`}
                          sx={{
                            color: 'text.primary',
                            fontWeight: 700,
                            fontSize: '0.78rem',
                            borderColor: 'border.subtle'
                          }}
                        >
                          {renderInline(header, theme)}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {block.rows.map((row, rIdx) => (
                      <TableRow key={`tr-${rIdx}`}>
                        {row.map((cell, cIdx) => (
                          <TableCell
                            key={`td-${cIdx}`}
                            sx={{
                              color: 'text.secondary',
                              fontSize: '0.78rem',
                              borderColor: 'border.subtle'
                            }}
                          >
                            {renderInline(cell, theme)}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Box>
            );

          case 'paragraph':
            return (
              <Typography key={`p-${index}`} variant="body2" color="text.secondary">
                {renderInline(block.text, theme)}
              </Typography>
            );
        }
      })}
    </Box>
  );
}
