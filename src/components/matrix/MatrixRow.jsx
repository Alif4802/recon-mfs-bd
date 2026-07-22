import { memo } from 'react';
import { formatPoisha } from '../../utils/currency';
import FlagBadge from './FlagBadge';

/**
 * MatrixRow
 * -------------------------------------------------------------------------
 * High-density financial data grid row.
 * Uses font-mono for numbers, TrxIDs, and delta figures to ensure strict vertical
 * alignment. Crisp, subtle hover states for fast visual scanning.
 *
 * @param {{ row: import('../../engine/types').ReconciledRow }} props
 */
function MatrixRow({ row }) {
  const isDeltaZero = row.deltaPoisha === 0;

  return (
    <div className="grid grid-cols-[1.2fr_1.2fr_120px_140px] items-center gap-3 border-b border-paper-line px-3 py-1.5 text-xs transition-colors hover:bg-paper/70 font-body">
      {/* Column 1: Order Log (Expected) */}
      <div className="min-w-0 flex flex-col justify-center">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-semibold text-ink">
            {row.order ? formatPoisha(row.order.amountPoisha) : '—'}
          </span>
          {row.order?.txnId && (
            <span className="font-mono text-[11px] text-ink-soft bg-paper border border-paper-line rounded px-1 py-0.2 select-all">
              {row.order.txnId}
            </span>
          )}
        </div>
        <div className="truncate text-[10px] text-ink-faint mt-0.5">
          {row.order?.meta?.orderRef ? `Ref: ${row.order.meta.orderRef}` : 'No matching order'}
        </div>
      </div>

      {/* Column 2: MFS Payout (Received) */}
      <div className="min-w-0 flex flex-col justify-center">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-semibold text-ink">
            {row.payout ? formatPoisha(row.payout.amountPoisha) : '—'}
          </span>
          {row.payout?.source && (
            <span className="uppercase text-[10px] font-semibold text-taka border border-taka/20 bg-taka-light/50 px-1 py-0.2 rounded">
              {row.payout.source}
            </span>
          )}
        </div>
        <div className="truncate font-mono text-[10px] text-ink-faint mt-0.5">
          {row.payout?.txnId ? row.payout.txnId : 'No payout received'}
        </div>
      </div>

      {/* Column 3: Net Delta (Tabular Monospace) */}
      <div
        className={`font-mono text-xs font-semibold text-right ${
          isDeltaZero ? 'text-ink-faint' : 'text-stamp-red'
        }`}
      >
        {isDeltaZero ? '৳0.00' : formatPoisha(row.deltaPoisha)}
      </div>

      {/* Column 4: Verdict Flag */}
      <div className="flex justify-end">
        <FlagBadge flag={row.flag} />
      </div>
    </div>
  );
}

export default memo(MatrixRow);
