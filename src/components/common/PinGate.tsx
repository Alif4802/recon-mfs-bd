import React, { useState } from 'react';
import { ShieldCheck, Unlock, AlertCircle, RefreshCw } from 'lucide-react';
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
        setError('Invalid PIN code.');
      }
    } catch (err: unknown) {
      console.error(err);
      setError('Invalid PIN code.');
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
      <div className="w-full max-w-sm rounded-ledger border border-paper-line bg-paper-raised p-6 shadow-xl text-left">
        {/* Header */}
        <div className="flex items-center gap-2.5 mb-4 border-b border-paper-line pb-3">
          <div className="rounded border border-taka/30 bg-taka-light/50 p-2 text-taka shrink-0">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-sm font-bold uppercase tracking-stamp text-ink">
              Hardware Security Gate
            </h2>
            <p className="text-[11px] font-mono text-ink-faint">
              Encrypted Local Ledger State
            </p>
          </div>
        </div>

        <p className="text-xs text-ink-soft mb-4 leading-relaxed">
          Active statement datasets and settings are encrypted locally in your browser. Enter your 4-6 digit PIN to unlock.
        </p>

        {!showResetConfirm ? (
          <form onSubmit={handleUnlock} className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold uppercase tracking-stamp text-ink-faint">
                Security PIN Code
              </label>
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
                placeholder="••••••"
                className="w-full text-center rounded border border-paper-line bg-paper py-2.5 font-mono text-lg tracking-widest text-ink focus:border-taka focus:outline-none placeholder:text-ink-faint"
                disabled={loading}
                autoFocus
              />
            </div>

            {error && (
              <div className="flex items-center justify-center gap-1.5 text-xs text-stamp-red border border-stamp-red/30 bg-stamp-redLight/40 p-2 rounded font-mono">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || pin.length < 4}
              className="w-full flex items-center justify-center gap-2 rounded bg-taka py-2 text-xs font-semibold text-paper hover:bg-taka-dark transition-colors disabled:bg-paper-line disabled:text-ink-faint disabled:cursor-not-allowed shadow-sm"
            >
              {loading ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  <span>Decrypting Ledger…</span>
                </>
              ) : (
                <>
                  <Unlock className="h-3.5 w-3.5" />
                  <span>Unlock Session</span>
                </>
              )}
            </button>

            <div className="pt-2 text-center border-t border-paper-line mt-1">
              <button
                type="button"
                onClick={() => setShowResetConfirm(true)}
                className="text-[11px] font-mono text-stamp-red hover:underline"
              >
                Reset Ledger Session
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col gap-3">
            <div className="flex items-start gap-2 bg-stamp-redLight/50 border border-stamp-red/30 p-3 rounded text-left text-xs text-stamp-red">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <strong className="font-semibold block mb-0.5">Permanent Reset Warning</strong>
                This will wipe all cached statements and custom configurations from this browser tab. This cannot be undone.
              </div>
            </div>

            <div className="flex gap-2 mt-1">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 rounded border border-paper-line py-1.5 text-xs font-semibold text-ink-soft hover:bg-paper"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="flex-1 rounded bg-stamp-red py-1.5 text-xs font-semibold text-paper hover:bg-opacity-90"
              >
                Wipe Ledger
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
