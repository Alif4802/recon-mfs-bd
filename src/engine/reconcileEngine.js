import { computeExpectedNet, impliedFeeRate } from './feeModel';
import { classifyAmountDelta } from './anomalyRules/amountMismatch';
import { hasFeeDrift } from './anomalyRules/feeDrift';
import { classifyOrphanOrder } from './anomalyRules/orphanDetection';
import { isValidTxnIdShape } from './anomalyRules/malformedTxnId';

/**
 * reconcileEngine.js
 * -------------------------------------------------------------------------
 * Strict Hash Map Reconciliation Engine.
 * Matches internal order log entries against MFS payouts strictly using a
 * Map index. Position-based matching is never used.
 *
 * @param {Object} input
 * @param {import('./types').Transaction[]} input.orders
 * @param {import('./types').Transaction[]} input.payouts
 * @param {Object} input.settings
 * @returns {import('./types').ReconciledRow[]}
 */
export function reconcileTransactions({ orders, payouts, settings }) {
  const now = new Date().toISOString();
  const rows = [];

  // Track duplicate transaction IDs
  const duplicateTxnIds = new Set();
  const seenTxnIds = new Set();
  for (const trx of payouts) {
    const trxId = (trx.trxId || trx.txnId || '').trim().toUpperCase();
    if (trxId) {
      if (seenTxnIds.has(trxId)) {
        duplicateTxnIds.add(trxId);
      }
      seenTxnIds.add(trxId);
    }
  }

  // Step 1: Index all loaded MFS transactions into a Map using trxId as the key
  const mfsMap = new Map();
  for (const trx of payouts) {
    const trxId = (trx.trxId || trx.txnId || '').trim().toUpperCase();
    if (trxId) {
      mfsMap.set(trxId, trx);
    }
  }

  // Step 2: Loop through each order log entry
  for (const order of orders) {
    const orderTrxId = (order.trxId || order.txnId || '').trim().toUpperCase();

    // Guardrail: If no exact TrxID key match, it MUST display as "NO PAYOUT RECEIVED"
    if (orderTrxId && mfsMap.has(orderTrxId)) {
      const payout = mfsMap.get(orderTrxId);

      const orderAmount = order.amountPoisha ?? order.amount;
      const payoutAmount = payout.amountPoisha ?? payout.amount;

      const { expectedNetPoisha, appliedFeeRate } = computeExpectedNet(
        orderAmount,
        payout.source,
        settings.feeRatesByProvider
      );
      const deltaPoisha = expectedNetPoisha - payoutAmount;
      const actualImpliedRate = impliedFeeRate(orderAmount, payoutAmount);

      let flag = duplicateTxnIds.has(orderTrxId)
        ? 'DUPLICATE_TXNID'
        : classifyAmountDelta(expectedNetPoisha, payoutAmount, settings.amountTolerancePoisha);

      if (flag === 'MATCHED' && hasFeeDrift(appliedFeeRate, actualImpliedRate)) {
        flag = 'FEE_DRIFT';
      } else if (
        (flag === 'AMOUNT_MISMATCH' || flag === 'PARTIAL_SETTLEMENT') &&
        hasFeeDrift(appliedFeeRate, actualImpliedRate) &&
        actualImpliedRate > 0 &&
        actualImpliedRate < 0.10
      ) {
        flag = 'FEE_DRIFT';
      }

      rows.push({
        txnId: orderTrxId,
        order,
        payout,
        expectedNetPoisha,
        deltaPoisha,
        impliedFeeRate: actualImpliedRate,
        flag,
        flaggedAt: now,
      });

      // Mark payout as claimed in mfsMap
      mfsMap.delete(orderTrxId);
    } else {
      // ELSE (TrxID missing or not found in bKash map)
      // Set payout to null / "NO PAYOUT RECEIVED"
      const shapeIsKnownValid =
        isValidTxnIdShape(orderTrxId, 'bkash') ||
        isValidTxnIdShape(orderTrxId, 'nagad') ||
        isValidTxnIdShape(orderTrxId, 'rocket');

      const claimedProvider = order.meta?.claimedProvider;
      const { expectedNetPoisha, appliedFeeRate } = computeExpectedNet(
        order.amountPoisha ?? order.amount,
        claimedProvider,
        settings.feeRatesByProvider
      );

      rows.push({
        txnId: orderTrxId,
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
    }
  }

  // Step 3: Any remaining unclaimed bKash transactions in mfsMap are flagged as ORPHAN_PAYOUT
  for (const [key, payout] of mfsMap.entries()) {
    rows.push({
      txnId: key,
      order: null,
      payout,
      expectedNetPoisha: payout.amountPoisha ?? payout.amount,
      deltaPoisha: 0,
      impliedFeeRate: 0,
      flag: duplicateTxnIds.has(key) ? 'DUPLICATE_TXNID' : 'ORPHAN_PAYOUT',
      flaggedAt: now,
    });
  }

  return rows;
}
