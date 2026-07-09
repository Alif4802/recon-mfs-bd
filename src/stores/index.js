import { create } from 'zustand';
import { createIngestionSlice } from './ingestionSlice';
import { createTransactionSlice } from './transactionSlice';
import { createReconciliationSlice } from './reconciliationSlice';
import { createSettingsSlice } from './settingsSlice';
import { createUiSlice } from './uiSlice';

/**
 * Composed store using Zustand's "slices" pattern: each slice is a plain
 * function of (set, get) that owns one namespaced branch of state. This is
 * one store under the hood (single provider-less hook), but components
 * should ALWAYS select the narrowest slice they need with a shallow-equality
 * selector — never the whole store — so a change in `ingestion` never
 * re-renders a component that only reads `ui`.
 *
 * Example:
 *   import { useShallow } from 'zustand/react/shallow';
 *   const rows = useAppStore((s) => s.reconciliation.rows);
 *   const { viewMode } = useAppStore(useShallow((s) => s.ui));
 */
export const useAppStore = create((...a) => ({
  ...createIngestionSlice(...a),
  ...createTransactionSlice(...a),
  ...createReconciliationSlice(...a),
  ...createSettingsSlice(...a),
  ...createUiSlice(...a),
}));
