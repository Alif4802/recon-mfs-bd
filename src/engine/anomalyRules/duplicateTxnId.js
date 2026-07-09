/**
 * duplicateTxnId.js
 * -------------------------------------------------------------------------
 * A TxnID appearing more than once within the same payout statement is
 * either a data-export glitch or a resubmission attempt — either way it
 * needs a human's eyes, so it's never silently deduplicated.
 *
 * @param {Map<string, import('../types').Transaction[]>} payoutIndex
 * @returns {Set<string>} TxnIDs that appear more than once
 */
export function findDuplicateTxnIds(payoutIndex) {
  const duplicates = new Set();
  for (const [txnId, records] of payoutIndex) {
    if (records.length > 1) {
      duplicates.add(txnId);
    }
  }
  return duplicates;
}
