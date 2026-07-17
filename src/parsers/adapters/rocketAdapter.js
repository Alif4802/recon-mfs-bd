import { normalizeTransaction } from '../normalizeTransaction';
import { toPoisha } from '../../utils/currency';

/**
 * rocketAdapter.js
 * -------------------------------------------------------------------------
 * Maps a raw Rocket (DBBL Mobile Banking) merchant statement export to the
 * shared Transaction shape. As with the bKash and Nagad adapters: VERIFY
 * exact column names against a real exported statement before production
 * use — the keys below are a best-effort starting mapping based on known
 * Rocket merchant portal patterns.
 */
export const rocketHeaderSignature = ['transaction id', 'amount', 'transaction type'];

/**
 * @param {Record<string, string>[]} rawRows - parsed with header row as keys
 * @returns {import('../../engine/types').Transaction[]}
 */
export function parseRocketStatement(rawRows) {
  return rawRows.map((row, index) =>
    normalizeTransaction({
      rawTxnId: row['Transaction ID'] ?? row['TxnID'] ?? row['Reference'],
      source: 'rocket',
      rawTimestamp: row['Date'] ?? row['Date/Time'] ?? row['Transaction Date'],
      rawAmount: row['Amount'] ?? row['Credit'],
      rowIndex: index,
      meta: {
        feeChargedPoisha: row['Charge'] !== undefined ? toPoisha(row['Charge']) : undefined,
      },
    })
  );
}
