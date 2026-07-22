import { useAppStore } from '../../stores';
import { useShallow } from 'zustand/react/shallow';

const FLAG_LABELS = {
  MATCHED: 'Matched',
  AMOUNT_MISMATCH: 'Mismatch',
  PARTIAL_SETTLEMENT: 'Partial',
  FEE_DRIFT: 'Fee Drift',
  ORPHAN_PAYOUT: 'Unclaimed Payout',
  ORPHAN_ORDER: 'Unsettled Order',
  MALFORMED_TXNID: 'Invalid TrxID',
  DUPLICATE_TXNID: 'Duplicate',
  STALE_UNSETTLED: 'Stale',
};

const ALL_FLAGS = Object.keys(FLAG_LABELS);

/**
 * FlagFilterChips
 * -------------------------------------------------------------------------
 * Toggleable filter chips for quick multi-flag filtering.
 * Clean, low-profile buttons with subtle active indicator state.
 */
export default function FlagFilterChips() {
  const { activeFlagFilters, toggleFlagFilter, resetFlagFilters } = useAppStore(
    useShallow((s) => ({
      activeFlagFilters: s.ui.activeFlagFilters,
      toggleFlagFilter: s.uiActions.toggleFlagFilter,
      resetFlagFilters: s.uiActions.resetFlagFilters,
    }))
  );

  const hasActiveFilters = activeFlagFilters.length > 0;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        onClick={resetFlagFilters}
        className={`rounded border px-2 py-1 text-[11px] font-medium transition-colors ${
          !hasActiveFilters
            ? 'border-ink bg-ink text-paper font-semibold'
            : 'border-paper-line bg-paper text-ink-soft hover:bg-paper-line hover:text-ink'
        }`}
      >
        All Flags
      </button>

      {ALL_FLAGS.map((flag) => {
        const active = activeFlagFilters.includes(flag);
        return (
          <button
            key={flag}
            onClick={() => toggleFlagFilter(flag)}
            className={`rounded border px-2 py-1 text-[11px] font-medium transition-colors ${
              active
                ? 'border-taka bg-taka text-paper font-semibold'
                : 'border-paper-line bg-paper-raised text-ink-soft hover:border-paper-line hover:bg-paper hover:text-ink'
            }`}
          >
            {FLAG_LABELS[flag]}
          </button>
        );
      })}
    </div>
  );
}
