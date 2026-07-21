/**
 * orderLogParser.js
 * -------------------------------------------------------------------------
 * CSV parsing and header normalization for merchant order logs.
 * Normalizes all keys and values to prevent mapping/row-shifting anomalies.
 */

/**
 * Normalizes a header string by converting to lowercase and stripping spaces
 * and special characters.
 *
 * @param {string} header
 * @returns {string}
 */
export function normalizeHeader(header) {
  if (!header) return '';
  return header.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Parses and normalizes raw order log rows.
 *
 * @param {Record<string, string>[]} rawRows
 * @returns {Record<string, string>[]}
 */
export function parseOrderLog(rawRows) {
  if (!Array.isArray(rawRows)) return [];

  return rawRows.map((row) => {
    const normalizedRow = {};

    for (const [key, value] of Object.entries(row)) {
      const cleanKey = normalizeHeader(key);
      let mappedKey = cleanKey;

      // Map variations of TrxID explicitly to trxId
      if (['trxid', 'transactionid', 'txnid'].includes(cleanKey)) {
        mappedKey = 'trxId';
      }
      // Map variations of Order ID explicitly to orderId
      else if (['orderid', 'orderno', 'invoice'].includes(cleanKey)) {
        mappedKey = 'orderId';
      }

      let val = value !== undefined && value !== null ? String(value).trim() : '';

      // Trim whitespace and UPPERCASE all extracted trxId values
      if (mappedKey === 'trxId') {
        val = val.toUpperCase();
      }

      normalizedRow[mappedKey] = val;
    }

    // Guarantee default fields exist
    if (normalizedRow.trxId === undefined) normalizedRow.trxId = '';
    if (normalizedRow.orderId === undefined) normalizedRow.orderId = '';

    return normalizedRow;
  });
}
