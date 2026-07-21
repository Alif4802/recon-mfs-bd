import React, { useState } from 'react';
import { Lock, Unlock, AlertCircle, RefreshCw } from 'lucide-react';
import { useAppStore } from '../../stores';

interface PinGateProps {
  children: React.ReactNode;
}

export default function PinGate({ children }: PinGateProps): React.JSX.Element {
  const isLocked = useAppStore((s) => s.settings.isLocked);
  const { unlockSession, resetSession } = useAppStore((s) => s.persistenceActions);

  const [pin, setPin] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [showResetConfirm, setShowResetConfirm] = useState<boolean>(false);

  if (!isLocked) {
    return <>{children}</>;
  }

  const handleUnlock = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!pin) return;
    setError('');
    setLoading(true);

    try {
      const success = await unlockSession(pin);
      if (!success) {
        setError('Incorrect PIN. Please try again.');
      }
    } catch (err: unknown) {
      console.error(err);
      setError('Incorrect PIN. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = (): void => {
    resetSession();
    setShowResetConfirm(false);
    setPin('');
    setError('');
  };

  return (
    <div className="fixed inset-0 bg-paper z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-ledger border border-paper-line bg-paper-raised p-6 shadow-lg text-center">
        <div className="flex justify-center mb-4">
          <div className="rounded-full bg-taka-light p-3.5 text-taka">
            <Lock className="h-6 w-6" />
          </div>
        </div>

        <h2 className="font-display text-lg font-bold text-ink mb-1.5">Ledger Locked</h2>
        <p className="text-xs text-ink-soft mb-6 px-4">
          Your payout data and custom configurations are encrypted locally. Enter your secure PIN to continue.
        </p>

        {!showResetConfirm ? (
          <form onSubmit={handleUnlock} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <input
                type="password"
                pattern="[0-9]*"
                inputMode="numeric"
                maxLength={6}
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value.replace(/[^0-9]/g, ''));
                  setError('');
                }}
                placeholder="Enter secure PIN"
                className="w-full text-center rounded-ledger border border-paper-line bg-paper py-3 font-mono text-xl tracking-widest text-ink focus:border-taka focus:outline-none placeholder:text-ink-faint placeholder:text-sm placeholder:tracking-normal"
                disabled={loading}
                autoFocus
              />
            </div>

            {error && (
              <div className="flex items-center justify-center gap-1.5 text-xs text-stamp-red bg-stamp-red-light p-2 rounded-ledger">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || pin.length < 4}
              className="w-full flex items-center justify-center gap-2 rounded-ledger bg-taka py-2.5 text-sm font-semibold text-paper hover:bg-taka-dark transition-colors disabled:bg-paper-line disabled:text-ink-faint disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>Unlocking…</span>
                </>
              ) : (
                <>
                  <Unlock className="h-4 w-4" />
                  <span>Unlock Ledger</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowResetConfirm(true)}
              className="mt-4 text-xs font-semibold text-stamp-red hover:underline"
            >
              Forgot PIN? Reset Ledger
            </button>
          </form>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex items-start gap-2 bg-stamp-red-light p-3 rounded-ledger text-left text-xs text-stamp-red">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block mb-0.5">Warning: Decryption is Permanent</span>
                This will completely wipe all transaction records, layouts, and configurations from this browser. This action cannot be undone.
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 rounded-ledger border border-paper-line py-2 text-xs font-semibold text-ink-soft hover:bg-paper-raised"
              >
                Go Back
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="flex-1 rounded-ledger bg-stamp-red py-2 text-xs font-semibold text-paper hover:bg-opacity-90"
              >
                Reset Ledger
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
