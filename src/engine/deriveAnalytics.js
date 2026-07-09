/**
 * deriveAnalytics.js
 * -------------------------------------------------------------------------
 * Produces the KPI + chart-ready aggregates from an already-reconciled
 * dataset. Runs once per reconciliation pass (inside the worker, alongside
 * matchTransactions), NOT on every render — components read the resulting
 * snapshot from `reconciliationSlice`, they never recompute it themselves.
 *
 * @param {import('./types').ReconciledRow[]} rows
 * @returns {import('./types').AnalyticsSnapshot}
 */
export function deriveAnalytics(rows) {
  let grossSalesPoisha = 0;
  let netSettledPoisha = 0;
  let feeLeakagePoisha = 0;
  const anomalyCountsByFlag = {};
  const leakageByDay = new Map(); // 'YYYY-MM-DD' -> poisha

  for (const row of rows) {
    if (row.order) grossSalesPoisha += row.order.amountPoisha;
    if (row.payout) netSettledPoisha += row.payout.amountPoisha;

    anomalyCountsByFlag[row.flag] = (anomalyCountsByFlag[row.flag] ?? 0) + 1;

    // Only MATCHED rows count toward "expected cost of doing business" —
    // anomaly deltas are a separate problem, not routine fee leakage.
    if (row.flag === 'MATCHED' && row.order) {
      const feePoisha = row.order.amountPoisha - row.expectedNetPoisha;
      feeLeakagePoisha += feePoisha;

      const day = (row.payout?.timestamp ?? row.order.timestamp).slice(0, 10);
      leakageByDay.set(day, (leakageByDay.get(day) ?? 0) + feePoisha);
    }
  }

  const matchedCount = anomalyCountsByFlag.MATCHED ?? 0;
  const reconciliationHealthPct = rows.length === 0 ? 0 : (matchedCount / rows.length) * 100;

  const feeLeakageTrend = Array.from(leakageByDay.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([period, leakagePoisha]) => ({ period, leakagePoisha }));

  return {
    grossSalesPoisha,
    netSettledPoisha,
    feeLeakagePoisha,
    reconciliationHealthPct,
    anomalyCountsByFlag,
    feeLeakageTrend,
  };
}
