import { reconcileTransactions } from './reconcileEngine';

/**
 * matchTransactions.js
 * -------------------------------------------------------------------------
 * The reconciliation core entry point. Delegates to strict hash map reconciliation
 * in reconcileEngine.js.
 *
 * @param {Object} input
 * @param {import('./types').Transaction[]} input.orders
 * @param {import('./types').Transaction[]} input.payouts
 * @param {Object} input.settings
 * @returns {import('./types').ReconciledRow[]}
 */
export function matchTransactions({ orders, payouts, settings }) {
  return reconcileTransactions({ orders, payouts, settings });
}

