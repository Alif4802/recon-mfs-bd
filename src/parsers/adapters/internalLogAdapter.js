import { normalizeTransaction } from '../normalizeTransaction';

/**
 * internalLogAdapter.js
 * -------------------------------------------------------------------------
 * Maps the merchant's own order log (their Excel/Sheet export) to the shared
 * Transaction shape. Unlike the MFS adapters, this schema is authored by the
 * merchant themselves, so it's the most likely to vary shop-to-shop — expect
 * to adjust these column names, or better, expose a lightweight column-
 * mapping step in the Ingestion Panel UI so the merchant can point-and-map
 * their own headers instead of editing code.
 */
export const internalLogHeaderSignature = ['order id', 'expected amount'];

/**
 * @param {Record<string, string>[]} rawRows
 * @param {Record<string, string>} [mapping={}] - custom column mappings
 * @returns {import('../../engine/types').Transaction[]}
 */
export function parseInternalOrderLog(rawRows, mapping = {}) {
  return rawRows.map((row, index) =>
    normalizeTransaction({
      rawTxnId: row[mapping.trxId] ?? row['Buyer TxnID'] ?? row['TxnID'] ?? row['Transaction ID'],
      source: 'internal',
      rawTimestamp: row[mapping.timestamp] ?? row['Order Date'] ?? row['Date'],
      rawAmount: row[mapping.amount] ?? row['Expected Amount'] ?? row['Amount'],
      rowIndex: index,
      meta: {
        orderRef: row['Order ID'],
        customerPhoneLast4: (row[mapping.senderMobile] ?? row['Customer Phone'])?.slice?.(-4),
        claimedProvider: row['Payment Method']?.toLowerCase?.().includes('nagad')
          ? 'nagad'
          : row['Payment Method']?.toLowerCase?.().includes('rocket')
          ? 'rocket'
          : row['Payment Method']?.toLowerCase?.().includes('bkash')
          ? 'bkash'
          : undefined,
      },
    })
  );
}
