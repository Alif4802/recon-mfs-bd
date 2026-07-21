import React, { useState, useEffect, useRef } from 'react';
import { KeyRound, Eye, EyeOff, AlertCircle, X } from 'lucide-react';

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
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setPassword('');
      setShowPassword(false);
      // Auto-focus on open
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    }
  }, [isOpen]);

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
      className="fixed inset-0 bg-ink bg-opacity-40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-ledger border border-paper-line bg-paper-raised p-6 shadow-xl text-left relative"
      >
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel"
          className="absolute right-4 top-4 p-1 text-ink-faint hover:text-ink rounded-ledger hover:bg-paper-line transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3 mb-4 pr-6">
          <div className="rounded-full bg-stamp-amber-light p-2.5 text-stamp-amber shrink-0">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-md font-semibold text-ink">Password Required</h3>
            <p className="text-xs text-ink-faint truncate max-w-[220px]" title={fileName}>
              File: {fileName}
            </p>
          </div>
        </div>

        <div className="mb-4 text-xs text-ink-soft leading-normal">
          <p className="mb-2">
            This PDF statement is password-protected.
          </p>
          <div className="rounded-ledger bg-paper p-2.5 border border-paper-line text-[11px] text-ink-soft">
            <span className="font-bold block mb-1">Common MFS PDF Password Formats:</span>
            <ul className="list-disc pl-4 space-y-0.5">
              <li><strong>bKash Merchant:</strong> NID number or counter phone number.</li>
              <li><strong>Personal Statements:</strong> Account holder NID or mobile number.</li>
              <li><strong>Nagad Merchant:</strong> Phone number or account pin code.</li>
            </ul>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-bold uppercase tracking-stamp text-ink-faint">
              Enter Document Password
            </label>
            <div className="relative">
              <input
                ref={inputRef}
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded-ledger border border-paper-line bg-paper px-3 py-2 text-sm text-ink focus:border-taka focus:outline-none placeholder:text-ink-faint"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-faint hover:text-ink"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {isInvalidPassword && (
            <div className="flex items-center gap-1.5 text-xs text-stamp-red bg-stamp-red-light p-2 rounded-ledger">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>Incorrect password. Please try again.</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 mt-2">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-ledger border border-paper-line px-3 py-1.5 text-xs font-semibold text-ink-soft hover:bg-paper-raised"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!password}
              className="rounded-ledger bg-taka px-4 py-1.5 text-xs font-semibold text-paper hover:bg-taka-dark disabled:bg-paper-line disabled:text-ink-faint disabled:cursor-not-allowed"
            >
              Unlock PDF
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
