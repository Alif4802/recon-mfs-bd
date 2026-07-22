import React, { useState, useEffect, useRef } from 'react';
import { Shield, KeyRound, Eye, EyeOff, AlertCircle, X } from 'lucide-react';

interface PdfPasswordModalProps {
  isOpen: boolean;
  isInvalidPassword: boolean;
  fileName: string;
  onSubmit: (password: string) => void;
  onCancel: () => void;
}

export default function PdfPasswordModal({
  isOpen,
  isInvalidPassword,
  fileName,
  onSubmit,
  onCancel,
}: PdfPasswordModalProps): React.JSX.Element | null {
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [shake, setShake] = useState<boolean>(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setPassword('');
      setShowPassword(false);
      // Auto-focus on open (Focus Trap)
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    }
  }, [isOpen]);

  // Trigger error shake effect when password is invalid
  useEffect(() => {
    if (isInvalidPassword) {
      setShake(true);
      const timer = setTimeout(() => setShake(false), 500);
      return () => clearTimeout(timer);
    }
  }, [isInvalidPassword]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent): void => {
    e.preventDefault();
    if (!password) return;
    onSubmit(password);
  };

  return (
    <div
      onClick={onCancel}
      className="fixed inset-0 bg-ink/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 transition-opacity"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-sm rounded-ledger border border-paper-line bg-paper-raised p-5 shadow-xl text-left relative transition-transform ${
          shake ? 'animate-bounce' : ''
        }`}
      >
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel"
          className="absolute right-3.5 top-3.5 p-1 text-ink-faint hover:text-ink rounded hover:bg-paper-line transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2.5 mb-3 border-b border-paper-line pb-2.5 pr-6">
          <div className="rounded bg-paper border border-paper-line p-1.5 text-taka shrink-0">
            <Shield className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs font-bold uppercase tracking-stamp text-ink">Encrypted Document Challenge</h3>
            <p className="text-[11px] font-mono text-ink-faint truncate" title={fileName}>
              {fileName}
            </p>
          </div>
        </div>

        <div className="mb-3.5 text-xs text-ink-soft leading-normal">
          <div className="rounded bg-paper p-2.5 border border-paper-line text-[11px] text-ink-soft">
            <span className="font-bold text-ink block mb-0.5">Common PDF Password Formats:</span>
            <ul className="list-disc pl-3.5 space-y-0.5 text-ink-soft">
              <li>bKash Merchant: Counter phone or NID number.</li>
              <li>Nagad Merchant: Account PIN or phone number.</li>
              <li>Personal Statements: NID or mobile number.</li>
            </ul>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-bold uppercase tracking-stamp text-ink-faint">
              Document Password
            </label>
            <div className="relative">
              <input
                ref={inputRef}
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded border border-paper-line bg-paper px-2.5 py-1.5 font-mono text-xs text-ink focus:border-taka focus:outline-none placeholder:font-sans placeholder:text-ink-faint"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-faint hover:text-ink"
              >
                {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          {isInvalidPassword && (
            <div className="flex items-center gap-1.5 text-[11px] text-stamp-red border border-stamp-red/30 bg-stamp-redLight/40 p-2 rounded">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>Incorrect password. Please try again.</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 mt-1 pt-2 border-t border-paper-line">
            <button
              type="button"
              onClick={onCancel}
              className="rounded border border-paper-line px-3 py-1.5 text-xs font-semibold text-ink-soft hover:bg-paper transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!password}
              className="rounded bg-taka px-4 py-1.5 text-xs font-semibold text-paper hover:bg-taka-dark transition-colors disabled:bg-paper-line disabled:text-ink-faint disabled:cursor-not-allowed shadow-sm"
            >
              Unlock Statement
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
