import { useState, type ReactElement } from 'react';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import AutorenewRoundedIcon from '@mui/icons-material/AutorenewRounded';
import FolderSpecialOutlinedIcon from '@mui/icons-material/FolderSpecialOutlined';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import {
  Box,
  Button,
  ButtonBase,
  Chip,
  InputBase,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { useI18n } from '../i18n/I18nProvider';

const COLLECTIONS = [
  { id: 'arch', name: 'Architecture Docs', docs: 4, chunks: 142 },
  { id: 'specs', name: 'Phase Specifications', docs: 3, chunks: 88 },
  { id: 'qa', name: 'QA & UAT Protocols', docs: 2, chunks: 46 }
];

const INDEXED_DOCS = [
  { name: 'OVERVIEW.md', format: 'Markdown', chunks: 42, status: 'Indexed' },
  { name: '0001-tech-stack-and-modular-architecture.md', format: 'Markdown', chunks: 36, status: 'Indexed' },
  { name: 'BavaNexus_Architecture_v2.pdf', format: 'PDF', chunks: 54, status: 'Indexed' },
  { name: 'design-tokens.json', format: 'JSON', chunks: 10, status: 'Indexed' }
];

const RETRIEVED_CHUNKS = [
  {
    source: 'docs/architecture/OVERVIEW.md · Chunk #12',
    score: '0.94',
    snippet:
      'Electron Main process hosts all core domain services, SQLite persistence, encrypted secrets (safeStorage), and security enforcement.'
  },
  {
    source: 'docs/adr/0001-tech-stack-and-modular-architecture.md · Chunk #04',
    score: '0.89',
    snippet:
      'Implement document parsing, chunking, and local vector indexing in TypeScript/Node.js rather than bundling a Python runtime inside the Windows .exe.'
  }
];

export function KnowledgeRagView(): ReactElement {
  const theme = useTheme();
  const { t } = useI18n();
  const [selectedCollection, setSelectedCollection] = useState<string>('arch');
  const [query, setQuery] = useState<string>('How does BavaNexus isolate Electron security and secrets?');

  return (
    <Box
      sx={{
        flex: 1,
        minHeight: 0,
        overflow: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: `${theme.custom.layout.panelGap}px`
      }}
    >
      <Paper
        sx={{
          px: 2.5,
          py: 2,
          border: 1,
          borderColor: 'border.subtle',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0
        }}
      >
        <Box>
          <Typography variant="h5">{t('knowledge.title')}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
            {t('knowledge.subtitle')}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button variant="contained" startIcon={<AddRoundedIcon />}>
            {t('knowledge.addDocs')}
          </Button>
          <Button
            variant="outlined"
            startIcon={<AutorenewRoundedIcon />}
            sx={{ borderColor: 'border.subtle' }}
          >
            {t('knowledge.reindex')}
          </Button>
        </Stack>
      </Paper>

      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: '280px 1fr' },
          gap: `${theme.custom.layout.panelGap}px`
        }}
      >
        <Paper sx={{ p: 2, border: 1, borderColor: 'border.subtle' }}>
          <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
            {t('knowledge.collections')}
          </Typography>
          <Stack spacing={1}>
            {COLLECTIONS.map((col) => {
              const selected = selectedCollection === col.id;
              return (
                <ButtonBase
                  key={col.id}
                  onClick={() => setSelectedCollection(col.id)}
                  sx={{
                    width: '100%',
                    p: 1.25,
                    textAlign: 'left',
                    borderRadius: `${theme.custom.radii.md}px`,
                    bgcolor: selected
                      ? alpha(theme.palette.primary.main, 0.14)
                      : 'surface.elevated',
                    border: 1,
                    borderColor: selected ? 'primary.main' : 'border.subtle',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.25
                  }}
                >
                  <FolderSpecialOutlinedIcon
                    sx={{ fontSize: 18, color: selected ? 'primary.light' : 'text.secondary' }}
                  />
                  <Box>
                    <Typography variant="body2" fontWeight={600}>
                      {col.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {col.docs} docs · {col.chunks} chunks
                    </Typography>
                  </Box>
                </ButtonBase>
              );
            })}
          </Stack>
        </Paper>

        <Stack spacing={`${theme.custom.layout.panelGap}px`} sx={{ minHeight: 0 }}>
          <Paper
            sx={{
              p: 1.5,
              border: 1,
              borderColor: 'border.subtle',
              display: 'flex',
              alignItems: 'center',
              gap: 1
            }}
          >
            <SearchRoundedIcon sx={{ color: 'text.secondary', ml: 0.5 }} />
            <InputBase
              fullWidth
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('knowledge.searchPlaceholder')}
              sx={{ fontSize: '0.86rem' }}
            />
            <Button variant="contained" size="small">
              {t('knowledge.searchBtn')}
            </Button>
          </Paper>

          <Paper sx={{ p: 2, border: 1, borderColor: 'border.subtle' }}>
            <Typography variant="subtitle2" sx={{ mb: 1.25 }}>
              {t('knowledge.indexedDocs')}
            </Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ color: 'text.secondary', borderColor: 'border.subtle' }}>
                    Document
                  </TableCell>
                  <TableCell sx={{ color: 'text.secondary', borderColor: 'border.subtle' }}>
                    Format
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{ color: 'text.secondary', borderColor: 'border.subtle' }}
                  >
                    Chunks
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{ color: 'text.secondary', borderColor: 'border.subtle' }}
                  >
                    Status
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {INDEXED_DOCS.map((doc) => (
                  <TableRow key={doc.name}>
                    <TableCell
                      sx={{
                        borderColor: 'border.subtle',
                        fontFamily: theme.custom.fontMono,
                        fontSize: '0.78rem'
                      }}
                    >
                      {doc.name}
                    </TableCell>
                    <TableCell sx={{ borderColor: 'border.subtle' }}>{doc.format}</TableCell>
                    <TableCell
                      align="right"
                      sx={{ borderColor: 'border.subtle', fontFamily: theme.custom.fontMono }}
                    >
                      {doc.chunks}
                    </TableCell>
                    <TableCell align="right" sx={{ borderColor: 'border.subtle' }}>
                      <Chip
                        size="small"
                        label={doc.status}
                        sx={{
                          fontSize: '0.72rem',
                          color: 'status.active',
                          bgcolor: alpha(theme.palette.status.active, 0.12)
                        }}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Paper>

          <Paper sx={{ p: 2, border: 1, borderColor: 'border.subtle', flex: 1 }}>
            <Typography variant="subtitle2" sx={{ mb: 1.25 }}>
              {t('knowledge.retrievedChunks')}
            </Typography>
            <Stack spacing={1.25}>
              {RETRIEVED_CHUNKS.map((chunk) => (
                <Box
                  key={chunk.source}
                  sx={{
                    p: 1.5,
                    borderRadius: `${theme.custom.radii.md}px`,
                    bgcolor: 'surface.elevated',
                    border: 1,
                    borderColor: 'border.subtle'
                  }}
                >
                  <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.75 }}>
                    <Typography
                      variant="caption"
                      sx={{ fontFamily: theme.custom.fontMono, color: 'primary.light' }}
                    >
                      {chunk.source}
                    </Typography>
                    <Chip
                      size="small"
                      label={`score ${chunk.score}`}
                      sx={{ fontFamily: theme.custom.fontMono, fontSize: '0.7rem', height: 20 }}
                    />
                  </Stack>
                  <Typography variant="body2" color="text.primary">
                    {chunk.snippet}
                  </Typography>
                </Box>
              ))}
            </Stack>
          </Paper>
        </Stack>
      </Box>
    </Box>
  );
}
