import { X, AlertTriangle } from 'lucide-react';
import { useAppStore } from '../../stores';
import { useShallow } from 'zustand/react/shallow';

/**
 * ParsingWarningsList
 * -------------------------------------------------------------------------
 * Surfaces row-level ingestion issues (wrong provider guess, unparsable
 * date, missing column) instead of silently dropping rows or crashing.
 * Dismissible per-warning so the list doesn't just accumulate forever.
 */
export default function ParsingWarningsList() {
  const { warnings, dismissWarning } = useAppStore(
    useShallow((s) => ({ warnings: s.ingestion.warnings, dismissWarning: s.ingestionActions.dismissWarning }))
  );

  if (warnings.length === 0) return null;

  return (
    <ul className="flex flex-col gap-1.5">
      {warnings.map((w) => (
        <li
          key={w.id}
          className="flex items-start gap-2 rounded-ledger border border-stamp-amber bg-stamp-amberLight px-3 py-2 text-xs text-stamp-amber"
        >
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span className="flex-1">{w.message}</span>
          <button onClick={() => dismissWarning(w.id)} aria-label="Dismiss warning">
            <X className="h-3.5 w-3.5" />
          </button>
        </li>
      ))}
    </ul>
  );
}
