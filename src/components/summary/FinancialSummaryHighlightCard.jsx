import { useAppStore } from '../../stores';
import { formatPoisha } from '../../utils/currency';

/**
 * KPIStat
 * -------------------------------------------------------------------------
 * One figure in the highlight card. `tone` controls the accent color —
 * leakage is framed as a cost to notice, not necessarily a problem (that's
 * what the anomaly flags are for), so it defaults to neutral ink, not red.
 */
function KPIStat({ label, value, tone = 'ink' }) {
  const toneClasses = {
    ink: 'text-ink',
    taka: 'text-taka',
    amber: 'text-stamp-amber',
  };

  return (
    <div className="flex-1 border-paper-line px-4 py-3 first:pl-0 sm:border-l sm:first:border-l-0">
      <div className="text-[11px] uppercase tracking-stamp text-ink-faint">{label}</div>
      <div className={`figure text-xl font-medium ${toneClasses[tone]}`}>{value}</div>
    </div>
  );
}

/**
 * FinancialSummaryHighlightCard
 * -------------------------------------------------------------------------
 * Reads only `reconciliation.analytics` — a single memoized snapshot
 * produced once per reconciliation pass, not recomputed on every render.
 */
export default function FinancialSummaryHighlightCard() {
  const analytics = useAppStore((s) => s.reconciliation.analytics);

  if (!analytics) return null;

  return (
    <div className="flex flex-col divide-y divide-paper-line rounded-ledger border border-paper-line bg-paper-raised sm:flex-row sm:divide-x sm:divide-y-0">
      <KPIStat label="Gross sales" value={formatPoisha(analytics.grossSalesPoisha)} />
      <KPIStat label="Net settled" value={formatPoisha(analytics.netSettledPoisha)} tone="taka" />
      <KPIStat label="Fee leakage" value={formatPoisha(analytics.feeLeakagePoisha)} tone="amber" />
      <KPIStat
        label="Reconciliation health"
        value={`${analytics.reconciliationHealthPct.toFixed(1)}%`}
        tone={analytics.reconciliationHealthPct > 95 ? 'taka' : 'ink'}
      />
    </div>
  );
}
