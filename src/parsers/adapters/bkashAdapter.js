import { normalizeTransaction } from '../normalizeTransaction';
import { toPoisha } from '../../utils/currency';

/**
 * bkashAdapter.js
 * -------------------------------------------------------------------------
 * Maps a raw bKash Merchant/PRA statement export to the shared Transaction
 * shape. Column names below reflect the fields bKash documents publicly
 * (Transaction ID, Type, Amount, Fee, Reference) — VERIFY against an actual
 * exported statement from your merchant portal before relying on this in
 * production, since exact header text/casing can shift between app
 * versions. This is the one file you'll likely need to hand-adjust first.
 */
export const bkashHeaderSignature = ['transaction id', 'amount', 'type'];

/**
 * @param {Record<string, string>[]} rawRows - parsed with header row as keys
 * @param {Record<string, string>} [mapping={}] - custom column mappings
 * @returns {import('../../engine/types').Transaction[]}
 */
export function parseBkashStatement(rawRows, mapping = {}) {
  return rawRows.map((row, index) =>
    normalizeTransaction({
      rawTxnId: row[mapping.trxId] ?? row['Transaction ID'] ?? row['TrxID'] ?? row['Trx ID'],
      source: 'bkash',
      rawTimestamp: row[mapping.timestamp] ?? row['Date'] ?? row['Date/Time'] ?? row['Transaction Date'],
      rawAmount: row[mapping.amount] ?? row['Amount'] ?? row['Credit'],
      rowIndex: index,
      meta: {
        feeChargedPoisha: row['Fee'] !== undefined ? toPoisha(row['Fee']) : undefined,
        reference: row['Reference'],
        senderMobile: mapping.senderMobile ? row[mapping.senderMobile] : undefined,
      },
    })
  );
}
