import { useCallback, useState } from 'react';
import { Upload, Check, AlertCircle, FileText } from 'lucide-react';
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
  bkash: 'bKash Statement',
  nagad: 'Nagad Statement',
  rocket: 'Rocket Statement',
  internal: 'Internal Order Log',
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
 * Clean, industrial file drop surface. Strips unnecessary visual decoration
 * in favor of explicit format tags (CSV, XLSX, PDF), sharp drag states, and
 * precise row load status indicators.
 *
 * @param {{ provider: 'bkash'|'nagad'|'rocket'|'internal' }} props
 */
export default function DropZone({ provider }) {
  const [isDragging, setIsDragging] = useState(false);
  const [lastResult, setLastResult] = useState(null); // { status: 'ok'|'error', message, rowCount, fileName }
  const [pendingFile, setPendingFile] = useState(null); // { file, fileId, hash, headers, rawRows }
  const [pendingPdfFile, setPendingPdfFile] = useState(null); // { file, fileId, hash }
  const [pdfPasswordError, setPdfPasswordError] = useState(null); // { needsPassword, isInvalidPassword }

  const { isDuplicateFile, registerFileHash, beginFileParse, completeFileParse, failFileParse, pushWarning, setColumnMapping } =
    useAppStore((s) => s.ingestionActions);
  const columnMapping = useAppStore((s) => s.ingestion.columnMappings[provider]);
  const { setOrders, appendPayouts } = useAppStore((s) => s.transactionActions);
  const existingOrders = useAppStore((s) => s.transactions.orders);

  const processRowsWithMapping = useCallback(
    (rawRows, mapping, fileId, hash, fileName) => {
      const parsedRows = PARSERS[provider](rawRows, mapping);

      if (provider === 'internal') {
        setOrders([...existingOrders, ...parsedRows]);
      } else {
        appendPayouts(provider, parsedRows);
      }

      registerFileHash(hash);
      completeFileParse(fileId, { rowCount: parsedRows.length });
      setLastResult({ status: 'ok', rowCount: parsedRows.length, fileName });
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
        setLastResult({ status: 'error', message: 'This exact statement was already loaded.' });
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
            message: `File header matches ${LABELS[detected]}, not ${LABELS[provider]}. Continuing ingestion.`,
          });
        }

        // Interrupt ingestion if manual mapping is required and hasn't been set yet
        const hasStoredMapping = !!columnMapping;
        if (!hasStoredMapping && isMappingRequired(headerRow, provider)) {
          setPendingFile({ file, fileId, hash, headers: headerRow, rawRows });
          return;
        }

        // Proceed directly if columns are auto-detected or mapping is already stored
        processRowsWithMapping(rawRows, columnMapping, fileId, hash, file.name);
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

        processRowsWithMapping(rawRows, columnMapping, fileId, hash, file.name);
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
      const { file, fileId, hash, rawRows } = pendingFile;

      setColumnMapping(provider, mapping);
      try {
        processRowsWithMapping(rawRows, mapping, fileId, hash, file.name);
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
      className={`relative rounded-ledger border border-dashed px-3.5 py-4 text-center transition-all ${
        isDragging
          ? 'border-taka bg-taka-light/60 scale-[1.01]'
          : 'border-paper-line bg-paper-raised hover:border-ink-faint hover:bg-paper/40'
      }`}
    >
      <label className="flex cursor-pointer flex-col items-center gap-1.5">
        <input
          type="file"
          accept=".csv,.xlsx,.xls,.pdf"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        
        <div className="flex items-center gap-1.5 text-ink-soft">
          <Upload className="h-4 w-4 text-ink-faint" />
          <span className="text-xs font-semibold text-ink">{LABELS[provider]}</span>
        </div>

        <div className="flex items-center gap-1 text-[10px] text-ink-faint">
          <span className="font-mono bg-paper border border-paper-line px-1 rounded">CSV</span>
          <span className="font-mono bg-paper border border-paper-line px-1 rounded">XLSX</span>
          <span className="font-mono bg-paper border border-paper-line px-1 rounded">PDF</span>
        </div>
      </label>

      {/* Result feedback indicator */}
      {lastResult?.status === 'ok' && (
        <div className="mt-2.5 inline-flex items-center gap-1.5 rounded border border-taka/30 bg-taka-light/40 px-2 py-0.5 text-[11px] font-medium text-taka-dark">
          <Check className="h-3 w-3 text-taka" />
          <span>
            <strong className="font-mono">{lastResult.rowCount.toLocaleString()}</strong> rows loaded
          </span>
        </div>
      )}

      {lastResult?.status === 'error' && (
        <div className="mt-2.5 inline-flex items-center gap-1.5 rounded border border-stamp-red/30 bg-stamp-redLight/40 px-2 py-0.5 text-[11px] font-medium text-stamp-red">
          <AlertCircle className="h-3 w-3 shrink-0" />
          <span className="truncate max-w-[180px]" title={lastResult.message}>
            {lastResult.message}
          </span>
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
