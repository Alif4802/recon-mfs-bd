import { useMemo } from 'react';
import { useAppStore } from '../stores';
import { useShallow } from 'zustand/react/shallow';
import { useResponsiveView } from '../hooks/useResponsiveView';
import { exportRowsToCsv } from '../utils/exportCsv';
import { AlertTriangle, Info, CheckCircle2, FileSpreadsheet } from 'lucide-react';
import MatrixToolbar from '../components/matrix/MatrixToolbar';
import ReconciliationMatrix from '../components/matrix/ReconciliationMatrix';

export default function ReconciliationWorkspace() {
  const { orders, payouts, matchedRows, status } = useAppStore(
    useShallow((s) => ({
      orders: s.transactions.orders,
      payouts: s.transactions.payouts,
      matchedRows: s.reconciliation.rows,
      status: s.reconciliation.status,
    }))
  );
  const { activeFlagFilters, searchQuery } = useAppStore(
    useShallow((s) => ({ activeFlagFilters: s.ui.activeFlagFilters, searchQuery: s.ui.searchQuery }))
  );
  const view = useResponsiveView();

  const rows = useMemo(() => {
    if (matchedRows.length > 0) return matchedRows;

    // Build unmatched preview rows if no matched output is computed yet
    const previewRows = [];

    orders.forEach((order) => {
      previewRows.push({
        txnId: order.txnId,
        order: order,
        payout: null,
        deltaPoisha: -order.amountPoisha,
        impliedFeeRate: 0,
        flag: 'ORPHAN_ORDER',
        flaggedAt: new Date().toISOString(),
      });
    });

    payouts.forEach((payout) => {
      previewRows.push({
        txnId: payout.txnId,
        order: null,
        payout: payout,
        deltaPoisha: payout.amountPoisha,
        impliedFeeRate: 0,
        flag: 'ORPHAN_PAYOUT',
        flaggedAt: new Date().toISOString(),
      });
    });

    return previewRows;
  }, [matchedRows, orders, payouts]);

  const filteredRows = useMemo(() => {
    const query = searchQuery.trim().toUpperCase();
    return rows.filter((row) => {
      if (activeFlagFilters.length > 0 && !activeFlagFilters.includes(row.flag)) return false;
      if (query && !row.txnId.includes(query)) return false;
      return true;
    });
  }, [rows, activeFlagFilters, searchQuery]);

  const orderCount = orders.length;
  const payoutCount = payouts.length;
  const showBanner = (orderCount > 0 && payoutCount === 0) || (payoutCount > 0 && orderCount === 0);

  const bannerMessage = useMemo(() => {
    if (orderCount > 0 && payoutCount === 0) {
      return `Showing ${orderCount} loaded Internal Order Log transactions. Drop an MFS Statement above to run cross-matching.`;
    }
    if (payoutCount > 0 && orderCount === 0) {
      const uniqueSources = Array.from(new Set(payouts.map((p) => p.source)));
      const sourcesLabel = uniqueSources
        .map((s) => (s === 'bkash' ? 'bKash' : s === 'nagad' ? 'Nagad' : s === 'rocket' ? 'Rocket' : s))
        .join('/');
      return `Showing ${payoutCount} loaded ${sourcesLabel} transactions. Drop an Internal Order Log above to run cross-matching.`;
    }
    return '';
  }, [orderCount, payoutCount, payouts]);

  function handleExport(option) {
    exportRowsToCsv(filteredRows, option);
  }

  if (status === 'computing') {
    return <div className="py-16 text-center text-sm text-ink-faint">Reconciling…</div>;
  }

  return (
    <section className="flex flex-col gap-3">
      {showBanner && (
        <div className="flex items-center gap-2 rounded-ledger border border-stamp-amber-light bg-stamp-amber-light bg-opacity-30 px-4 py-3 text-xs text-ink-soft font-medium">
          <AlertTriangle className="h-4 w-4 shrink-0 text-stamp-amber animate-pulse" />
          <span>{bannerMessage}</span>
        </div>
      )}
      <MatrixToolbar onExport={handleExport} />
      <ReconciliationMatrix rows={filteredRows} view={view} />
    </section>
  );
}
