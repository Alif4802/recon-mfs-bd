import { applyFeeRate } from '../utils/currency';

/**
 * feeModel.js
 * -------------------------------------------------------------------------
 * Resolves the merchant-configured fee rate for a given provider and applies
 * it to a gross order amount. Deliberately reads rates from settings rather
 * than hardcoding 1.5%/1.85% — negotiated merchant tiers vary, and hardcoding
 * a single figure would silently misclassify legitimate settlements as
 * FEE_DRIFT for any merchant on a different tier.
 *
 * @param {number} grossPoisha
 * @param {'bkash'|'nagad'|string} provider
 * @param {Record<string, number>} feeRatesByProvider
 * @returns {{ expectedNetPoisha: number, appliedFeeRate: number }}
 */
export function computeExpectedNet(grossPoisha, provider, feeRatesByProvider) {
  const appliedFeeRate = feeRatesByProvider[provider] ?? 0;
  const feePoisha = applyFeeRate(grossPoisha, appliedFeeRate);
  return {
    expectedNetPoisha: grossPoisha - feePoisha,
    appliedFeeRate,
  };
}

/**
 * Back-calculates the fee rate actually implied by a settled payout, so it
 * can be compared against the configured rate to catch FEE_DRIFT (e.g. a
 * merchant's negotiated tier lapsed and they're quietly being charged more).
 *
 * @param {number} grossPoisha
 * @param {number} actualNetPoisha
 * @returns {number}
 */
export function impliedFeeRate(grossPoisha, actualNetPoisha) {
  if (grossPoisha === 0) return 0;
  return (grossPoisha - actualNetPoisha) / grossPoisha;
}
