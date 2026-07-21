import React, { useState, useEffect } from 'react';
import { Settings, X, ShieldAlert, CheckCircle2, Shield, Eye, EyeOff } from 'lucide-react';
import { useAppStore } from '../../stores';

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SettingsPanel({ isOpen, onClose }: SettingsPanelProps): React.JSX.Element | null {
  const settings = useAppStore((s) => s.settings);
  const { setFeeRate, setAmountTolerancePoisha, setStaleUnsettledDays } = useAppStore((s) => s.settingsActions);
  const { enablePersistence, disablePersistence } = useAppStore((s) => s.persistenceActions);

  // Local state for persistence config wizard
  const [showPinWizard, setShowPinWizard] = useState<boolean>(false);
  const [pin, setPin] = useState<string>('');
  const [confirmPin, setConfirmPin] = useState<string>('');
  const [wizardError, setWizardError] = useState<string>('');
  const [showConfirmDisable, setShowConfirmDisable] = useState<boolean>(false);
  const [showPin, setShowPin] = useState<boolean>(false);

  // Close modal on Escape key press
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleTogglePersistence = (): void => {
    if (settings.encryptedPersistenceEnabled) {
      setShowConfirmDisable(true);
    } else {
      setShowPinWizard(true);
      setPin('');
      setConfirmPin('');
      setWizardError('');
    }
  };

  const handleSavePin = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    setWizardError('');

    if (pin.length < 4 || pin.length > 6) {
      setWizardError('PIN must be between 4 and 6 digits.');
      return;
    }

    if (pin !== confirmPin) {
      setWizardError('PINs do not match.');
      return;
    }

    try {
      await enablePersistence(pin);
      setShowPinWizard(false);
      setPin('');
      setConfirmPin('');
    } catch (err: unknown) {
      console.error(err);
      setWizardError('Failed to enable persistence.');
    }
  };

  const handleConfirmDisable = (): void => {
    disablePersistence();
    setShowConfirmDisable(false);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-ink bg-opacity-40 backdrop-blur-sm z-50 flex items-center justify-center p-4 transition-opacity"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-ledger border border-paper-line bg-paper-raised shadow-xl overflow-hidden flex flex-col text-left max-h-[85vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-paper-line px-5 py-4 bg-paper shrink-0">
          <div className="flex items-center gap-2 text-ink">
            <Settings className="h-5 w-5 text-taka" />
            <h2 className="font-display text-md font-semibold">Ledger & Engine Settings</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close settings"
            title="Close Settings (Esc)"
            className="flex items-center gap-1 rounded-ledger border border-paper-line bg-paper-raised px-2.5 py-1 text-xs font-semibold text-ink-soft hover:bg-paper-line hover:text-ink transition-colors focus:outline-none"
          >
            <X className="h-4 w-4" />
            <span>Close</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-5 flex flex-col gap-5 overflow-y-auto">
          {/* Section 1: Fee rates */}
          <div className="flex flex-col gap-3">
            <h3 className="text-xs font-bold uppercase tracking-stamp text-ink-faint">MFS Fee Rates</h3>
            
            <div className="grid grid-cols-3 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold text-ink-soft">bKash Rate (%)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="10"
                  value={((settings.feeRatesByProvider.bkash || 0) * 100).toFixed(2)}
                  onChange={(e) => setFeeRate('bkash', Math.max(0, parseFloat(e.target.value) || 0) / 100)}
                  className="rounded-ledger border border-paper-line bg-paper px-2 py-1.5 text-xs text-ink font-mono focus:border-taka focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold text-ink-soft">Nagad Rate (%)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="10"
                  value={((settings.feeRatesByProvider.nagad || 0) * 100).toFixed(2)}
                  onChange={(e) => setFeeRate('nagad', Math.max(0, parseFloat(e.target.value) || 0) / 100)}
                  className="rounded-ledger border border-paper-line bg-paper px-2 py-1.5 text-xs text-ink font-mono focus:border-taka focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold text-ink-soft">Rocket Rate (%)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="10"
                  value={((settings.feeRatesByProvider.rocket || 0) * 100).toFixed(2)}
                  onChange={(e) => setFeeRate('rocket', Math.max(0, parseFloat(e.target.value) || 0) / 100)}
                  className="rounded-ledger border border-paper-line bg-paper px-2 py-1.5 text-xs text-ink font-mono focus:border-taka focus:outline-none"
                />
              </div>
            </div>
          </div>

          <hr className="border-paper-line" />

          {/* Section 2: Engine thresholds */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-bold uppercase tracking-stamp text-ink-faint">
                Rounding Tolerance (Poisha)
              </label>
              <input
                type="number"
                min="0"
                max="1000"
                value={settings.amountTolerancePoisha}
                onChange={(e) => setAmountTolerancePoisha(Math.max(0, parseInt(e.target.value) || 0))}
                className="rounded-ledger border border-paper-line bg-paper px-2 py-1.5 text-xs text-ink font-mono focus:border-taka focus:outline-none"
              />
              <span className="text-[10px] text-ink-faint">Legitimate rounding cushion (100 poisha = ৳1.00)</span>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-bold uppercase tracking-stamp text-ink-faint">
                Stale Days Limit
              </label>
              <input
                type="number"
                min="1"
                max="30"
                value={settings.staleUnsettledDays}
                onChange={(e) => setStaleUnsettledDays(Math.max(1, parseInt(e.target.value) || 3))}
                className="rounded-ledger border border-paper-line bg-paper px-2 py-1.5 text-xs text-ink font-mono focus:border-taka focus:outline-none"
              />
              <span className="text-[10px] text-ink-faint">Days before unsettled order escalates to Stale</span>
            </div>
          </div>

          <hr className="border-paper-line" />

          {/* Section 3: Encrypted Session Storage */}
          <div className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-1">
                <h3 className="text-xs font-bold uppercase tracking-stamp text-ink-faint flex items-center gap-1.5">
                  <Shield className="h-3.5 w-3.5 text-taka" />
                  <span>Encrypted Session Persistence</span>
                </h3>
                <p className="text-[11px] text-ink-soft leading-normal pr-4">
                  Encrypt and persist your active statements client-side in LocalStorage. Lock session with a password PIN. Wiped on log out.
                </p>
              </div>

              <button
                type="button"
                onClick={handleTogglePersistence}
                className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  settings.encryptedPersistenceEnabled ? 'bg-taka' : 'bg-paper-line'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-paper shadow ring-0 transition duration-200 ease-in-out ${
                    settings.encryptedPersistenceEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Persistence Sub-panels (Wizards) */}
            {showPinWizard && (
              <form onSubmit={handleSavePin} className="rounded-ledger border border-paper-line bg-paper p-3 flex flex-col gap-3">
                <div className="text-xs font-bold text-ink">Set Ledger Security PIN</div>
                
                <div className="grid grid-cols-2 gap-2">
                  <div className="relative flex flex-col gap-0.5">
                    <input
                      type={showPin ? 'text' : 'password'}
                      pattern="[0-9]*"
                      inputMode="numeric"
                      maxLength={6}
                      value={pin}
                      onChange={(e) => setPin(e.target.value.replace(/[^0-9]/g, ''))}
                      placeholder="Enter 4-6 digit PIN"
                      className="rounded-ledger border border-paper-line bg-paper-raised px-2.5 py-1.5 text-xs text-ink font-mono tracking-widest focus:border-taka focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPin(!showPin)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-faint hover:text-ink"
                    >
                      {showPin ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>

                  <input
                    type={showPin ? 'text' : 'password'}
                    pattern="[0-9]*"
                    inputMode="numeric"
                    maxLength={6}
                    value={confirmPin}
                    onChange={(e) => setConfirmPin(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="Confirm PIN"
                    className="rounded-ledger border border-paper-line bg-paper-raised px-2.5 py-1.5 text-xs text-ink font-mono tracking-widest focus:border-taka focus:outline-none"
                  />
                </div>

                {wizardError && (
                  <div className="text-[10px] text-stamp-red font-semibold">{wizardError}</div>
                )}

                <div className="flex justify-end gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setShowPinWizard(false)}
                    className="px-2.5 py-1 text-ink-faint font-semibold hover:bg-paper-line rounded-ledger"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-taka text-paper px-3 py-1 font-semibold rounded-ledger hover:bg-taka-dark"
                  >
                    Enable
                  </button>
                </div>
              </form>
            )}

            {showConfirmDisable && (
              <div className="rounded-ledger border border-stamp-red bg-stamp-red-light p-3 flex flex-col gap-3 text-xs">
                <div className="flex items-start gap-1.5 text-stamp-red">
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold block">Disable Encrypted Cache?</span>
                    This will delete the local encrypted backup. Closing this tab will result in session loss.
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowConfirmDisable(false)}
                    className="px-2.5 py-1 text-ink-soft font-semibold hover:underline"
                  >
                    Keep Enabled
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDisable}
                    className="bg-stamp-red text-paper px-3 py-1 font-semibold rounded-ledger hover:bg-opacity-90"
                  >
                    Yes, Disable
                  </button>
                </div>
              </div>
            )}

            {settings.encryptedPersistenceEnabled && !showPinWizard && !showConfirmDisable && (
              <div className="flex items-center gap-1.5 text-[11px] text-taka bg-taka-light p-2 rounded-ledger">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Session is securely persisted and locked to your device.</span>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-paper-line px-5 py-3.5 bg-paper flex items-center justify-between shrink-0">
          <span className="text-[11px] text-ink-faint hidden sm:inline">Press Esc or click outside to close</span>
          <button
            onClick={onClose}
            className="w-full sm:w-auto rounded-ledger bg-taka text-paper px-5 py-1.5 text-xs font-semibold hover:bg-taka-dark transition-colors focus:outline-none shadow-sm"
          >
            Close Settings
          </button>
        </div>
      </div>
    </div>
  );
}
