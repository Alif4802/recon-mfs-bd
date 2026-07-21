export interface Transaction {
  txnId: string;
  source: 'bkash' | 'nagad' | 'rocket' | 'internal';
  timestamp: string;
  amountPoisha: number;
  rawRowRef: number;
  meta?: {
    customerPhoneLast4?: string;
    orderRef?: string;
    feeChargedPoisha?: number;
    reference?: string;
    claimedProvider?: 'bkash' | 'nagad' | 'rocket';
    senderMobile?: string;
  };
}

export type AnomalyFlag =
  | 'MATCHED'
  | 'AMOUNT_MISMATCH'
  | 'FEE_DRIFT'
  | 'PARTIAL_SETTLEMENT'
  | 'ORPHAN_PAYOUT'
  | 'ORPHAN_ORDER'
  | 'MALFORMED_TXNID'
  | 'DUPLICATE_TXNID'
  | 'STALE_UNSETTLED';

export interface ReconciledRow {
  txnId: string;
  order: Transaction | null;
  payout: Transaction | null;
  expectedNetPoisha: number;
  deltaPoisha: number;
  impliedFeeRate: number;
  flag: AnomalyFlag;
  flaggedAt: string;
}

export type ExportFilterOption = 'all' | 'anomalies' | 'matched';

/** Convert poisha directly to a plain BDT decimal string (e.g. 75.00 or -7.45) */
function formatPoishaPlain(poisha: number | null | undefined): string {
  if (poisha === undefined || poisha === null || Number.isNaN(poisha)) {
    return '0.00';
  }
  return (poisha / 100).toFixed(2);
}

/** Wrap a cell value in double-quotes if it contains commas, quotes, or newlines. */
function escapeCsvCell(value: unknown): string {
  let str = String(value ?? '').trim();
  if (str === 'NaN' || str.toUpperCase() === 'NAN') {
    return '0.00';
  }

  const injectionChars = ['=', '+', '-', '@'];
  if (injectionChars.some(char => str.startsWith(char))) {
    if (str.startsWith('-')) {
      const isNumeric = !Number.isNaN(Number(str.replace(/,/g, '')));
      if (!isNumeric) {
        str = `'${str}`; // Neutralize formula injection
      }
    } else {
      str = `'${str}`; // Neutralize formula injection
    }
  }

  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  if (str.startsWith('-') || str.startsWith('\'')) {
    return `"${str}"`;
  }
  return str;
}

/**
 * Serializes filtered reconciled rows to CSV and triggers a browser download
 * via Blob + <a download>.
 */
export function exportRowsToCsv(
  rows: ReconciledRow[],
  filterOption: ExportFilterOption = 'all',
  filename = 'reconciliation-export.csv'
): void {
  let filteredRows = rows;
  if (filterOption === 'anomalies') {
    filteredRows = rows.filter((row) => row.flag !== 'MATCHED');
  } else if (filterOption === 'matched') {
    filteredRows = rows.filter((row) => row.flag === 'MATCHED');
  }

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

  for (const row of filteredRows) {
    const cells = [
      escapeCsvCell(row.txnId),
      escapeCsvCell(row.flag),
      row.order ? formatPoishaPlain(row.order.amountPoisha) : '',
      row.payout ? formatPoishaPlain(row.payout.amountPoisha) : '',
      formatPoishaPlain(row.expectedNetPoisha),
      formatPoishaPlain(row.deltaPoisha),
      escapeCsvCell(row.payout?.source ?? row.order?.meta?.claimedProvider ?? ''),
      row.impliedFeeRate ? (row.impliedFeeRate * 100).toFixed(2) + '%' : '',
      escapeCsvCell(row.order?.meta?.orderRef ?? ''),
      escapeCsvCell(row.flaggedAt),
    ];
    csvRows.push(cells.join(','));
  }

  // Prepend UTF-8 BOM (\uFEFF) so Excel respects UTF-8 natively
  const csvContent = '\uFEFF' + csvRows.join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();

  // Clean up
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
