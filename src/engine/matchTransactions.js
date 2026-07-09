import { indexByTxnId } from './indexByTxnId';
import { findDuplicateTxnIds } from './anomalyRules/duplicateTxnId';
import { isValidTxnIdShape } from './anomalyRules/malformedTxnId';
import { classifyAmountDelta } from './anomalyRules/amountMismatch';
import { hasFeeDrift } from './anomalyRules/feeDrift';
import { classifyOrphanOrder } from './anomalyRules/orphanDetection';
import { computeExpectedNet, impliedFeeRate } from './feeModel';

/**
 * matchTransactions.js
 * -------------------------------------------------------------------------
 * The reconciliation core: cross-matches the internal order log against MFS
 * payout records by TxnID, applies the fee model, and classifies every row
 * into exactly one anomaly flag.
 *
 * Complexity: O(orders + payouts). The payout side is indexed into a Map
 * ONCE up front (`indexByTxnId`), so each order does a single O(1) lookup
 * instead of scanning the full payout list — this is what keeps a
 * 5,000-row reconciliation pass from freezing the main thread. This
 * function has zero DOM/React dependency by design, so it runs identically
 * whether called directly or inside `workers/reconciliation.worker.js`.
 *
 * @param {Object} input
 * @param {import('./types').Transaction[]} input.orders
 * @param {import('./types').Transaction[]} input.payouts
 * @param {Object} input.settings
 * @param {Record<string, number>} input.settings.feeRatesByProvider
 * @param {number} input.settings.amountTolerancePoisha
 * @param {number} input.settings.staleUnsettledDays
 * @returns {import('./types').ReconciledRow[]}
 */
export function matchTransactions({ orders, payouts, settings }) {
  const payoutIndex = indexByTxnId(payouts);
  const duplicateTxnIds = findDuplicateTxnIds(payoutIndex);
  const consumed = new Set();
  const rows = [];
  const now = new Date().toISOString();

  for (const order of orders) {
    const matches = payoutIndex.get(order.txnId);

    // --- No matching payout found -----------------------------------
    if (!matches || matches.length === 0) {
      const shapeIsKnownValid =
        isValidTxnIdShape(order.txnId, 'bkash') || isValidTxnIdShape(order.txnId, 'nagad');

      const claimedProvider = order.meta?.claimedProvider;
      const { expectedNetPoisha, appliedFeeRate } = computeExpectedNet(
        order.amountPoisha,
        claimedProvider,
        settings.feeRatesByProvider
      );

      rows.push({
        txnId: order.txnId,
        order,
        payout: null,
        expectedNetPoisha,
        deltaPoisha: expectedNetPoisha,
        impliedFeeRate: appliedFeeRate,
        flag: shapeIsKnownValid
          ? classifyOrphanOrder(order, settings.staleUnsettledDays)
          : 'MALFORMED_TXNID',
        flaggedAt: now,
      });
      continue;
    }

    // --- Matching payout found ---------------------------------------
    consumed.add(order.txnId);
    const payout = matches[0]; // primary record; duplicates are surfaced via DUPLICATE_TXNID below

    const { expectedNetPoisha, appliedFeeRate } = computeExpectedNet(
      order.amountPoisha,
      payout.source,
      settings.feeRatesByProvider
    );
    const deltaPoisha = expectedNetPoisha - payout.amountPoisha;
    const actualImpliedRate = impliedFeeRate(order.amountPoisha, payout.amountPoisha);

    let flag = duplicateTxnIds.has(order.txnId)
      ? 'DUPLICATE_TXNID'
      : classifyAmountDelta(expectedNetPoisha, payout.amountPoisha, settings.amountTolerancePoisha);

    if (flag === 'MATCHED' && hasFeeDrift(appliedFeeRate, actualImpliedRate)) {
      flag = 'FEE_DRIFT';
    }

    rows.push({
      txnId: order.txnId,
      order,
      payout,
      expectedNetPoisha,
      deltaPoisha,
      impliedFeeRate: actualImpliedRate,
      flag,
      flaggedAt: now,
    });
  }

  // --- Payouts with no matching order at all ----------------------------
  for (const [txnId, records] of payoutIndex) {
    if (consumed.has(txnId)) continue;
    for (const payout of records) {
      rows.push({
        txnId,
        order: null,
        payout,
        expectedNetPoisha: payout.amountPoisha,
        deltaPoisha: 0,
        impliedFeeRate: 0,
        flag: duplicateTxnIds.has(txnId) ? 'DUPLICATE_TXNID' : 'ORPHAN_PAYOUT',
        flaggedAt: now,
      });
    }
  }

  return rows;
}
