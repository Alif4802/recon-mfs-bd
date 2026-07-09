import { useRef } from 'react';
import { useVirtualizedRows } from '../../hooks/useVirtualizedRows';
import { formatPoisha } from '../../utils/currency';
import FlagBadge from '../../components/matrix/FlagBadge';

const CARD_HEIGHT_PX = 104;

/**
 * TransactionCard
 * -------------------------------------------------------------------------
 * Mobile equivalent of a MatrixRow — the same three facts (expected,
 * received, flag) reflowed vertically instead of across four columns that
 * don't fit a phone screen. Same data, deliberately different shape.
 */
function TransactionCard({ row }) {
  return (
    <div className="mx-2 mb-2 rounded-ledger border border-paper-line bg-paper-raised p-3">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="truncate text-xs text-ink-faint">{row.order?.meta?.orderRef ?? row.txnId}</span>
        <FlagBadge flag={row.flag} />
      </div>
      <div className="flex items-center justify-between text-sm">
        <div>
          <div className="text-[11px] uppercase text-ink-faint">Expected</div>
          <div className="figure">{row.order ? formatPoisha(row.order.amountPoisha) : '—'}</div>
        </div>
        <div className="text-right">
          <div className="text-[11px] uppercase text-ink-faint">Received</div>
          <div className="figure">{row.payout ? formatPoisha(row.payout.amountPoisha) : '—'}</div>
        </div>
      </div>
    </div>
  );
}

/**
 * CardList (mobile)
 * -------------------------------------------------------------------------
 * @param {{ rows: import('../../engine/types').ReconciledRow[] }} props
 */
export default function CardList({ rows }) {
  const scrollContainerRef = useRef(null);
  const virtualizer = useVirtualizedRows({
    scrollContainerRef,
    rowCount: rows.length,
    estimateRowHeight: CARD_HEIGHT_PX,
  });

  return (
    <div ref={scrollContainerRef} className="h-[70vh] overflow-y-auto">
      <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
        {virtualizer.getVirtualItems().map((virtualRow) => (
          <div
            key={rows[virtualRow.index].txnId}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: virtualRow.size,
              transform: `translateY(${virtualRow.start}px)`,
            }}
          >
            <TransactionCard row={rows[virtualRow.index]} />
          </div>
        ))}
      </div>
    </div>
  );
}
