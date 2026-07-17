import { formatPoisha } from './currency';

/**
 * exportCsv.js
 * -------------------------------------------------------------------------
 * Serializes filtered reconciled rows to CSV and triggers a browser download
 * via Blob + <a download>. No external dependency — just string building,
 * a Blob, and a disposable anchor element. This is the "Export" button's
 * actual implementation, wired from ReconciliationWorkspace.
 *
 * @param {import('../engine/types').ReconciledRow[]} rows
 * @param {string} [filename='reconciliation-export.csv']
 */
export function exportRowsToCsv(rows, filename = 'reconciliation-export.csv') {
  const headers = [
    'TxnID',
    'Flag',
    'Order Amount (BDT)',
    'Payout Amount (BDT)',
    'Expected Net (BDT)',
    'Delta (BDT)',
    'Provider',
    'Implied Fee Rate',
    'Order Ref',
    'Flagged At',
  ];

  const csvRows = [headers.join(',')];

  for (const row of rows) {
    const cells = [
      escapeCsvCell(row.txnId),
      escapeCsvCell(row.flag),
      row.order ? formatPoisha(row.order.amountPoisha) : '',
      row.payout ? formatPoisha(row.payout.amountPoisha) : '',
      formatPoisha(row.expectedNetPoisha),
      formatPoisha(row.deltaPoisha),
      escapeCsvCell(row.payout?.source ?? row.order?.meta?.claimedProvider ?? ''),
      row.impliedFeeRate ? (row.impliedFeeRate * 100).toFixed(2) + '%' : '',
      escapeCsvCell(row.order?.meta?.orderRef ?? ''),
      escapeCsvCell(row.flaggedAt),
    ];
    csvRows.push(cells.join(','));
  }

  const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();

  // Clean up synchronously — the download starts before the anchor is removed.
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

/** Wrap a cell value in double-quotes if it contains commas, quotes, or newlines. */
function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
