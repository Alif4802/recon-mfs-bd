import { describe, it, expect } from 'vitest';
import { matchTransactions } from '../matchTransactions';

const SETTINGS = {
  feeRatesByProvider: { bkash: 0.0185, nagad: 0.015 },
  amountTolerancePoisha: 100, // ±1.00 BDT
  staleUnsettledDays: 3,
};

const NOW = new Date().toISOString();
const OLD = new Date(Date.now() - 10 * 86400000).toISOString(); // 10 days ago

function order(overrides) {
  return {
    txnId: 'AAAAAAAAAA',
    source: 'internal',
    timestamp: NOW,
    amountPoisha: 100000, // ৳1,000.00
    rawRowRef: 0,
    meta: {},
    ...overrides,
  };
}

function payout(overrides) {
  return {
    txnId: 'AAAAAAAAAA',
    source: 'bkash',
    timestamp: NOW,
    amountPoisha: 98150, // ৳1,000 net of 1.85% bKash fee
    rawRowRef: 0,
    meta: {},
    ...overrides,
  };
}

function flagFor(rows, txnId) {
  return rows.find((r) => r.txnId === txnId)?.flag;
}

describe('matchTransactions', () => {
  it('flags a clean settlement as MATCHED', () => {
    const rows = matchTransactions({
      orders: [order({ txnId: 'BKS0000001' })],
      payouts: [payout({ txnId: 'BKS0000001' })],
      settings: SETTINGS,
    });
    expect(flagFor(rows, 'BKS0000001')).toBe('MATCHED');
  });

  it('flags a materially short settlement as PARTIAL_SETTLEMENT', () => {
    const rows = matchTransactions({
      orders: [order({ txnId: 'BKS0000002' })],
      payouts: [payout({ txnId: 'BKS0000002', amountPoisha: 50000 })],
      settings: SETTINGS,
    });
    expect(flagFor(rows, 'BKS0000002')).toBe('PARTIAL_SETTLEMENT');
  });

  it('flags a settlement well above the expected net as AMOUNT_MISMATCH', () => {
    const rows = matchTransactions({
      orders: [order({ txnId: 'BKS0000003' })],
      payouts: [payout({ txnId: 'BKS0000003', amountPoisha: 150000 })],
      settings: SETTINGS,
    });
    expect(flagFor(rows, 'BKS0000003')).toBe('AMOUNT_MISMATCH');
  });

  it('flags a recent order with no matching payout as ORPHAN_ORDER', () => {
    const rows = matchTransactions({
      orders: [order({ txnId: 'BKS0000004', timestamp: NOW })],
      payouts: [],
      settings: SETTINGS,
    });
    expect(flagFor(rows, 'BKS0000004')).toBe('ORPHAN_ORDER');
  });

  it('escalates an aging unmatched order to STALE_UNSETTLED', () => {
    const rows = matchTransactions({
      orders: [order({ txnId: 'BKS0000005', timestamp: OLD })],
      payouts: [],
      settings: SETTINGS,
    });
    expect(flagFor(rows, 'BKS0000005')).toBe('STALE_UNSETTLED');
  });

  it('flags a payout with no matching order as ORPHAN_PAYOUT', () => {
    const rows = matchTransactions({
      orders: [],
      payouts: [payout({ txnId: 'BKS0000006' })],
      settings: SETTINGS,
    });
    expect(flagFor(rows, 'BKS0000006')).toBe('ORPHAN_PAYOUT');
  });

  it('flags a repeated TxnID within the payout statement as DUPLICATE_TXNID', () => {
    const rows = matchTransactions({
      orders: [order({ txnId: 'BKS0000007' })],
      payouts: [payout({ txnId: 'BKS0000007' }), payout({ txnId: 'BKS0000007', rawRowRef: 1 })],
      settings: SETTINGS,
    });
    expect(flagFor(rows, 'BKS0000007')).toBe('DUPLICATE_TXNID');
  });

  it('flags an unmatched order whose TxnID fails every known provider shape as MALFORMED_TXNID', () => {
    const rows = matchTransactions({
      orders: [order({ txnId: 'AB1' })], // too short for both bKash (10) and Nagad (8–12) patterns
      payouts: [],
      settings: SETTINGS,
    });
    expect(flagFor(rows, 'AB1')).toBe('MALFORMED_TXNID');
  });

  // --- FEE_DRIFT reachability (the fix) ----------------------------------

  it('flags FEE_DRIFT when the provider charges a higher rate than configured (৳1,000 order, 2.05% vs 1.85%)', () => {
    // bKash configured at 1.85%, but provider actually charges 2.05%
    // At 1.85%: expected net = 100000 - 1850 = 98150
    // At 2.05%: actual net   = 100000 - 2050 = 97950
    // delta = 200 poisha — exceeds the 100 poisha tolerance, but is fully
    // explained by a fee rate shift, so should be FEE_DRIFT, not AMOUNT_MISMATCH.
    const rows = matchTransactions({
      orders: [order({ txnId: 'BKS0000010' })],
      payouts: [payout({ txnId: 'BKS0000010', amountPoisha: 97950 })],
      settings: SETTINGS,
    });
    expect(flagFor(rows, 'BKS0000010')).toBe('FEE_DRIFT');
  });

  it('flags FEE_DRIFT on a smaller ৳500 order with 0.5pp drift', () => {
    // 50000 poisha gross, configured bKash 1.85%, actual 2.35%
    // Expected: 50000 - 925 = 49075
    // Actual:   50000 - 1175 = 48825
    // delta = 250 poisha — exceeds tolerance, explained by fee drift.
    const rows = matchTransactions({
      orders: [order({ txnId: 'BKS0000011', amountPoisha: 50000 })],
      payouts: [payout({ txnId: 'BKS0000011', amountPoisha: 48825 })],
      settings: SETTINGS,
    });
    expect(flagFor(rows, 'BKS0000011')).toBe('FEE_DRIFT');
  });

  it('keeps AMOUNT_MISMATCH when the delta is NOT explainable by fee drift alone', () => {
    // Gross 100000, configured bKash 1.85%, payout 110000 — an overpayment
    // cannot be a fee (fees only reduce the amount), so this stays AMOUNT_MISMATCH.
    const rows = matchTransactions({
      orders: [order({ txnId: 'BKS0000012' })],
      payouts: [payout({ txnId: 'BKS0000012', amountPoisha: 110000 })],
      settings: SETTINGS,
    });
    expect(flagFor(rows, 'BKS0000012')).toBe('AMOUNT_MISMATCH');
  });

  it('applies Rocket fee rate correctly when configured', () => {
    const settingsWithRocket = {
      ...SETTINGS,
      feeRatesByProvider: { ...SETTINGS.feeRatesByProvider, rocket: 0.018 },
    };
    // Gross 100000, Rocket at 1.8% → expected net 98200
    const rows = matchTransactions({
      orders: [order({ txnId: 'RKT000000A' })],
      payouts: [payout({ txnId: 'RKT000000A', source: 'rocket', amountPoisha: 98200 })],
      settings: settingsWithRocket,
    });
    expect(flagFor(rows, 'RKT000000A')).toBe('MATCHED');
  });
});
