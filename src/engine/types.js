/**
 * types.js — documentation-only. No runtime exports.
 *
 * Referenced elsewhere via JSDoc, e.g.:
 *   /** @type {import('../engine/types').Transaction} *\/
 *
 * If this project migrates to TypeScript later, these typedefs translate
 * directly to `.d.ts` interfaces with almost no rework.
 */

/**
 * @typedef {Object} Transaction
 * @property {string} txnId - Uppercase-normalized reference ID.
 * @property {'bkash'|'nagad'|'rocket'|'internal'} source
 * @property {string} timestamp - ISO-8601.
 * @property {number} amountPoisha - Integer, never float.
 * @property {number} rawRowRef - Index back into the original ingested file.
 * @property {Object} [meta]
 * @property {string} [meta.customerPhoneLast4]
 * @property {string} [meta.orderRef]
 * @property {number} [meta.feeChargedPoisha]
 */

/**
 * @typedef {'MATCHED'|'AMOUNT_MISMATCH'|'FEE_DRIFT'|'PARTIAL_SETTLEMENT'|
 *   'ORPHAN_PAYOUT'|'ORPHAN_ORDER'|'MALFORMED_TXNID'|'DUPLICATE_TXNID'|
 *   'STALE_UNSETTLED'} AnomalyFlag
 */

/**
 * @typedef {Object} ReconciledRow
 * @property {string} txnId
 * @property {Transaction|null} order
 * @property {Transaction|null} payout
 * @property {number} expectedNetPoisha
 * @property {number} deltaPoisha
 * @property {number} impliedFeeRate
 * @property {AnomalyFlag} flag
 * @property {string} flaggedAt - ISO-8601.
 */

/**
 * @typedef {Object} AnalyticsSnapshot
 * @property {number} grossSalesPoisha
 * @property {number} netSettledPoisha
 * @property {number} feeLeakagePoisha
 * @property {number} reconciliationHealthPct
 * @property {Record<AnomalyFlag, number>} anomalyCountsByFlag
 * @property {{period: string, leakagePoisha: number}[]} feeLeakageTrend
 */

export {};
