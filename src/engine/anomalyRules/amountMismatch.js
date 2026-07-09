/**
 * amountMismatch.js
 * -------------------------------------------------------------------------
 * Classifies the gap between expected and actual settlement once a match is
 * found. Distinguishes a real partial payment (some money landed, just not
 * enough) from a full mismatch, since a merchant triages those very
 * differently — one might still be worth shipping a partial order for,
 * the other usually isn't.
 *
 * @param {number} expectedNetPoisha
 * @param {number} actualNetPoisha
 * @param {number} tolerancePoisha
 * @returns {'MATCHED'|'PARTIAL_SETTLEMENT'|'AMOUNT_MISMATCH'}
 */
export function classifyAmountDelta(expectedNetPoisha, actualNetPoisha, tolerancePoisha) {
  const delta = expectedNetPoisha - actualNetPoisha;

  if (Math.abs(delta) <= tolerancePoisha) {
    return 'MATCHED';
  }

  // Actual settled meaningfully less than expected, but still a real,
  // non-trivial positive amount landed — this is a partial payment, not
  // a full mismatch (e.g. overpayment or a completely wrong figure).
  if (delta > tolerancePoisha && actualNetPoisha > 0) {
    return 'PARTIAL_SETTLEMENT';
  }

  return 'AMOUNT_MISMATCH';
}
