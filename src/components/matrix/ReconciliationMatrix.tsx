import React, { useMemo } from 'react';
import MatrixGrid from '../../layout/responsive/MatrixGrid';
import CardList from '../../layout/responsive/CardList';

interface ReconciliationMatrixProps {
  rows: any[];
  view: 'matrix' | 'list';
}

export default function ReconciliationMatrix({
  rows,
  view,
}: ReconciliationMatrixProps): React.JSX.Element {
  const sanitizedRows = useMemo(() => {
    const data = Array.isArray(rows) ? rows : [];
    
    return data.map((row) => {
      const order = row?.order
        ? {
            ...row.order,
            txnId: row.order?.txnId ?? 'N/A',
            amountPoisha:
              typeof row.order?.amountPoisha === 'number'
                ? row.order.amountPoisha
                : parseFloat(String(row.order?.amountPoisha || 0)),
            timestamp: row.order?.timestamp ? String(row.order.timestamp) : 'Unknown Date',
            senderMobile: row.order?.senderMobile ?? '',
          }
        : null;

      const payout = row?.payout
        ? {
            ...row.payout,
            txnId: row.payout?.txnId ?? 'N/A',
            amountPoisha:
              typeof row.payout?.amountPoisha === 'number'
                ? row.payout.amountPoisha
                : parseFloat(String(row.payout?.amountPoisha || 0)),
            timestamp: row.payout?.timestamp ? String(row.payout.timestamp) : 'Unknown Date',
            senderMobile: row.payout?.senderMobile ?? '',
            source: row.payout?.source ?? 'N/A',
          }
        : null;

      return {
        ...row,
        txnId: row?.txnId ?? 'N/A',
        order,
        payout,
        deltaPoisha: typeof row?.deltaPoisha === 'number' ? row.deltaPoisha : 0,
        flag: row?.flag ?? 'UNMATCHED',
        flaggedAt: row?.flaggedAt ? String(row.flaggedAt) : 'Unknown Date',
      };
    });
  }, [rows]);

  return view === 'matrix' ? (
    <MatrixGrid rows={sanitizedRows} />
  ) : (
    <CardList rows={sanitizedRows} />
  );
}
