import { useAppStore } from '../../stores';
import { useShallow } from 'zustand/react/shallow';

/**
 * IngestionSummaryStrip
 * -------------------------------------------------------------------------
 * Quick "did this work" confirmation once files are loaded — total files
 * and total rows parsed across all three lanes.
 */
export default function IngestionSummaryStrip() {
  const files = useAppStore(useShallow((s) => s.ingestion.files));

  if (files.length === 0) return null;

  const totalRows = files.reduce((sum, f) => sum + (f.rowCount ?? 0), 0);
  const readyCount = files.filter((f) => f.status === 'ready').length;

  return (
    <p className="text-xs text-ink-soft">
      {readyCount} of {files.length} files loaded · {totalRows.toLocaleString()} rows parsed
    </p>
  );
}
