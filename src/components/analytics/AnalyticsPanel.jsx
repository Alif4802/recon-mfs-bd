import FeeLeakageTrendChart from './FeeLeakageTrendChart';
import NetMarginByProviderChart from './NetMarginByProviderChart';
import AnomalyBreakdownDonut from './AnomalyBreakdownDonut';

/**
 * AnalyticsPanel
 * -------------------------------------------------------------------------
 * NOTE: this component (and therefore its Recharts dependency) is meant to
 * be code-split at the point it's mounted in App.jsx — see the
 * `React.lazy(() => import('./components/analytics/AnalyticsPanel'))` note
 * there. Keeping the split at this boundary means the ingestion screen's
 * first paint never waits on the charting library.
 */
export default function AnalyticsPanel() {
  return (
    <section className="grid grid-cols-1 gap-4 rounded-ledger border border-paper-line bg-paper-raised p-4 lg:grid-cols-3">
      <FeeLeakageTrendChart />
      <NetMarginByProviderChart />
      <AnomalyBreakdownDonut />
    </section>
  );
}
