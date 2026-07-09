import { useVirtualizer } from '@tanstack/react-virtual';

/**
 * useVirtualizedRows
 * -------------------------------------------------------------------------
 * Thin wrapper around TanStack Virtual so both `MatrixGrid` (desktop/tablet)
 * and `CardList` (mobile) share one windowing strategy instead of each
 * re-implementing scroll math. Renders only the ~20–40 rows in view
 * regardless of whether `rows` has 50 or 5,000 entries — this is what keeps
 * the DOM node count (and therefore scroll/paint cost) constant as the
 * dataset grows.
 *
 * @param {Object} params
 * @param {React.RefObject<HTMLElement>} params.scrollContainerRef
 * @param {number} params.rowCount
 * @param {number} params.estimateRowHeight - px, rough average is fine
 */
export function useVirtualizedRows({ scrollContainerRef, rowCount, estimateRowHeight }) {
  return useVirtualizer({
    count: rowCount,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: () => estimateRowHeight,
    overscan: 8,
  });
}
