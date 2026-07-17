import { toPoisha } from '../utils/currency';
import { normalizeToIso } from '../utils/dateNormalize';

/**
 * normalizeTransaction.js
 * -------------------------------------------------------------------------
 * Every provider adapter (bKash, Nagad, internal log) ends by calling this
 * to produce the ONE shared `Transaction` shape the rest of the app
 * consumes. This is the seam that makes adding a new provider later (Rocket,
 * Upay) a matter of writing one new adapter, not touching the engine.
 *
 * @param {Object} params
 * @param {string} params.rawTxnId
 * @param {'bkash'|'nagad'|'rocket'|'internal'} params.source
 * @param {string|number} params.rawTimestamp
 * @param {string|number} params.rawAmount
 * @param {number} params.rowIndex
 * @param {Object} [params.meta]
 * @returns {import('../engine/types').Transaction}
 */
export function normalizeTransaction({ rawTxnId, source, rawTimestamp, rawAmount, rowIndex, meta = {} }) {
  return {
    txnId: String(rawTxnId).trim().toUpperCase(),
    source,
    timestamp: normalizeToIso(rawTimestamp),
    amountPoisha: toPoisha(rawAmount),
    rawRowRef: rowIndex,
    meta,
  };
}
