import { useCallback, useEffect, useState, type ReactElement } from 'react';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import AutorenewRoundedIcon from '@mui/icons-material/AutorenewRounded';
import CreateNewFolderOutlinedIcon from '@mui/icons-material/CreateNewFolderOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import FolderSpecialOutlinedIcon from '@mui/icons-material/FolderSpecialOutlined';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import {
  Alert,
  Box,
  Button,
  ButtonBase,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputBase,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import type { RagCollection, RagDocument, RagSearchHit } from '@shared/ragTypes';
import { useI18n } from '../i18n/I18nProvider';

function inferFormatLabel(fileName: string): string {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.md')) return 'Markdown';
  if (lower.endsWith('.pdf')) return 'PDF';
  if (lower.endsWith('.json')) return 'JSON';
  if (lower.endsWith('.csv')) return 'CSV';
  if (lower.endsWith('.txt')) return 'Text';
  if (/\.(ts|tsx|js|jsx|html|css|yaml|yml)$/.test(lower)) return 'Code';
  return 'Document';
}

export function KnowledgeRagView(): ReactElement {
  const theme = useTheme();
  const { t } = useI18n();

  const [collections, setCollections] = useState<RagCollection[]>([]);
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>('');
  const [documents, setDocuments] = useState<RagDocument[]>([]);
  const [query, setQuery] = useState<string>('safeStorage');
  const [hits, setHits] = useState<RagSearchHit[]>([]);
  const [busy, setBusy] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Create collection dialog
  const [createOpen, setCreateOpen] = useState<boolean>(false);
  const [newColName, setNewColName] = useState<string>('');
  const [newColDesc, setNewColDesc] = useState<string>('');

  const loadCollectionDetails = useCallback(async (colId: string, searchQuery?: string) => {
    const api = window.bavaNexus?.rag;
    if (!api || !colId) return;
    const docs = await api.listDocuments(colId);
    setDocuments(docs);
    const q = (searchQuery ?? '').trim();
    if (q) {
      const results = await api.search({ query: q, collectionId: colId, topK: 6 });
      setHits(results);
    } else {
      setHits([]);
    }
  }, []);

  const refreshCollections = useCallback(
    async (preferId?: string) => {
      const api = window.bavaNexus?.rag;
      if (!api) return;
      const loaded = await api.listCollections();
      setCollections(loaded);
      const nextId =
        (preferId && loaded.some((c) => c.id === preferId) ? preferId : null) ??
        (selectedCollectionId && loaded.some((c) => c.id === selectedCollectionId)
          ? selectedCollectionId
          : null) ??
        loaded[0]?.id ??
        '';
      setSelectedCollectionId(nextId);
      if (nextId) {
        await loadCollectionDetails(nextId, query);
      } else {
        setDocuments([]);
        setHits([]);
      }
    },
    [loadCollectionDetails, query, selectedCollectionId]
  );

  useEffect(() => {
    void refreshCollections();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectCollection = async (colId: string): Promise<void> => {
    setSelectedCollectionId(colId);
    setErrorMsg(null);
    await loadCollectionDetails(colId, query);
  };

  const handleSearch = async (): Promise<void> => {
    const api = window.bavaNexus?.rag;
    const trimmed = query.trim();
    if (!api || !trimmed) {
      setHits([]);
      return;
    }
    setErrorMsg(null);
    try {
      const results = await api.search({
        query: trimmed,
        collectionId: selectedCollectionId || undefined,
        topK: 8
      });
      setHits(results);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    }
  };

  const handleAddDocs = async (): Promise<void> => {
    const api = window.bavaNexus?.rag;
    if (!api || !selectedCollectionId || busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const added = await api.addDocumentsDialog(selectedCollectionId);
      if (added.length > 0) {
        await refreshCollections(selectedCollectionId);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleReindex = async (): Promise<void> => {
    const api = window.bavaNexus?.rag;
    if (!api || !selectedCollectionId || busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await api.reindexCollection(selectedCollectionId);
      await refreshCollections(selectedCollectionId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCollection = async (): Promise<void> => {
    const api = window.bavaNexus?.rag;
    if (!api || newColName.trim().length === 0) return;
    setErrorMsg(null);
    try {
      const created = await api.createCollection(newColName.trim(), newColDesc.trim());
      setCreateOpen(false);
      setNewColName('');
      setNewColDesc('');
      await refreshCollections(created.id);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    }
  };

  const handleDeleteCollection = async (colId: string): Promise<void> => {
    const api = window.bavaNexus?.rag;
    if (!api) return;
    await api.deleteCollection(colId);
    await refreshCollections();
  };

  const handleDeleteDocument = async (docId: string): Promise<void> => {
    const api = window.bavaNexus?.rag;
    if (!api) return;
    await api.deleteDocument(docId);
    await refreshCollections(selectedCollectionId);
  };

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
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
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
          <Button
            variant="contained"
            data-testid="rag-add-docs-btn"
            disabled={!selectedCollectionId || busy}
            onClick={() => void handleAddDocs()}
            startIcon={<AddRoundedIcon />}
          >
            {t('knowledge.addDocs')}
          </Button>
          <Button
            variant="outlined"
            data-testid="rag-reindex-btn"
            disabled={!selectedCollectionId || busy}
            onClick={() => void handleReindex()}
            startIcon={<AutorenewRoundedIcon />}
            sx={{ borderColor: 'border.subtle' }}
          >
            {t('knowledge.reindex')}
          </Button>
        </Stack>
      </Paper>

      {errorMsg && (
        <Alert severity="error" onClose={() => setErrorMsg(null)}>
          {errorMsg}
        </Alert>
      )}

      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: '290px 1fr' },
          gap: `${theme.custom.layout.panelGap}px`
        }}
      >
        {/* Left Collections List */}
        <Paper sx={{ p: 2, border: 1, borderColor: 'border.subtle', display: 'flex', flexDirection: 'column', gap: 1.25 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="subtitle2">{t('knowledge.collections')}</Typography>
            <Button
              size="small"
              variant="text"
              data-testid="rag-new-collection-btn"
              startIcon={<CreateNewFolderOutlinedIcon sx={{ fontSize: 15 }} />}
              onClick={() => setCreateOpen(true)}
              sx={{ minWidth: 0, px: 0.75, fontSize: '0.72rem' }}
            >
              {t('knowledge.newCollection')}
            </Button>
          </Stack>

          <Stack spacing={1}>
            {collections.map((col) => {
              const selected = selectedCollectionId === col.id;
              return (
                <Box
                  key={col.id}
                  data-testid={`rag-collection-${col.id}`}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    borderRadius: `${theme.custom.radii.md}px`,
                    bgcolor: selected
                      ? alpha(theme.palette.primary.main, 0.14)
                      : 'surface.elevated',
                    border: 1,
                    borderColor: selected ? 'primary.main' : 'border.subtle'
                  }}
                >
                  <ButtonBase
                    onClick={() => void handleSelectCollection(col.id)}
                    sx={{
                      flex: 1,
                      minWidth: 0,
                      p: 1.25,
                      textAlign: 'left',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1.25
                    }}
                  >
                    <FolderSpecialOutlinedIcon
                      sx={{ fontSize: 18, color: selected ? 'primary.light' : 'text.secondary', flexShrink: 0 }}
                    />
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" fontWeight={600} noWrap>
                        {col.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" noWrap display="block">
                        {col.documentCount} docs · {col.chunkCount} chunks
                      </Typography>
                    </Box>
                  </ButtonBase>

                  {collections.length > 1 && (
                    <Tooltip title={t('knowledge.deleteCollection')}>
                      <IconButton
                        size="small"
                        onClick={() => void handleDeleteCollection(col.id)}
                        sx={{ mr: 0.5, color: 'text.secondary' }}
                      >
                        <DeleteOutlineOutlinedIcon sx={{ fontSize: 15 }} />
                      </IconButton>
                    </Tooltip>
                  )}
                </Box>
              );
            })}
          </Stack>
        </Paper>

        {/* Right Search + Docs + Citations */}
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
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  void handleSearch();
                }
              }}
              inputProps={{ 'data-testid': 'rag-search-input' }}
              placeholder={t('knowledge.searchPlaceholder')}
              sx={{ fontSize: '0.86rem' }}
            />
            <Button
              variant="contained"
              size="small"
              data-testid="rag-search-btn"
              onClick={() => void handleSearch()}
            >
              {t('knowledge.searchBtn')}
            </Button>
          </Paper>

          <Paper sx={{ p: 2, border: 1, borderColor: 'border.subtle' }}>
            <Typography variant="subtitle2" sx={{ mb: 1.25 }}>
              {t('knowledge.indexedDocs')} ({documents.length})
            </Typography>
            {documents.length === 0 ? (
              <Typography variant="caption" color="text.secondary">
                {t('knowledge.noDocs')}
              </Typography>
            ) : (
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ color: 'text.secondary', borderColor: 'border.subtle' }}>
                      {t('knowledge.col.document')}
                    </TableCell>
                    <TableCell sx={{ color: 'text.secondary', borderColor: 'border.subtle' }}>
                      {t('knowledge.col.format')}
                    </TableCell>
                    <TableCell
                      align="right"
                      sx={{ color: 'text.secondary', borderColor: 'border.subtle' }}
                    >
                      {t('knowledge.col.chunks')}
                    </TableCell>
                    <TableCell
                      align="right"
                      sx={{ color: 'text.secondary', borderColor: 'border.subtle' }}
                    >
                      {t('knowledge.col.status')}
                    </TableCell>
                    <TableCell
                      align="right"
                      sx={{ color: 'text.secondary', borderColor: 'border.subtle', width: 42 }}
                    />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {documents.map((doc) => (
                    <TableRow key={doc.id}>
                      <TableCell
                        sx={{
                          borderColor: 'border.subtle',
                          fontFamily: theme.custom.fontMono,
                          fontSize: '0.78rem'
                        }}
                      >
                        {doc.fileName}
                      </TableCell>
                      <TableCell sx={{ borderColor: 'border.subtle' }}>
                        {inferFormatLabel(doc.fileName)}
                      </TableCell>
                      <TableCell
                        align="right"
                        sx={{ borderColor: 'border.subtle', fontFamily: theme.custom.fontMono }}
                      >
                        {doc.chunkCount}
                      </TableCell>
                      <TableCell align="right" sx={{ borderColor: 'border.subtle' }}>
                        <Chip
                          size="small"
                          label={t('knowledge.indexed')}
                          sx={{
                            fontSize: '0.72rem',
                            color: 'status.active',
                            bgcolor: alpha(theme.palette.status.active, 0.12)
                          }}
                        />
                      </TableCell>
                      <TableCell align="right" sx={{ borderColor: 'border.subtle' }}>
                        <IconButton
                          size="small"
                          onClick={() => void handleDeleteDocument(doc.id)}
                          sx={{ color: 'text.secondary' }}
                        >
                          <DeleteOutlineOutlinedIcon sx={{ fontSize: 15 }} />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Paper>

          <Paper sx={{ p: 2, border: 1, borderColor: 'border.subtle', flex: 1 }}>
            <Typography variant="subtitle2" sx={{ mb: 1.25 }}>
              {t('knowledge.retrievedChunks')} ({hits.length})
            </Typography>
            {hits.length === 0 ? (
              <Typography variant="caption" color="text.secondary">
                {t('knowledge.noHits')}
              </Typography>
            ) : (
              <Stack spacing={1.25}>
                {hits.map((hit) => (
                  <Box
                    key={hit.chunkId}
                    data-testid="rag-hit-card"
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
                        {hit.fileName} · Chunk #{hit.chunkIndex + 1}
                      </Typography>
                      <Chip
                        size="small"
                        label={`score ${hit.score.toFixed(2)}`}
                        sx={{ fontFamily: theme.custom.fontMono, fontSize: '0.7rem', height: 20 }}
                      />
                    </Stack>
                    <Typography
                      variant="body2"
                      color="text.primary"
                      sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}
                    >
                      {hit.content}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            )}
          </Paper>
        </Stack>
      </Box>

      {/* Create Collection Dialog */}
      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{
          sx: {
            bgcolor: 'background.paper',
            border: 1,
            borderColor: 'border.strong',
            borderRadius: `${theme.custom.radii.panel}px`
          }
        }}
      >
        <DialogTitle>{t('knowledge.newCollection')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              size="small"
              fullWidth
              autoFocus
              label={t('knowledge.collectionName')}
              value={newColName}
              onChange={(e) => setNewColName(e.target.value)}
              inputProps={{ 'data-testid': 'rag-new-collection-input' }}
            />
            <TextField
              size="small"
              fullWidth
              label={t('knowledge.collectionDesc')}
              value={newColDesc}
              onChange={(e) => setNewColDesc(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setCreateOpen(false)}>{t('providers.dialog.cancel')}</Button>
          <Button
            variant="contained"
            data-testid="rag-create-collection-submit"
            disabled={newColName.trim().length === 0}
            onClick={() => void handleCreateCollection()}
          >
            {t('knowledge.createBtn')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
