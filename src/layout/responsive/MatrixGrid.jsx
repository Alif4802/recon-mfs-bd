import { useRef } from 'react';
import { useVirtualizedRows } from '../../hooks/useVirtualizedRows';
import MatrixRow from '../../components/matrix/MatrixRow';

const ROW_HEIGHT_PX = 56;

/**
 * MatrixGrid (desktop/tablet)
 * -------------------------------------------------------------------------
 * Virtualized side-by-side reconciliation view. Only the rows in the
 * viewport (~15-25 at a time) are ever mounted, regardless of whether
 * `rows` has 50 or 5,000 entries — this is the component where the
 * performance architecture in the blueprint actually gets applied.
 *
 * @param {{ rows: import('../../engine/types').ReconciledRow[] }} props
 */
export default function MatrixGrid({ rows }) {
  const scrollContainerRef = useRef(null);
  const virtualizer = useVirtualizedRows({
    scrollContainerRef,
    rowCount: rows.length,
    estimateRowHeight: ROW_HEIGHT_PX,
  });

  return (
    <div className="rounded-ledger border border-paper-line bg-paper-raised">
      <div className="grid grid-cols-[1fr_1fr_auto_auto] gap-4 border-b border-paper-line px-4 py-2 text-xs
        uppercase tracking-stamp text-ink-faint">
        <span>Order (expected)</span>
        <span>Payout (received)</span>
        <span className="text-right">Delta</span>
        <span>Flag</span>
      </div>

      <div ref={scrollContainerRef} className="h-[560px] overflow-y-auto">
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
              <MatrixRow row={rows[virtualRow.index]} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
