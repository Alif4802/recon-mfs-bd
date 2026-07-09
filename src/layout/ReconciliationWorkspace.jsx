import { useMemo } from 'react';
import { useAppStore } from '../stores';
import { useShallow } from 'zustand/react/shallow';
import { useResponsiveView } from '../hooks/useResponsiveView';
import MatrixToolbar from '../components/matrix/MatrixToolbar';
import MatrixGrid from './responsive/MatrixGrid';
import CardList from './responsive/CardList';

/**
 * ReconciliationWorkspace
 * -------------------------------------------------------------------------
 * Applies the UI-only filters (flag chips + search) to the already-reconciled
 * dataset, then hands the filtered rows to whichever layout
 * `useResponsiveView` picks. Filtering runs in a memo keyed on the actual
 * inputs that matter — it recomputes when rows/filters change, never on
 * unrelated re-renders (e.g. a settings-panel toggle elsewhere on the page).
 */
export default function ReconciliationWorkspace() {
  const { rows, status } = useAppStore(
    useShallow((s) => ({ rows: s.reconciliation.rows, status: s.reconciliation.status }))
  );
  const { activeFlagFilters, searchQuery } = useAppStore(
    useShallow((s) => ({ activeFlagFilters: s.ui.activeFlagFilters, searchQuery: s.ui.searchQuery }))
  );
  const view = useResponsiveView();

  const filteredRows = useMemo(() => {
    const query = searchQuery.trim().toUpperCase();
    return rows.filter((row) => {
      if (activeFlagFilters.length > 0 && !activeFlagFilters.includes(row.flag)) return false;
      if (query && !row.txnId.includes(query)) return false;
      return true;
    });
  }, [rows, activeFlagFilters, searchQuery]);

  function handleExport() {
    // CSV serialization is intentionally kept out of this component — wire
    // this up to a small `utils/exportCsv.js` helper (Blob + <a download>,
    // no library needed) when you get to that feature.
    console.info('Export requested for', filteredRows.length, 'rows');
  }

  if (status === 'computing') {
    return <div className="py-16 text-center text-sm text-ink-faint">Reconciling…</div>;
  }

  return (
    <section className="flex flex-col gap-3">
      <MatrixToolbar onExport={handleExport} />
      {view === 'matrix' ? <MatrixGrid rows={filteredRows} /> : <CardList rows={filteredRows} />}
    </section>
  );
}
