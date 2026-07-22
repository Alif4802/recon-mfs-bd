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
      className="fixed inset-0 bg-ink/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 transition-opacity"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-ledger border border-paper-line bg-paper-raised shadow-2xl overflow-hidden flex flex-col text-left max-h-[85vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-paper-line px-5 py-3.5 bg-paper shrink-0">
          <div className="flex items-center gap-2 text-ink">
            <Settings className="h-4 w-4 text-taka" />
            <h2 className="font-display text-sm font-bold uppercase tracking-stamp">
              Ledger & Engine Ledger Parameters
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close settings"
            title="Close Settings (Esc)"
            className="flex items-center gap-1 rounded border border-paper-line bg-paper-raised px-2.5 py-1 text-xs font-semibold text-ink-soft hover:bg-paper hover:text-ink transition-colors focus:outline-none"
          >
            <X className="h-3.5 w-3.5" />
            <span>Close</span>
          </button>
        </div>

        {/* Content Body: Dual-Column Key-Value Ledger Layout */}
        <div className="p-5 flex flex-col gap-4 overflow-y-auto font-body">
          {/* Section 1: Provider Fee Parameters */}
          <div className="flex flex-col gap-2">
            <h3 className="text-[11px] font-bold uppercase tracking-stamp text-ink-faint border-b border-paper-line pb-1">
              1. Provider Cash-Out Fee Rates
            </h3>

            <div className="divide-y divide-paper-line rounded border border-paper-line bg-paper">
              {/* bKash */}
              <div className="flex items-center justify-between px-3 py-2 text-xs">
                <span className="font-semibold text-ink">bKash Cash-out Rate</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="10"
                    value={((settings.feeRatesByProvider.bkash || 0) * 100).toFixed(2)}
                    onChange={(e) => setFeeRate('bkash', Math.max(0, parseFloat(e.target.value) || 0) / 100)}
                    className="w-20 rounded border border-paper-line bg-paper-raised px-2 py-1 text-right font-mono text-xs font-semibold text-ink focus:border-taka focus:outline-none"
                  />
                  <span className="font-mono text-ink-faint">%</span>
                </div>
              </div>

              {/* Nagad */}
              <div className="flex items-center justify-between px-3 py-2 text-xs">
                <span className="font-semibold text-ink">Nagad Cash-out Rate</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="10"
                    value={((settings.feeRatesByProvider.nagad || 0) * 100).toFixed(2)}
                    onChange={(e) => setFeeRate('nagad', Math.max(0, parseFloat(e.target.value) || 0) / 100)}
                    className="w-20 rounded border border-paper-line bg-paper-raised px-2 py-1 text-right font-mono text-xs font-semibold text-ink focus:border-taka focus:outline-none"
                  />
                  <span className="font-mono text-ink-faint">%</span>
                </div>
              </div>

              {/* Rocket */}
              <div className="flex items-center justify-between px-3 py-2 text-xs">
                <span className="font-semibold text-ink">Rocket Cash-out Rate</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="10"
                    value={((settings.feeRatesByProvider.rocket || 0) * 100).toFixed(2)}
                    onChange={(e) => setFeeRate('rocket', Math.max(0, parseFloat(e.target.value) || 0) / 100)}
                    className="w-20 rounded border border-paper-line bg-paper-raised px-2 py-1 text-right font-mono text-xs font-semibold text-ink focus:border-taka focus:outline-none"
                  />
                  <span className="font-mono text-ink-faint">%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Engine Tolerances */}
          <div className="flex flex-col gap-2">
            <h3 className="text-[11px] font-bold uppercase tracking-stamp text-ink-faint border-b border-paper-line pb-1">
              2. Matching Engine Tolerances
            </h3>

            <div className="divide-y divide-paper-line rounded border border-paper-line bg-paper">
              {/* Rounding Tolerance */}
              <div className="flex items-center justify-between px-3 py-2 text-xs">
                <div>
                  <span className="font-semibold text-ink block">Rounding Cushion</span>
                  <span className="text-[10px] text-ink-faint">100 poisha = ৳1.00 BDT</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min="0"
                    max="1000"
                    value={settings.amountTolerancePoisha}
                    onChange={(e) => setAmountTolerancePoisha(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-20 rounded border border-paper-line bg-paper-raised px-2 py-1 text-right font-mono text-xs font-semibold text-ink focus:border-taka focus:outline-none"
                  />
                  <span className="font-mono text-ink-faint">poisha</span>
                </div>
              </div>

              {/* Stale Unsettled Limit */}
              <div className="flex items-center justify-between px-3 py-2 text-xs">
                <div>
                  <span className="font-semibold text-ink block">Stale Order Limit</span>
                  <span className="text-[10px] text-ink-faint">Escalate unsettled orders</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min="1"
                    max="30"
                    value={settings.staleUnsettledDays}
                    onChange={(e) => setStaleUnsettledDays(Math.max(1, parseInt(e.target.value) || 3))}
                    className="w-20 rounded border border-paper-line bg-paper-raised px-2 py-1 text-right font-mono text-xs font-semibold text-ink focus:border-taka focus:outline-none"
                  />
                  <span className="font-mono text-ink-faint">days</span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: PWA Encrypted Session Storage */}
          <div className="flex flex-col gap-2">
            <h3 className="text-[11px] font-bold uppercase tracking-stamp text-ink-faint border-b border-paper-line pb-1">
              3. Client-Side Encryption & Storage
            </h3>

            <div className="rounded border border-paper-line bg-paper p-3 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-semibold text-ink flex items-center gap-1">
                    <Shield className="h-3.5 w-3.5 text-taka" />
                    <span>Local AES Encrypted Storage</span>
                  </span>
                  <p className="text-[11px] text-ink-soft leading-normal">
                    Persists active statements locally in LocalStorage encrypted with a PIN.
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

              {/* Wizards */}
              {showPinWizard && (
                <form onSubmit={handleSavePin} className="rounded border border-paper-line bg-paper-raised p-3 flex flex-col gap-2.5">
                  <span className="text-xs font-bold text-ink">Set Ledger Security PIN</span>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <div className="relative">
                      <input
                        type={showPin ? 'text' : 'password'}
                        pattern="[0-9]*"
                        inputMode="numeric"
                        maxLength={6}
                        value={pin}
                        onChange={(e) => setPin(e.target.value.replace(/[^0-9]/g, ''))}
                        placeholder="PIN (4-6 digits)"
                        className="w-full rounded border border-paper-line bg-paper px-2 py-1 text-xs text-ink font-mono tracking-widest focus:border-taka focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPin(!showPin)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-faint hover:text-ink"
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
                      className="w-full rounded border border-paper-line bg-paper px-2 py-1 text-xs text-ink font-mono tracking-widest focus:border-taka focus:outline-none"
                    />
                  </div>

                  {wizardError && (
                    <div className="text-[10px] text-stamp-red font-semibold">{wizardError}</div>
                  )}

                  <div className="flex justify-end gap-2 text-xs pt-1">
                    <button
                      type="button"
                      onClick={() => setShowPinWizard(false)}
                      className="px-2 py-1 text-ink-faint font-semibold hover:bg-paper rounded"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="bg-taka text-paper px-3 py-1 font-semibold rounded hover:bg-taka-dark"
                    >
                      Enable
                    </button>
                  </div>
                </form>
              )}

              {showConfirmDisable && (
                <div className="rounded border border-stamp-red/40 bg-stamp-redLight/40 p-3 flex flex-col gap-2.5 text-xs">
                  <div className="flex items-start gap-1.5 text-stamp-red">
                    <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                    <div>
                      <strong className="font-semibold block">Disable Encrypted Cache?</strong>
                      This will wipe local encrypted backups upon tab close.
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowConfirmDisable(false)}
                      className="px-2.5 py-1 text-ink-soft font-semibold hover:underline"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmDisable}
                      className="bg-stamp-red text-paper px-3 py-1 font-semibold rounded hover:bg-opacity-90"
                    >
                      Disable
                    </button>
                  </div>
                </div>
              )}

              {settings.encryptedPersistenceEnabled && !showPinWizard && !showConfirmDisable && (
                <div className="flex items-center gap-1.5 text-[11px] text-taka bg-taka-light/50 p-2 rounded border border-taka/20">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span>Session persistence active & locked to device.</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-paper-line px-5 py-3 bg-paper flex items-center justify-between shrink-0">
          <span className="text-[11px] font-mono text-ink-faint hidden sm:inline">Esc or click outside to close</span>
          <button
            onClick={onClose}
            className="w-full sm:w-auto rounded bg-taka text-paper px-4 py-1.5 text-xs font-semibold hover:bg-taka-dark transition-colors focus:outline-none shadow-sm"
          >
            Save & Close Settings
          </button>
        </div>
      </div>
    </div>
  );
}
