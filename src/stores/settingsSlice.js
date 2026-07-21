/**
 * settingsSlice
 * -------------------------------------------------------------------------
 * Merchant-configurable knobs that the reconciliation engine reads on every
 * run. Deliberately NOT hardcoded: real bKash/Nagad merchant fee rates vary
 * by negotiated account tier and volume, so a fixed constant would be wrong
 * for a meaningful share of merchants on day one.
 */
export const createSettingsSlice = (set, get) => ({
  settings: {
    feeRatesByProvider: {
      bkash: 0.0185, // upper end of the 1.5%–1.85% band the merchant quoted
      nagad: 0.015,
      rocket: 0.018,
    },
    amountTolerancePoisha: 100, // ±1.00 BDT rounding tolerance before flagging
    staleUnsettledDays: 3,
    encryptedPersistenceEnabled: typeof window !== 'undefined' ? !!window.localStorage.getItem('mfs_recon_envelope') : false,
    isLocked: typeof window !== 'undefined' ? !!window.localStorage.getItem('mfs_recon_envelope') : false,
  },

  settingsActions: {
    setFeeRate: (provider, rate) =>
      set((state) => ({
        settings: {
          ...state.settings,
          feeRatesByProvider: {
            ...state.settings.feeRatesByProvider,
            [provider]: rate,
          },
        },
      })),

    setAmountTolerancePoisha: (poisha) =>
      set((state) => ({
        settings: { ...state.settings, amountTolerancePoisha: poisha },
      })),

    setStaleUnsettledDays: (days) =>
      set((state) => ({
        settings: { ...state.settings, staleUnsettledDays: days },
      })),
  },
});
