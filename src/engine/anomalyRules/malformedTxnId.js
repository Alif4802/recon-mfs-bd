/**
 * malformedTxnId.js
 * -------------------------------------------------------------------------
 * Validates a TxnID's *shape* against the issuing provider's known format,
 * independent of whether a matching payout exists. This catches the "buyer
 * typed/screenshotted a fake reference" fraud pattern at checkout, before
 * the matching step even runs.
 *
 * bKash TrxIDs are documented as 10-character alphanumeric strings.
 * The Nagad pattern below is a starting approximation — swap in the real
 * pattern once you have verified sample references from a live Nagad
 * merchant statement; don't ship this regex to production as-is.
 */
const PATTERNS = {
  bkash: /^[A-Z0-9]{10}$/,
  nagad: /^[A-Z0-9]{8,12}$/, // TODO: verify against real Nagad merchant statement samples
  rocket: /^[A-Z0-9]{10,12}$/, // TODO: verify against real Rocket merchant statement samples
};

/**
 * @param {string} txnId
 * @param {'bkash'|'nagad'|string} provider
 * @returns {boolean}
 */
export function isValidTxnIdShape(txnId, provider) {
  const pattern = PATTERNS[provider];
  if (!pattern) return true; // unknown provider — don't false-flag, just skip shape validation
  return pattern.test(txnId);
}
