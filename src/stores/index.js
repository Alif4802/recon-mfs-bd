import { create } from 'zustand';
import { createIngestionSlice } from './ingestionSlice';
import { createTransactionSlice } from './transactionSlice';
import { createReconciliationSlice } from './reconciliationSlice';
import { createSettingsSlice } from './settingsSlice';
import { createUiSlice } from './uiSlice';
import { encryptData, decryptData } from '../utils/cryptoStorage';

let activePin = '';

/**
 * Composed store using Zustand's "slices" pattern: each slice is a plain
 * function of (set, get) that owns one namespaced branch of state.
 */
export const useAppStore = create((set, get) => {
  const slices = {
    ...createIngestionSlice(set, get),
    ...createTransactionSlice(set, get),
    ...createReconciliationSlice(set, get),
    ...createSettingsSlice(set, get),
    ...createUiSlice(set, get),
  };

  return {
    ...slices,
    persistenceActions: {
      enablePersistence: async (pin) => {
        activePin = pin;
        set((state) => ({
          settings: {
            ...state.settings,
            encryptedPersistenceEnabled: true,
            isLocked: false,
          },
        }));
        await get().persistenceActions.saveSession();
      },

      disablePersistence: () => {
        activePin = '';
        if (typeof window !== 'undefined') {
          window.localStorage.removeItem('mfs_recon_envelope');
        }
        set((state) => ({
          settings: {
            ...state.settings,
            encryptedPersistenceEnabled: false,
            isLocked: false,
          },
        }));
      },

      unlockSession: async (pin) => {
        if (typeof window === 'undefined') return false;
        const envelopeStr = window.localStorage.getItem('mfs_recon_envelope');
        if (!envelopeStr) {
          throw new Error('No saved session found.');
        }
        const envelope = JSON.parse(envelopeStr);
        const decrypted = await decryptData(pin, envelope);

        activePin = pin;
        set((state) => ({
          transactions: {
            orders: decrypted.orders || [],
            payouts: decrypted.payouts || [],
          },
          settings: {
            ...state.settings,
            feeRatesByProvider: decrypted.settings.feeRatesByProvider || state.settings.feeRatesByProvider,
            amountTolerancePoisha: decrypted.settings.amountTolerancePoisha ?? state.settings.amountTolerancePoisha,
            staleUnsettledDays: decrypted.settings.staleUnsettledDays ?? state.settings.staleUnsettledDays,
            encryptedPersistenceEnabled: true,
            isLocked: false,
          },
        }));
        return true;
      },

      lockSession: () => {
        activePin = '';
        set((state) => ({
          transactions: { orders: [], payouts: [] },
          settings: {
            ...state.settings,
            isLocked: true,
          },
        }));
      },

      resetSession: () => {
        activePin = '';
        if (typeof window !== 'undefined') {
          window.localStorage.removeItem('mfs_recon_envelope');
        }
        set((state) => ({
          transactions: { orders: [], payouts: [] },
          settings: {
            ...state.settings,
            feeRatesByProvider: { bkash: 0.0185, nagad: 0.015, rocket: 0.018 },
            amountTolerancePoisha: 100,
            staleUnsettledDays: 3,
            encryptedPersistenceEnabled: false,
            isLocked: false,
          },
          reconciliation: {
            rows: [],
            analytics: null,
            status: 'idle',
          },
        }));
      },

      saveSession: async () => {
        const state = get();
        if (!state.settings.encryptedPersistenceEnabled || !activePin) return;

        const payload = {
          orders: state.transactions.orders,
          payouts: state.transactions.payouts,
          settings: {
            feeRatesByProvider: state.settings.feeRatesByProvider,
            amountTolerancePoisha: state.settings.amountTolerancePoisha,
            staleUnsettledDays: state.settings.staleUnsettledDays,
          },
        };

        try {
          const envelope = await encryptData(activePin, payload);
          if (typeof window !== 'undefined') {
            window.localStorage.setItem('mfs_recon_envelope', JSON.stringify(envelope));
          }
        } catch (err) {
          console.error('Failed to auto-save encrypted session:', err);
        }
      },
    },
  };
});

// Setup auto-save listener on state changes
useAppStore.subscribe((state, prevState) => {
  const hasTxnsChanged =
    state.transactions.orders !== prevState.transactions.orders ||
    state.transactions.payouts !== prevState.transactions.payouts;
  const hasSettingsChanged =
    state.settings.feeRatesByProvider !== prevState.settings.feeRatesByProvider ||
    state.settings.amountTolerancePoisha !== prevState.settings.amountTolerancePoisha ||
    state.settings.staleUnsettledDays !== prevState.settings.staleUnsettledDays ||
    state.settings.encryptedPersistenceEnabled !== prevState.settings.encryptedPersistenceEnabled;

  if ((hasTxnsChanged || hasSettingsChanged) && state.settings.encryptedPersistenceEnabled && activePin) {
    useAppStore.getState().persistenceActions.saveSession();
  }
});

