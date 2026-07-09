import { describe, it, expect } from 'vitest';
import { computeExpectedNet, impliedFeeRate } from '../feeModel';

describe('computeExpectedNet', () => {
  it('applies the configured provider fee rate to a gross amount', () => {
    const { expectedNetPoisha, appliedFeeRate } = computeExpectedNet(100000, 'bkash', {
      bkash: 0.0185,
      nagad: 0.015,
    });

    expect(appliedFeeRate).toBe(0.0185);
    expect(expectedNetPoisha).toBe(100000 - Math.round(100000 * 0.0185));
  });

  it('falls back to a zero fee rate for an unrecognized or unknown provider', () => {
    const { expectedNetPoisha, appliedFeeRate } = computeExpectedNet(50000, undefined, { bkash: 0.0185 });
    expect(appliedFeeRate).toBe(0);
    expect(expectedNetPoisha).toBe(50000);
  });
});

describe('impliedFeeRate', () => {
  it('back-calculates the effective fee rate from gross vs. actual settled amounts', () => {
    const rate = impliedFeeRate(100000, 98150); // 1.85% fee
    expect(rate).toBeCloseTo(0.0185, 4);
  });

  it('returns 0 when gross is 0 (avoids a divide-by-zero)', () => {
    expect(impliedFeeRate(0, 0)).toBe(0);
  });
});
