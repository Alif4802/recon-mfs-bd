/**
 * transactionSlice
 * -------------------------------------------------------------------------
 * Holds the *normalized* datasets (post-parsing, post-adapter) that feed the
 * reconciliation engine: the internal order log, and the MFS payout records
 * from each provider.
 *
 * Performance note: these arrays are replaced wholesale (once per ingested
 * file), never mutated row-by-row and never spread-cloned inside a hot loop.
 * The O(n²) risk in this app isn't "storing 5,000 rows in Zustand" — it's
 * re-deriving/re-cloning that array on every unrelated render. The matching
 * itself happens in `engine/matchTransactions.js`, invoked from
 * `useReconciliationWorker`, which builds its own Map index internally and
 * never touches React state mid-computation.
 */
export const createTransactionSlice = (set, get) => ({
  transactions: {
    /** @type {import('../engine/types').Transaction[]} */
    orders: [],
    /** @type {import('../engine/types').Transaction[]} */
    payouts: [], // bKash + Nagad (+ future providers), distinguished by `.source`
  },

  transactionActions: {
    setOrders: (orders) =>
      set((state) => ({
        transactions: { ...state.transactions, orders },
      })),

    appendPayouts: (provider, newPayouts) =>
      set((state) => {
        // Replace-by-source-then-concat, not a full spread of the whole
        // combined dataset — keeps re-ingesting one provider's file cheap
        // even when the other provider already has thousands of rows loaded.
        const existingOthers = state.transactions.payouts.filter(
          (p) => p.source !== provider
        );
        const existingSame = state.transactions.payouts.filter(
          (p) => p.source === provider
        );
        return {
          transactions: {
            ...state.transactions,
            payouts: [...existingOthers, ...existingSame, ...newPayouts],
          },
        };
      }),

    clearTransactions: () =>
      set(() => ({ transactions: { orders: [], payouts: [] } })),
  },
});
