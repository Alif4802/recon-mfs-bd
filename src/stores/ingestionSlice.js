/**
 * ingestionSlice
 * -------------------------------------------------------------------------
 * Tracks the *upload/parse* lifecycle only — which files have landed, whether
 * they're still being parsed, and any row-level warnings raised while parsing.
 *
 * Deliberately does NOT hold the parsed transaction rows themselves — those
 * live in `transactionSlice` once parsing succeeds. Keeping this slice narrow
 * means components that only care about "is upload in progress" (e.g. the
 * DropZone spinner) never re-render when the much larger transaction dataset
 * changes downstream.
 */
export const createIngestionSlice = (set, get) => ({
  ingestion: {
    // One entry per dropped file: { id, name, provider, sizeBytes, status, rowCount }
    files: [],
    // Row-level issues surfaced during parsing (bad date, missing column, etc.)
    warnings: [],
    isParsing: false,
    // SHA-256 hashes of every file successfully ingested this session, so a
    // re-dropped statement can be caught before it double-counts every row.
    fileHashes: [],
    // Custom column mappings: provider -> { schemaKey: rawHeaderName }
    columnMappings: {},
  },

  ingestionActions: {
    setColumnMapping: (provider, mapping) =>
      set((state) => ({
        ingestion: {
          ...state.ingestion,
          columnMappings: {
            ...state.ingestion.columnMappings,
            [provider]: mapping,
          },
        },
      })),

    beginFileParse: (fileMeta) =>
      set((state) => ({
        ingestion: {
          ...state.ingestion,
          isParsing: true,
          files: [...state.ingestion.files, { ...fileMeta, status: 'parsing' }],
        },
      })),

    completeFileParse: (fileId, { rowCount }) =>
      set((state) => ({
        ingestion: {
          ...state.ingestion,
          isParsing: state.ingestion.files.some(
            (f) => f.id !== fileId && f.status === 'parsing'
          ),
          files: state.ingestion.files.map((f) =>
            f.id === fileId ? { ...f, status: 'ready', rowCount } : f
          ),
        },
      })),

    failFileParse: (fileId, errorMessage) =>
      set((state) => ({
        ingestion: {
          ...state.ingestion,
          isParsing: state.ingestion.files.some(
            (f) => f.id !== fileId && f.status === 'parsing'
          ),
          files: state.ingestion.files.map((f) =>
            f.id === fileId ? { ...f, status: 'error', errorMessage } : f
          ),
        },
      })),

    isDuplicateFile: (hash) => get().ingestion.fileHashes.includes(hash),

    registerFileHash: (hash) =>
      set((state) => ({
        ingestion: { ...state.ingestion, fileHashes: [...state.ingestion.fileHashes, hash] },
      })),

    pushWarning: (warning) =>
      set((state) => ({
        ingestion: {
          ...state.ingestion,
          warnings: [...state.ingestion.warnings, warning],
        },
      })),

    dismissWarning: (warningId) =>
      set((state) => ({
        ingestion: {
          ...state.ingestion,
          warnings: state.ingestion.warnings.filter((w) => w.id !== warningId),
        },
      })),

    resetIngestion: () =>
      set(() => ({
        ingestion: { files: [], warnings: [], isParsing: false, fileHashes: [], columnMappings: {} },
      })),
  },
});
