/**
 * feeDrift.js
 * -------------------------------------------------------------------------
 * Flags when the fee rate implied by an actual settlement drifts from the
 * merchant's configured tier by more than a small epsilon — catches cases
 * like a negotiated rate lapsing without notice, or a provider misclassifying
 * a transaction into a different (costlier) fee bucket.
 *
 * @param {number} configuredRate
 * @param {number} impliedRate
 * @param {number} [epsilon=0.002] - 0.2 percentage points of slack
 * @returns {boolean}
 */
export function hasFeeDrift(configuredRate, impliedRate, epsilon = 0.002) {
  return Math.abs(configuredRate - impliedRate) > epsilon;
}
