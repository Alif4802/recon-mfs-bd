import { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useAppStore } from '../../stores';

/**
 * NetMarginByProviderChart
 * -------------------------------------------------------------------------
 * bKash vs. Nagad net settlement side-by-side — fee bands differ between
 * providers, so a merchant splitting volume across both wants this
 * comparison, not just a combined total.
 */
export default function NetMarginByProviderChart() {
  const rows = useAppStore((s) => s.reconciliation.rows);

  const data = useMemo(() => {
    const byProvider = {};
    for (const row of rows) {
      if (!row.payout) continue;
      const key = row.payout.source;
      byProvider[key] ??= { provider: key, netBdt: 0 };
      byProvider[key].netBdt += row.payout.amountPoisha / 100;
    }
    return Object.values(byProvider);
  }, [rows]);

  if (data.length === 0) {
    return <p className="text-sm text-ink-faint">No reconciled data yet.</p>;
  }

  return (
    <div className="h-56 w-full">
      <h3 className="mb-2 text-sm font-medium text-ink">Net settled by provider</h3>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#DDE3DC" />
          <XAxis dataKey="provider" tick={{ fontSize: 11, fill: '#8A938C' }} />
          <YAxis tick={{ fontSize: 11, fill: '#8A938C' }} width={48} />
          <Tooltip formatter={(v) => `৳${v.toLocaleString()}`} />
          <Bar dataKey="netBdt" fill="#146356" radius={[2, 2, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
