import { normalizeTransaction } from '../normalizeTransaction';
import { parseOrderLog, normalizeHeader } from '../orderLogParser';

/**
 * internalLogAdapter.js
 * -------------------------------------------------------------------------
 * Maps the merchant's own order log (their Excel/Sheet export) to the shared
 * Transaction shape. Utilizes orderLogParser.js for strict header mapping and
 * normalization.
 */
export const internalLogHeaderSignature = ['order id', 'expected amount'];

/**
 * @param {Record<string, string>[]} rawRows
 * @param {Record<string, string>} [mapping={}] - custom column mappings
 * @returns {import('../../engine/types').Transaction[]}
 */
export function parseInternalOrderLog(rawRows, mapping = {}) {
  const normalizedRows = parseOrderLog(rawRows);

  const mappedTrxId = normalizeHeader(mapping.trxId);
  const mappedTimestamp = normalizeHeader(mapping.timestamp);
  const mappedAmount = normalizeHeader(mapping.amount);
  const mappedSenderMobile = normalizeHeader(mapping.senderMobile);

  return normalizedRows.map((row, index) =>
    normalizeTransaction({
      rawTxnId: row[mappedTrxId] ?? row.trxId,
      source: 'internal',
      rawTimestamp: row[mappedTimestamp] ?? row.orderdate ?? row.date ?? '',
      rawAmount: row[mappedAmount] ?? row.expectedamount ?? row.amount ?? '0',
      rowIndex: index,
      meta: {
        orderRef: row.orderId,
        customerPhoneLast4: (row[mappedSenderMobile] ?? row.customerphone)?.slice?.(-4),
        claimedProvider: row.paymentmethod?.toLowerCase?.().includes('nagad')
          ? 'nagad'
          : row.paymentmethod?.toLowerCase?.().includes('rocket')
          ? 'rocket'
          : row.paymentmethod?.toLowerCase?.().includes('bkash')
          ? 'bkash'
          : undefined,
      },
    })
  );
}

