/**
 * reconciliationSlice
 * -------------------------------------------------------------------------
 * Holds the OUTPUT of the matching engine — reconciled rows + the derived
 * analytics snapshot. This is the slice the Matrix Grid, Card List, and
 * Analytics Panel actually subscribe to. It never runs computation itself;
 * `useReconciliationWorker` writes into it once a worker pass completes.
 */
export const createReconciliationSlice = (set, get) => ({
  reconciliation: {
    /** @type {import('../engine/types').ReconciledRow[]} */
    rows: [],
    /** @type {import('../engine/types').AnalyticsSnapshot|null} */
    analytics: null,
    status: 'idle', // 'idle' | 'computing' | 'ready' | 'error'
    lastRunAt: null,
  },

  reconciliationActions: {
    beginRun: () =>
      set((state) => ({
        reconciliation: { ...state.reconciliation, status: 'computing' },
      })),

    setResult: ({ rows, analytics }) =>
      set(() => ({
        reconciliation: {
          rows,
          analytics,
          status: 'ready',
          lastRunAt: new Date().toISOString(),
        },
      })),

    setError: (message) =>
      set((state) => ({
        reconciliation: { ...state.reconciliation, status: 'error', error: message },
      })),
  },
});
