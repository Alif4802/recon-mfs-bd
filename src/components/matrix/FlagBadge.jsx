import { memo } from 'react';

/**
 * FlagBadge
 * -------------------------------------------------------------------------
 * Minimalist, high-contrast semantic indicator.
 * Strips away heavy visual clutter in favor of crisp status dots,
 * sharp borders, and legible typography.
 */
const FLAG_META = {
  MATCHED: {
    label: 'Matched',
    classes: 'text-taka border-taka/30 bg-taka-light/30',
    dot: 'bg-taka',
  },
  AMOUNT_MISMATCH: {
    label: 'Amount Mismatch',
    classes: 'text-stamp-red border-stamp-red/30 bg-stamp-redLight/40',
    dot: 'bg-stamp-red',
  },
  DUPLICATE_TXNID: {
    label: 'Duplicate Txn',
    classes: 'text-stamp-red border-stamp-red/30 bg-stamp-redLight/40',
    dot: 'bg-stamp-red',
  },
  MALFORMED_TXNID: {
    label: 'Invalid TrxID',
    classes: 'text-stamp-red border-stamp-red/30 bg-stamp-redLight/40',
    dot: 'bg-stamp-red',
  },
  PARTIAL_SETTLEMENT: {
    label: 'Partial Payment',
    classes: 'text-stamp-amber border-stamp-amber/30 bg-stamp-amberLight/40',
    dot: 'bg-stamp-amber',
  },
  FEE_DRIFT: {
    label: 'Fee Drift',
    classes: 'text-stamp-amber border-stamp-amber/30 bg-stamp-amberLight/40',
    dot: 'bg-stamp-amber',
  },
  ORPHAN_PAYOUT: {
    label: 'Unclaimed Payout',
    classes: 'text-ink-soft border-paper-line bg-paper',
    dot: 'bg-ink-faint',
  },
  ORPHAN_ORDER: {
    label: 'Unsettled Order',
    classes: 'text-ink-soft border-paper-line bg-paper',
    dot: 'bg-ink-faint',
  },
  STALE_UNSETTLED: {
    label: 'Stale Order',
    classes: 'text-stamp-red border-stamp-red/30 bg-stamp-redLight/40',
    dot: 'bg-stamp-red animate-pulse',
  },
};

function FlagBadge({ flag }) {
  const meta = FLAG_META[flag] ?? {
    label: flag,
    classes: 'text-ink-soft border-paper-line bg-paper',
    dot: 'bg-ink-faint',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-medium tracking-tight ${meta.classes}`}
      title={flag}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot} shrink-0`} />
      <span>{meta.label}</span>
    </span>
  );
}

export default memo(FlagBadge);
