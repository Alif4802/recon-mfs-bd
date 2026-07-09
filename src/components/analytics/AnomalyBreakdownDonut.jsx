import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useAppStore } from '../../stores';

const COLORS = {
  MATCHED: '#146356',
  AMOUNT_MISMATCH: '#9B3B34',
  DUPLICATE_TXNID: '#9B3B34',
  MALFORMED_TXNID: '#9B3B34',
  PARTIAL_SETTLEMENT: '#A9711F',
  FEE_DRIFT: '#A9711F',
  ORPHAN_PAYOUT: '#5B6660',
  ORPHAN_ORDER: '#5B6660',
  STALE_UNSETTLED: '#9B3B34',
};

/**
 * AnomalyBreakdownDonut
 * -------------------------------------------------------------------------
 * "Where do I focus my next 10 minutes" view — a count-by-flag donut so a
 * merchant can prioritize triage instead of scrolling the whole grid.
 */
export default function AnomalyBreakdownDonut() {
  const counts = useAppStore((s) => s.reconciliation.analytics?.anomalyCountsByFlag ?? {});
  const data = Object.entries(counts)
    .filter(([flag]) => flag !== 'MATCHED')
    .map(([flag, count]) => ({ flag, count }));

  if (data.length === 0) {
    return <p className="text-sm text-ink-faint">No anomalies flagged yet.</p>;
  }

  return (
    <div className="h-56 w-full">
      <h3 className="mb-2 text-sm font-medium text-ink">Anomaly breakdown</h3>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="count" nameKey="flag" innerRadius={45} outerRadius={70} paddingAngle={2}>
            {data.map((entry) => (
              <Cell key={entry.flag} fill={COLORS[entry.flag] ?? '#8A938C'} />
            ))}
          </Pie>
          <Tooltip />
          <Legend wrapperStyle={{ fontSize: 11 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
