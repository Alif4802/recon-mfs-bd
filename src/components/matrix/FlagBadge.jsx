/**
 * FlagBadge
 * -------------------------------------------------------------------------
 * Renders an anomaly flag as an ink-stamp mark rather than a generic rounded
 * status pill — a small, deliberate nod to the paper ledgers and rubber
 * stamps this tool is replacing. Style lives in the shared `.stamp` utility
 * (src/index.css); this component only resolves flag -> label/color.
 */
const FLAG_META = {
  MATCHED: { label: 'Matched', classes: 'border-taka text-taka bg-taka-light' },
  AMOUNT_MISMATCH: { label: 'Mismatch', classes: 'border-stamp-red text-stamp-red bg-stamp-redLight' },
  DUPLICATE_TXNID: { label: 'Duplicate', classes: 'border-stamp-red text-stamp-red bg-stamp-redLight' },
  MALFORMED_TXNID: { label: 'Forged?', classes: 'border-stamp-red text-stamp-red bg-stamp-redLight' },
  PARTIAL_SETTLEMENT: { label: 'Partial', classes: 'border-stamp-amber text-stamp-amber bg-stamp-amberLight' },
  FEE_DRIFT: { label: 'Fee drift', classes: 'border-stamp-amber text-stamp-amber bg-stamp-amberLight' },
  ORPHAN_PAYOUT: { label: 'Unclaimed', classes: 'border-stamp-slate text-stamp-slate bg-stamp-slateLight border-dashed' },
  ORPHAN_ORDER: { label: 'Unsettled', classes: 'border-stamp-slate text-stamp-slate bg-stamp-slateLight border-dashed' },
  STALE_UNSETTLED: { label: 'Stale', classes: 'border-stamp-red text-stamp-red bg-stamp-redLight animate-pulse' },
};

export default function FlagBadge({ flag }) {
  const meta = FLAG_META[flag] ?? { label: flag, classes: 'border-ink-faint text-ink-faint' };
  return (
    <span className={`stamp border ${meta.classes}`} title={flag}>
      {meta.label}
    </span>
  );
}
