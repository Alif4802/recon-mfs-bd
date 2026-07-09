import { useEffect, useState } from 'react';
import { useAppStore } from '../stores';

const MOBILE_BREAKPOINT_PX = 640; // matches Tailwind's `sm` — below this, the side-by-side
// Matrix Grid genuinely doesn't fit; this is a deliberate layout swap, not a squeeze.

/**
 * useResponsiveView
 * -------------------------------------------------------------------------
 * Resolves which reconciliation layout to render: the merchant's explicit
 * `ui.viewMode` override (if set to 'matrix' or 'cards') takes precedence;
 * otherwise it's derived from viewport width.
 *
 * @returns {'matrix'|'cards'}
 */
export function useResponsiveView() {
  const viewMode = useAppStore((s) => s.ui.viewMode);
  const [isNarrow, setIsNarrow] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < MOBILE_BREAKPOINT_PX
  );

  useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT_PX - 1}px)`);
    const update = () => setIsNarrow(mql.matches);
    update();
    mql.addEventListener('change', update);
    return () => mql.removeEventListener('change', update);
  }, []);

  if (viewMode === 'matrix' || viewMode === 'cards') return viewMode;
  return isNarrow ? 'cards' : 'matrix';
}
