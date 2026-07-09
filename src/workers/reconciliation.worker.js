import * as Comlink from 'comlink';
import { matchTransactions } from '../engine/matchTransactions';
import { deriveAnalytics } from '../engine/deriveAnalytics';

/**
 * reconciliation.worker.js
 * -------------------------------------------------------------------------
 * Runs the matching + analytics pass off the main thread. Because
 * `engine/*` has zero DOM/React dependency, this file is almost entirely
 * plumbing — the actual logic is identical to calling the engine directly.
 * This is what keeps a mid-range Android browser scrolling and responsive
 * while a 5,000-row reconciliation computes in the background, instead of
 * triggering the "page unresponsive" warning on the main thread.
 */
const api = {
  /**
   * @param {Object} input
   * @param {import('../engine/types').Transaction[]} input.orders
   * @param {import('../engine/types').Transaction[]} input.payouts
   * @param {Object} input.settings
   */
  runReconciliation({ orders, payouts, settings }) {
    const rows = matchTransactions({ orders, payouts, settings });
    const analytics = deriveAnalytics(rows);
    return { rows, analytics };
  },
};

Comlink.expose(api);
