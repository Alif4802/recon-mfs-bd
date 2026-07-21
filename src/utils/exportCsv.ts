import { formatPoisha } from './currency';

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

/** Wrap a cell value in double-quotes if it contains commas, quotes, or newlines. */
function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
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

  // Clean up
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
