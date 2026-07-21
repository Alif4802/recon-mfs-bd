import { useCallback, useState } from 'react';
import { UploadCloud, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useAppStore } from '../../stores';
import { hashFile } from '../../utils/fileHash';
import { detectProvider } from '../../parsers/detectProvider';
import { parseBkashStatement } from '../../parsers/adapters/bkashAdapter';
import { parseNagadStatement } from '../../parsers/adapters/nagadAdapter';
import { parseRocketStatement } from '../../parsers/adapters/rocketAdapter';
import { parseInternalOrderLog } from '../../parsers/adapters/internalLogAdapter';
import { parseFile } from '../../parsers';
import ColumnMapper from './ColumnMapper';
import PdfPasswordModal from './PdfPasswordModal';

const PARSERS = {
  bkash: parseBkashStatement,
  nagad: parseNagadStatement,
  rocket: parseRocketStatement,
  internal: parseInternalOrderLog,
};

const LABELS = {
  bkash: 'bKash statement',
  nagad: 'Nagad statement',
  rocket: 'Rocket statement',
  internal: 'Internal order log',
};

/** Checks if a file requires manual column mapping by inspecting header row */
function isMappingRequired(headerRow, provider) {
  const normalized = headerRow.map((h) => h.trim().toLowerCase());
  
  if (provider === 'bkash') {
    const hasDateTime = normalized.includes('date & time');
    const hasDetails = normalized.includes('transaction details');
    if (hasDateTime && hasDetails) {
      return false;
    }
  }
  
  const rules = {
    trxId: {
      bkash: ['transaction id', 'trxid', 'trx id'],
      nagad: ['transaction reference', 'txnid', 'reference no'],
      rocket: ['transaction id', 'txnid', 'reference'],
      internal: ['buyer txnid', 'txnid', 'transaction id'],
    },
    amount: {
      bkash: ['amount', 'credit'],
      nagad: ['amount'],
      rocket: ['amount', 'credit'],
      internal: ['expected amount', 'amount'],
    },
    timestamp: {
      bkash: ['date', 'date/time', 'transaction date'],
      nagad: ['date', 'date/time', 'transaction date'],
      rocket: ['date', 'date/time', 'transaction date'],
      internal: ['order date', 'date'],
    },
  };

  const hasTrx = rules.trxId[provider].some((t) =>
    normalized.some((h) => h === t || h.includes(t))
  );
  const hasAmt = rules.amount[provider].some((t) =>
    normalized.some((h) => h === t || h.includes(t))
  );
  const hasTime = rules.timestamp[provider].some((t) =>
    normalized.some((h) => h === t || h.includes(t))
  );

  return !hasTrx || !hasAmt || !hasTime;
}

/**
 * DropZone
 * -------------------------------------------------------------------------
 * One lane of the Ingestion Panel, fixed to a single expected provider.
 * Flow: hash-check (dedup) -> parse (CSV or XLSX or PDF) -> header-sniff validate
 * against the expected provider -> adapter -> normalized Transaction[] ->
 * pushed into `transactionSlice`.
 *
 * @param {{ provider: 'bkash'|'nagad'|'rocket'|'internal' }} props
 */
export default function DropZone({ provider }) {
  const [isDragging, setIsDragging] = useState(false);
  const [lastResult, setLastResult] = useState(null); // { status: 'ok'|'error', message, rowCount }
  const [pendingFile, setPendingFile] = useState(null); // { file, fileId, hash, headers, rawRows }
  const [pendingPdfFile, setPendingPdfFile] = useState(null); // { file, fileId, hash }
  const [pdfPasswordError, setPdfPasswordError] = useState(null); // { needsPassword, isInvalidPassword }

  const { isDuplicateFile, registerFileHash, beginFileParse, completeFileParse, failFileParse, pushWarning, setColumnMapping } =
    useAppStore((s) => s.ingestionActions);
  const columnMapping = useAppStore((s) => s.ingestion.columnMappings[provider]);
  const { setOrders, appendPayouts } = useAppStore((s) => s.transactionActions);
  const existingOrders = useAppStore((s) => s.transactions.orders);

  const processRowsWithMapping = useCallback(
    (rawRows, mapping, fileId, hash) => {
      const parsedRows = PARSERS[provider](rawRows, mapping);

      if (provider === 'internal') {
        setOrders([...existingOrders, ...parsedRows]);
      } else {
        appendPayouts(provider, parsedRows);
      }

      registerFileHash(hash);
      completeFileParse(fileId, { rowCount: parsedRows.length });
      setLastResult({ status: 'ok', rowCount: parsedRows.length });
    },
    [provider, existingOrders, setOrders, appendPayouts, registerFileHash, completeFileParse]
  );

  const handleFiles = useCallback(
    async (fileList) => {
      const file = fileList[0];
      if (!file) return;

      const fileId = `${provider}-${file.name}-${file.size}`;
      const hash = await hashFile(file);

      if (isDuplicateFile(hash)) {
        setLastResult({ status: 'error', message: 'This exact file was already ingested.' });
        return;
      }

      beginFileParse({ id: fileId, name: file.name, provider, sizeBytes: file.size });

      try {
        const rawRows = await parseFile(file, undefined, provider);
        if (rawRows.length === 0) throw new Error('No rows found in file.');

        const headerRow = Object.keys(rawRows[0]);
        const detected = detectProvider(headerRow);
        if (detected && detected !== provider) {
          pushWarning({
            id: `${fileId}-mismatch`,
            message: `This looks like a ${LABELS[detected]}, not a ${LABELS[provider]}. Continuing anyway — double-check the result.`,
          });
        }

        // Interrupt ingestion if manual mapping is required and hasn't been set yet
        const hasStoredMapping = !!columnMapping;
        if (!hasStoredMapping && isMappingRequired(headerRow, provider)) {
          setPendingFile({ file, fileId, hash, headers: headerRow, rawRows });
          return;
        }

        // Proceed directly if columns are auto-detected or mapping is already stored
        processRowsWithMapping(rawRows, columnMapping, fileId, hash);
      } catch (err) {
        if (err.needsPassword) {
          setPendingPdfFile({ file, fileId, hash });
          setPdfPasswordError({ needsPassword: true, isInvalidPassword: err.isInvalidPassword });
          return;
        }
        failFileParse(fileId, err.message);
        setLastResult({ status: 'error', message: err.message });
      }
    },
    [provider, isDuplicateFile, beginFileParse, failFileParse, pushWarning, columnMapping, processRowsWithMapping]
  );

  const handlePasswordSubmit = useCallback(
    async (password) => {
      if (!pendingPdfFile) return;
      const { file, fileId, hash } = pendingPdfFile;

      try {
        const rawRows = await parseFile(file, password, provider);
        password = ''; // Clear from local reference memory

        if (rawRows.length === 0) throw new Error('No rows found in file.');

        const headerRow = Object.keys(rawRows[0] || {});
        const hasStoredMapping = !!columnMapping;

        if (!hasStoredMapping && isMappingRequired(headerRow, provider)) {
          setPendingFile({ file, fileId, hash, headers: headerRow, rawRows });
          setPendingPdfFile(null);
          setPdfPasswordError(null);
          return;
        }

        processRowsWithMapping(rawRows, columnMapping, fileId, hash);
        setPendingPdfFile(null);
        setPdfPasswordError(null);
      } catch (err) {
        password = ''; // Clear key memory
        if (err.needsPassword) {
          setPdfPasswordError({ needsPassword: true, isInvalidPassword: true });
        } else {
          failFileParse(fileId, err.message);
          setLastResult({ status: 'error', message: err.message });
          setPendingPdfFile(null);
          setPdfPasswordError(null);
        }
      }
    },
    [pendingPdfFile, provider, columnMapping, processRowsWithMapping, failFileParse]
  );

  const handlePasswordCancel = useCallback(() => {
    if (pendingPdfFile) {
      failFileParse(pendingPdfFile.fileId, 'PDF unlock cancelled by user.');
    }
    setPendingPdfFile(null);
    setPdfPasswordError(null);
  }, [pendingPdfFile, failFileParse]);

  const handleConfirmMapping = useCallback(
    (mapping) => {
      if (!pendingFile) return;
      const { fileId, hash, rawRows } = pendingFile;

      setColumnMapping(provider, mapping);
      try {
        processRowsWithMapping(rawRows, mapping, fileId, hash);
      } catch (err) {
        failFileParse(fileId, err.message);
        setLastResult({ status: 'error', message: err.message });
      } finally {
        setPendingFile(null);
      }
    },
    [pendingFile, provider, setColumnMapping, processRowsWithMapping, failFileParse]
  );

  const handleCancelMapping = useCallback(() => {
    if (pendingFile) {
      failFileParse(pendingFile.fileId, 'Mapping cancelled by user.');
    }
    setPendingFile(null);
  }, [pendingFile, failFileParse]);

  if (pendingFile) {
    return (
      <ColumnMapper
        headers={pendingFile.headers}
        provider={provider}
        fileName={pendingFile.file.name}
        onConfirm={handleConfirmMapping}
        onCancel={handleCancelMapping}
      />
    );
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      className={`rounded-ledger border-2 border-dashed p-4 text-center transition-colors
        ${isDragging ? 'border-taka bg-taka-light' : 'border-paper-line bg-paper-raised'}`}
    >
      <label className="flex cursor-pointer flex-col items-center gap-1.5">
        <input
          type="file"
          accept=".csv,.xlsx,.xls,.pdf"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <UploadCloud className="h-6 w-6 text-ink-faint" />
        <span className="text-sm font-medium text-ink">{LABELS[provider]}</span>
        <span className="text-xs text-ink-faint">Drop CSV/XLSX/PDF or click to browse</span>
      </label>

      {lastResult?.status === 'ok' && (
        <div className="mt-2 flex items-center justify-center gap-1 text-xs text-taka">
          <CheckCircle2 className="h-3.5 w-3.5" />
          {lastResult.rowCount} rows loaded
        </div>
      )}
      {lastResult?.status === 'error' && (
        <div className="mt-2 flex items-center justify-center gap-1 text-xs text-stamp-red">
          <AlertTriangle className="h-3.5 w-3.5" />
          {lastResult.message}
        </div>
      )}

      {/* PDF Password Protection Challenge Modal Overlay */}
      <PdfPasswordModal
        isOpen={!!pendingPdfFile}
        isInvalidPassword={!!pdfPasswordError?.isInvalidPassword}
        fileName={pendingPdfFile?.file?.name || ''}
        onSubmit={handlePasswordSubmit}
        onCancel={handlePasswordCancel}
      />
    </div>
  );
}
