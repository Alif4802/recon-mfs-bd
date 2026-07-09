/**
 * indexByTxnId.js
 * -------------------------------------------------------------------------
 * Builds a Map<TxnID, Transaction[]> from a payout dataset in a single pass.
 * This is the whole reason matching is O(n + m) instead of O(n × m): every
 * order-log row does one Map.get() instead of scanning the entire payout
 * list. On a 5,000-row dataset this is the difference between a few
 * milliseconds and a multi-second main-thread freeze.
 *
 * Returns arrays (not single records) per key because DUPLICATE_TXNID is a
 * real anomaly we want to detect, not silently overwrite.
 *
 * @param {import('./types').Transaction[]} payouts
 * @returns {Map<string, import('./types').Transaction[]>}
 */
export function indexByTxnId(payouts) {
  const index = new Map();
  for (const payout of payouts) {
    const bucket = index.get(payout.txnId);
    if (bucket) {
      bucket.push(payout);
    } else {
      index.set(payout.txnId, [payout]);
    }
  }
  return index;
}
