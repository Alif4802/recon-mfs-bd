/**
 * uiSlice
 * -------------------------------------------------------------------------
 * Purely presentational state. Isolated on purpose: toggling a filter chip
 * or typing in the search box must NEVER trigger a re-parse or re-match —
 * it only changes which already-reconciled rows are visible.
 */
export const createUiSlice = (set, get) => ({
  ui: {
    viewMode: 'auto', // 'auto' | 'matrix' | 'cards' — 'auto' picks by viewport width
    activeFlagFilters: [], // empty = show all flags
    searchQuery: '',
  },

  uiActions: {
    setViewMode: (mode) =>
      set((state) => ({ ui: { ...state.ui, viewMode: mode } })),

    toggleFlagFilter: (flag) =>
      set((state) => {
        const active = state.ui.activeFlagFilters.includes(flag);
        return {
          ui: {
            ...state.ui,
            activeFlagFilters: active
              ? state.ui.activeFlagFilters.filter((f) => f !== flag)
              : [...state.ui.activeFlagFilters, flag],
          },
        };
      }),

    setSearchQuery: (query) =>
      set((state) => ({ ui: { ...state.ui, searchQuery: query } })),
  },
});
