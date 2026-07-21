import { normalizeTransaction } from '../normalizeTransaction';
import { toPoisha } from '../../utils/currency';

/**
 * nagadAdapter.js
 * -------------------------------------------------------------------------
 * Maps a raw Nagad Merchant portal statement export to the shared
 * Transaction shape. As with the bKash adapter: VERIFY exact column names
 * against a real exported statement before production use — Nagad's export
 * schema was not independently confirmable from public documentation, so
 * the keys below are a best-effort starting mapping, not a guarantee.
 */
export const nagadHeaderSignature = ['transaction reference', 'amount', 'type'];

/**
 * @param {Record<string, string>[]} rawRows - parsed with header row as keys
 * @param {Record<string, string>} [mapping={}] - custom column mappings
 * @returns {import('../../engine/types').Transaction[]}
 */
export function parseNagadStatement(rawRows, mapping = {}) {
  return rawRows.map((row, index) =>
    normalizeTransaction({
      rawTxnId: row[mapping.trxId] ?? row['Transaction Reference'] ?? row['TxnID'] ?? row['Reference No'],
      source: 'nagad',
      rawTimestamp: row[mapping.timestamp] ?? row['Date'] ?? row['Date/Time'] ?? row['Transaction Date'],
      rawAmount: row[mapping.amount] ?? row['Amount'],
      rowIndex: index,
      meta: {
        feeChargedPoisha: row['Charge'] !== undefined ? toPoisha(row['Charge']) : undefined,
        senderMobile: mapping.senderMobile ? row[mapping.senderMobile] : undefined,
      },
    })
  );
}
