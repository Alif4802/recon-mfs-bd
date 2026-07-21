import { describe, it, expect } from 'vitest';
import { reconcileTransactions } from '../reconcileEngine';

const SETTINGS = {
  feeRatesByProvider: { bkash: 0.0185, nagad: 0.015 },
  amountTolerancePoisha: 100, // ±1.00 BDT
  staleUnsettledDays: 3,
};

const NOW = new Date().toISOString();
const OLD = new Date(Date.now() - 10 * 86400000).toISOString(); // 10 days ago

function createOrder(overrides) {
  return {
    txnId: 'TXN12345',
    source: 'internal',
    timestamp: NOW,
    amountPoisha: 100000, // ৳1,000.00 expected gross
    rawRowRef: 0,
    meta: {},
    ...overrides,
  };
}

function createPayout(overrides) {
  return {
    txnId: 'TXN12345',
    source: 'bkash',
    timestamp: NOW,
    amountPoisha: 98150, // ৳1,000 net of 1.85% fee
    rawRowRef: 0,
    meta: {},
    ...overrides,
  };
}

describe('reconcileEngine', () => {
  it('should reconcile exact matches strictly by trxId map lookup', () => {
    const orders = [createOrder({ txnId: 'BKS0000001' }), createOrder({ txnId: 'BKS0000002' })];
    const payouts = [createPayout({ txnId: 'BKS0000002', amountPoisha: 98150 }), createPayout({ txnId: 'BKS0000001', amountPoisha: 98150 })];

    const rows = reconcileTransactions({ orders, payouts, settings: SETTINGS });
    expect(rows.length).toBe(2);

    const r1 = rows.find((r) => r.txnId === 'BKS0000001');
    expect(r1.flag).toBe('MATCHED');
    expect(r1.payout.txnId).toBe('BKS0000001');

    const r2 = rows.find((r) => r.txnId === 'BKS0000002');
    expect(r2.flag).toBe('MATCHED');
    expect(r2.payout.txnId).toBe('BKS0000002');
  });

  it('should flag PARTIAL_SETTLEMENT when payout is less than expected net', () => {
    const orders = [createOrder({ txnId: 'BKS0000001' })];
    const payouts = [createPayout({ txnId: 'BKS0000001', amountPoisha: 50000 })]; // ৳500 instead of ৳981.50

    const rows = reconcileTransactions({ orders, payouts, settings: SETTINGS });
    expect(rows[0].flag).toBe('PARTIAL_SETTLEMENT');
    expect(rows[0].payout).not.toBeNull();
  });

  it('should flag AMOUNT_MISMATCH when payout differs but not partial (e.g. overpayment)', () => {
    const orders = [createOrder({ txnId: 'BKS0000001' })];
    const payouts = [createPayout({ txnId: 'BKS0000001', amountPoisha: 120000 })]; // ৳1200 instead of ৳981.50

    const rows = reconcileTransactions({ orders, payouts, settings: SETTINGS });
    expect(rows[0].flag).toBe('AMOUNT_MISMATCH');
  });

  it('should flag as ORPHAN_ORDER (or STALE_UNSETTLED if old) when order trxId has no payout match (never index-match)', () => {
    const orders = [
      createOrder({ txnId: 'BKS0000001', timestamp: NOW }),
      createOrder({ txnId: 'BKS0000002', timestamp: OLD }),
    ];
    const payouts = [
      createPayout({ txnId: 'DIFFERENT_TXN', amountPoisha: 98150 }),
    ];

    const rows = reconcileTransactions({ orders, payouts, settings: SETTINGS });
    
    // Ensure we do not fall back to index matching (e.g. orders[0] matching payouts[0])
    const r1 = rows.find((r) => r.txnId === 'BKS0000001');
    expect(r1.payout).toBeNull();
    expect(r1.flag).toBe('ORPHAN_ORDER');

    const r2 = rows.find((r) => r.txnId === 'BKS0000002');
    expect(r2.payout).toBeNull();
    expect(r2.flag).toBe('STALE_UNSETTLED');
  });

  it('should flag remaining unclaimed MFS payouts as ORPHAN_PAYOUT', () => {
    const orders = [createOrder({ txnId: 'BKS0000001' })];
    const payouts = [
      createPayout({ txnId: 'BKS0000001', amountPoisha: 98150 }),
      createPayout({ txnId: 'UNCLAIMED', amountPoisha: 50000 }),
    ];

    const rows = reconcileTransactions({ orders, payouts, settings: SETTINGS });
    
    // We expect 2 rows: BKS001 (MATCHED) and UNCLAIMED (ORPHAN_PAYOUT)
    expect(rows.length).toBe(2);
    
    const orphan = rows.find((r) => r.txnId === 'UNCLAIMED');
    expect(orphan.flag).toBe('ORPHAN_PAYOUT');
    expect(orphan.order).toBeNull();
  });
});
