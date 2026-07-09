import { Search, Download } from 'lucide-react';
import { useAppStore } from '../../stores';
import FlagFilterChips from './FlagFilterChips';

/**
 * MatrixToolbar
 * -------------------------------------------------------------------------
 * Search + flag filters + export, sitting above the Matrix Grid / Card List.
 * `onExport` is passed in from the parent workspace rather than doing CSV
 * serialization here, keeping this component presentation-only.
 */
export default function MatrixToolbar({ onExport }) {
  const searchQuery = useAppStore((s) => s.ui.searchQuery);
  const setSearchQuery = useAppStore((s) => s.uiActions.setSearchQuery);

  return (
    <div className="flex flex-col gap-3 border-b border-paper-line pb-3 sm:flex-row sm:items-center sm:justify-between">
      <FlagFilterChips />

      <div className="flex items-center gap-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search TxnID…"
            className="w-40 rounded-ledger border border-paper-line bg-paper-raised py-1.5 pl-8 pr-3 font-mono text-sm
              placeholder:text-ink-faint focus:border-taka sm:w-56"
          />
        </div>

        <button
          onClick={onExport}
          className="flex items-center gap-1.5 rounded-ledger border border-ink px-3 py-1.5 text-sm font-medium
            text-ink transition-colors hover:bg-ink hover:text-paper"
        >
          <Download className="h-4 w-4" />
          Export
        </button>
      </div>
    </div>
  );
}
