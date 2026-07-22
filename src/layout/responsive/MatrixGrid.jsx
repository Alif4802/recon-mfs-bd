import { useRef } from 'react';
import { useVirtualizedRows } from '../../hooks/useVirtualizedRows';
import MatrixRow from '../../components/matrix/MatrixRow';

const ROW_HEIGHT_PX = 44;

/**
 * MatrixGrid (desktop/tablet)
 * -------------------------------------------------------------------------
 * High-density virtualized data grid for financial scanning.
 * Strict column alignment, monochrome header rules, and zero visual fluff.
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
    <div className="rounded-ledger border border-paper-line bg-paper-raised overflow-hidden shadow-sm">
      {/* Header bar with monochrome typography */}
      <div className="grid grid-cols-[1.2fr_1.2fr_120px_140px] items-center gap-3 border-b border-paper-line bg-paper px-3 py-2 text-[11px] font-bold uppercase tracking-stamp text-ink-faint">
        <span>Internal Order Log (Expected)</span>
        <span>MFS Payout Statement (Received)</span>
        <span className="text-right">Net Delta</span>
        <span className="text-right">Audit Status</span>
      </div>

      <div ref={scrollContainerRef} className="h-[540px] overflow-y-auto">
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
