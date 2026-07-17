import { useCallback, useState } from 'react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { UploadCloud, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useAppStore } from '../../stores';
import { hashFile } from '../../utils/fileHash';
import { decodeStatementBuffer } from '../../parsers/encodingSniffer';
import { detectProvider } from '../../parsers/detectProvider';
import { parseBkashStatement } from '../../parsers/adapters/bkashAdapter';
import { parseNagadStatement } from '../../parsers/adapters/nagadAdapter';
import { parseRocketStatement } from '../../parsers/adapters/rocketAdapter';
import { parseInternalOrderLog } from '../../parsers/adapters/internalLogAdapter';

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

/** Reads a File as an array-of-objects using the right parser for its extension. */
async function readRows(file) {
  const isExcel = /\.xlsx?$/i.test(file.name);

  if (isExcel) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array', cellDates: false });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    return XLSX.utils.sheet_to_json(sheet, { defval: '' });
  }

  const buffer = await file.arrayBuffer();
  const text = decodeStatementBuffer(buffer);
  const { data } = Papa.parse(text, { header: true, skipEmptyLines: true });
  return data;
}

/**
 * DropZone
 * -------------------------------------------------------------------------
 * One lane of the Ingestion Panel, fixed to a single expected provider.
 * Flow: hash-check (dedup) -> parse (CSV or XLSX) -> header-sniff validate
 * against the expected provider -> adapter -> normalized Transaction[] ->
 * pushed into `transactionSlice`.
 *
 * @param {{ provider: 'bkash'|'nagad'|'internal' }} props
 */
export default function DropZone({ provider }) {
  const [isDragging, setIsDragging] = useState(false);
  const [lastResult, setLastResult] = useState(null); // { status: 'ok'|'error', message, rowCount }

  const { isDuplicateFile, registerFileHash, beginFileParse, completeFileParse, failFileParse, pushWarning } =
    useAppStore((s) => s.ingestionActions);
  const { setOrders, appendPayouts } = useAppStore((s) => s.transactionActions);
  const existingOrders = useAppStore((s) => s.transactions.orders);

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
        const rawRows = await readRows(file);
        if (rawRows.length === 0) throw new Error('No rows found in file.');

        const headerRow = Object.keys(rawRows[0]);
        const detected = detectProvider(headerRow);
        if (detected && detected !== provider) {
          pushWarning({
            id: `${fileId}-mismatch`,
            message: `This looks like a ${LABELS[detected]}, not a ${LABELS[provider]}. Continuing anyway — double-check the result.`,
          });
        }

        const parsedRows = PARSERS[provider](rawRows);

        if (provider === 'internal') {
          setOrders([...existingOrders, ...parsedRows]);
        } else {
          appendPayouts(provider, parsedRows);
        }

        registerFileHash(hash);
        completeFileParse(fileId, { rowCount: parsedRows.length });
        setLastResult({ status: 'ok', rowCount: parsedRows.length });
      } catch (err) {
        failFileParse(fileId, err.message);
        setLastResult({ status: 'error', message: err.message });
      }
    },
    [provider, existingOrders, isDuplicateFile, registerFileHash, beginFileParse, completeFileParse, failFileParse, pushWarning, setOrders, appendPayouts]
  );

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
          accept=".csv,.xlsx,.xls"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <UploadCloud className="h-6 w-6 text-ink-faint" />
        <span className="text-sm font-medium text-ink">{LABELS[provider]}</span>
        <span className="text-xs text-ink-faint">Drop CSV/XLSX or click to browse</span>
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
    </div>
  );
}
