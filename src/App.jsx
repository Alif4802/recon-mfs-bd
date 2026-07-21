import { Suspense, lazy, useEffect, useRef } from 'react';
import { useAppStore } from './stores';
import { useReconciliationWorker } from './hooks/useReconciliationWorker';
import AppShell from './layout/AppShell';
import HeroBanner from './components/layout/HeroBanner';
import EmptyStateNotice from './layout/EmptyStateNotice';
import IngestionPanel from './components/ingestion/IngestionPanel';
import FinancialSummaryHighlightCard from './components/summary/FinancialSummaryHighlightCard';
import ReconciliationWorkspace from './layout/ReconciliationWorkspace';
import PinGate from './components/common/PinGate';
import PwaInstallPrompt from './components/common/PwaInstallPrompt';
import ErrorBoundary from './components/common/ErrorBoundary';

// Code-split the Analytics tab
const AnalyticsPanel = lazy(() => import('./components/analytics/AnalyticsPanel'));

export default function App() {
  const orderCount = useAppStore((s) => s.transactions.orders.length);
  const payoutCount = useAppStore((s) => s.transactions.payouts.length);
  const { runReconciliation } = useReconciliationWorker();

  // Auto-reconcile whenever the underlying datasets change — this is the
  // "real-time cross-matching" behavior from the product spec. Guarded so it
  // doesn't fire before either side has any data at all.
  const lastRunKey = useRef('');
  useEffect(() => {
    const key = `${orderCount}:${payoutCount}`;
    if (orderCount === 0 || payoutCount === 0 || key === lastRunKey.current) return;
    lastRunKey.current = key;
    runReconciliation();
  }, [orderCount, payoutCount, runReconciliation]);

  const hasLoadedData = orderCount > 0 || payoutCount > 0;

  return (
    <ErrorBoundary>
      <AppShell>
        <PinGate>
          <div className="flex flex-col gap-5">
            <HeroBanner />
            <IngestionPanel />
            <FinancialSummaryHighlightCard />

            {hasLoadedData ? (
              <>
                <ReconciliationWorkspace />
                <Suspense fallback={<p className="text-sm text-ink-faint">Loading analytics…</p>}>
                  <AnalyticsPanel />
                </Suspense>
              </>
            ) : (
              <EmptyStateNotice />
            )}
          </div>
        </PinGate>
        <PwaInstallPrompt />
      </AppShell>
    </ErrorBoundary>
  );
}
