import { useCallback, useEffect, useRef } from 'react';
import * as Comlink from 'comlink';
import { useAppStore } from '../stores';

/**
 * useReconciliationWorker
 * -------------------------------------------------------------------------
 * Owns the worker's lifecycle and exposes a single `runReconciliation()`
 * function that:
 *   1. reads the current orders/payouts/settings from the store,
 *   2. dispatches them to the worker (off the main thread),
 *   3. writes the result back into `reconciliationSlice` once it resolves.
 *
 * Components never talk to the worker directly — they call this hook's
 * `runReconciliation`, typically after ingestion completes or a fee-tier
 * setting changes.
 */
export function useReconciliationWorker() {
  const workerRef = useRef(null);
  const proxyRef = useRef(null);

  useEffect(() => {
    const worker = new Worker(new URL('../workers/reconciliation.worker.js', import.meta.url), {
      type: 'module',
    });
    workerRef.current = worker;
    proxyRef.current = Comlink.wrap(worker);

    return () => {
      worker.terminate();
    };
  }, []);

  const runReconciliation = useCallback(async () => {
    const { transactions, settings, reconciliationActions } = useAppStore.getState();

    reconciliationActions.beginRun();
    try {
      const result = await proxyRef.current.runReconciliation({
        orders: transactions.orders,
        payouts: transactions.payouts,
        settings,
      });
      reconciliationActions.setResult(result);
    } catch (err) {
      reconciliationActions.setError(err?.message ?? 'Reconciliation failed');
    }
  }, []);

  return { runReconciliation };
}
