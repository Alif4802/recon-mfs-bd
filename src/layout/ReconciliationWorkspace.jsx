import { useMemo } from 'react';
import { useAppStore } from '../stores';
import { useShallow } from 'zustand/react/shallow';
import { useResponsiveView } from '../hooks/useResponsiveView';
import { exportRowsToCsv } from '../utils/exportCsv';
import { Info, RefreshCw } from 'lucide-react';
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
    useShallow((s) => ({
      activeFlagFilters: s.ui.activeFlagFilters,
      searchQuery: s.ui.searchQuery,
    }))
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
      if (query) {
        const matchTxn = row.txnId?.toUpperCase()?.includes(query);
        const matchRef = row.order?.meta?.orderRef?.toUpperCase()?.includes(query);
        if (!matchTxn && !matchRef) return false;
      }
      return true;
    });
  }, [rows, activeFlagFilters, searchQuery]);

  const orderCount = orders.length;
  const payoutCount = payouts.length;
  const showBanner = (orderCount > 0 && payoutCount === 0) || (payoutCount > 0 && orderCount === 0);

  const bannerMessage = useMemo(() => {
    if (orderCount > 0 && payoutCount === 0) {
      return `Loaded ${orderCount.toLocaleString()} internal merchant orders. Upload an MFS statement above to execute automated cross-matching.`;
    }
    if (payoutCount > 0 && orderCount === 0) {
      const uniqueSources = Array.from(new Set(payouts.map((p) => p.source)));
      const sourcesLabel = uniqueSources
        .map((s) => (s === 'bkash' ? 'bKash' : s === 'nagad' ? 'Nagad' : s === 'rocket' ? 'Rocket' : s))
        .join('/');
      return `Loaded ${payoutCount.toLocaleString()} ${sourcesLabel} payout records. Upload your internal order log above to execute automated cross-matching.`;
    }
    return '';
  }, [orderCount, payoutCount, payouts]);

  function handleExport(option) {
    exportRowsToCsv(filteredRows, option);
  }

  if (status === 'computing') {
    return (
      <div className="rounded-ledger border border-paper-line bg-paper-raised p-12 text-center text-xs text-ink-soft flex items-center justify-center gap-2">
        <RefreshCw className="h-4 w-4 animate-spin text-taka" />
        <span className="font-medium">Cross-matching TrxIDs & calculating fee deltas…</span>
      </div>
    );
  }

  return (
    <section className="flex flex-col gap-3">
      {/* Sleek single-line alert strip */}
      {showBanner && (
        <div className="flex items-center gap-2 rounded-ledger border border-taka/20 bg-taka-light/30 px-3.5 py-2 text-xs text-taka-dark font-medium">
          <Info className="h-3.5 w-3.5 shrink-0 text-taka" />
          <span>{bannerMessage}</span>
        </div>
      )}

      <MatrixToolbar onExport={handleExport} />
      <ReconciliationMatrix rows={filteredRows} view={view} />
    </section>
  );
}
