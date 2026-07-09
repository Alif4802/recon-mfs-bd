import { memo } from 'react';
import { formatPoisha } from '../../utils/currency';
import FlagBadge from './FlagBadge';

/**
 * MatrixRow
 * -------------------------------------------------------------------------
 * One transaction, side-by-side: order (what the shop expected) vs. payout
 * (what actually landed), with the delta and flag surfaced last so the eye
 * lands on the verdict. Wrapped in React.memo, keyed by `txnId` (not array
 * index) at the call site — virtualized scrolling re-renders the visible
 * window every frame, so keeping this cheap to re-render matters.
 *
 * @param {{ row: import('../../engine/types').ReconciledRow }} props
 */
function MatrixRow({ row }) {
  return (
    <div className="grid grid-cols-[1fr_1fr_auto_auto] items-center gap-4 border-b border-paper-line px-4 py-2.5 text-sm">
      <div className="min-w-0">
        <div className="truncate figure text-ink">{row.order ? formatPoisha(row.order.amountPoisha) : '—'}</div>
        <div className="truncate text-xs text-ink-faint">{row.order?.meta?.orderRef ?? 'No matching order'}</div>
      </div>

      <div className="min-w-0">
        <div className="truncate figure text-ink">{row.payout ? formatPoisha(row.payout.amountPoisha) : '—'}</div>
        <div className="truncate text-xs uppercase text-ink-faint">{row.payout?.source ?? 'No payout received'}</div>
      </div>

      <div className={`figure text-right ${row.deltaPoisha === 0 ? 'text-ink-faint' : 'text-stamp-red'}`}>
        {formatPoisha(row.deltaPoisha)}
      </div>

      <FlagBadge flag={row.flag} />
    </div>
  );
}

export default memo(MatrixRow);
