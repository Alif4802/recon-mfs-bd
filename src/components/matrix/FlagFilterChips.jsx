import { useAppStore } from '../../stores';
import { useShallow } from 'zustand/react/shallow';

const ALL_FLAGS = [
  'MATCHED',
  'AMOUNT_MISMATCH',
  'PARTIAL_SETTLEMENT',
  'FEE_DRIFT',
  'ORPHAN_PAYOUT',
  'ORPHAN_ORDER',
  'MALFORMED_TXNID',
  'DUPLICATE_TXNID',
  'STALE_UNSETTLED',
];

/**
 * FlagFilterChips
 * -------------------------------------------------------------------------
 * Toggleable filter chips over the anomaly taxonomy. Reads/writes only
 * `uiSlice` — toggling a chip never touches the reconciled dataset itself,
 * it only changes which already-computed rows the grid displays.
 */
export default function FlagFilterChips() {
  const { activeFlagFilters, toggleFlagFilter } = useAppStore(
    useShallow((s) => ({
      activeFlagFilters: s.ui.activeFlagFilters,
      toggleFlagFilter: s.uiActions.toggleFlagFilter,
    }))
  );

  return (
    <div className="flex flex-wrap gap-2">
      {ALL_FLAGS.map((flag) => {
        const active = activeFlagFilters.includes(flag);
        return (
          <button
            key={flag}
            onClick={() => toggleFlagFilter(flag)}
            className={`rounded-ledger border px-2.5 py-1 font-mono text-[11px] uppercase tracking-stamp transition-colors
              ${active ? 'border-taka bg-taka text-white' : 'border-paper-line text-ink-soft hover:border-taka hover:text-taka'}`}
          >
            {flag.replaceAll('_', ' ').toLowerCase()}
          </button>
        );
      })}
    </div>
  );
}
