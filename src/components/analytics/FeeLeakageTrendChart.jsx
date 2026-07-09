import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useAppStore } from '../../stores';

/**
 * FeeLeakageTrendChart
 * -------------------------------------------------------------------------
 * Day-by-day fee drag from MATCHED transactions — lets a merchant see if a
 * negotiated rate tier is actually being honored over time, rather than
 * just knowing the current total.
 */
export default function FeeLeakageTrendChart() {
  const trend = useAppStore((s) => s.reconciliation.analytics?.feeLeakageTrend ?? []);
  const data = trend.map((point) => ({ ...point, leakageBdt: point.leakagePoisha / 100 }));

  if (data.length === 0) {
    return <p className="text-sm text-ink-faint">No reconciled data yet.</p>;
  }

  return (
    <div className="h-56 w-full">
      <h3 className="mb-2 text-sm font-medium text-ink">Fee leakage over time</h3>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#DDE3DC" />
          <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#8A938C' }} />
          <YAxis tick={{ fontSize: 11, fill: '#8A938C' }} width={48} />
          <Tooltip formatter={(v) => `৳${v.toLocaleString()}`} />
          <Area type="monotone" dataKey="leakageBdt" stroke="#146356" fill="#E4EFEA" strokeWidth={2} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
