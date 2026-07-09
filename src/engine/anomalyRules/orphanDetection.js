import { daysSince } from '../../utils/dateNormalize';

/**
 * orphanDetection.js
 * -------------------------------------------------------------------------
 * An order with no matching payout is either "not paid yet" (fine, still
 * pending) or "aging and needs attention" (STALE_UNSETTLED). This escalates
 * the flag once it crosses the merchant-configured threshold, so it doesn't
 * quietly rot at the bottom of the grid.
 *
 * @param {import('../types').Transaction} order
 * @param {number} staleUnsettledDays
 * @returns {'ORPHAN_ORDER'|'STALE_UNSETTLED'}
 */
export function classifyOrphanOrder(order, staleUnsettledDays) {
  return daysSince(order.timestamp) > staleUnsettledDays ? 'STALE_UNSETTLED' : 'ORPHAN_ORDER';
}
