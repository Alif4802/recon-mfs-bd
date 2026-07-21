import React, { useState, useEffect } from 'react';
import { AlertCircle, ArrowRight, X } from 'lucide-react';

interface ColumnMapperProps {
  headers: string[];
  provider: 'bkash' | 'nagad' | 'rocket' | 'internal';
  fileName: string;
  onConfirm: (mapping: {
    trxId: string;
    amount: string;
    timestamp: string;
    senderMobile?: string;
  }) => void;
  onCancel: () => void;
}

const PROVIDER_LABELS: Record<string, string> = {
  bkash: 'bKash Statement',
  nagad: 'Nagad Statement',
  rocket: 'Rocket Statement',
  internal: 'Internal Order Log',
};

const FUZZY_MAPS: Record<string, string[]> = {
  trxId: ['transaction id', 'trxid', 'trx id', 'transaction reference', 'reference no', 'reference', 'buyer txnid', 'order id'],
  amount: ['amount', 'credit', 'expected amount', 'paid amount'],
  timestamp: ['date', 'date/time', 'transaction date', 'order date', 'timestamp', 'time'],
  senderMobile: ['customer phone', 'customer mobile', 'sender mobile', 'phone', 'mobile', 'phone number', 'buyer phone'],
};

function getFuzzyMatch(headers: string[], field: string): string {
  const targets = FUZZY_MAPS[field] || [];
  const normalizedHeaders = headers.map((h) => h.trim().toLowerCase());

  // Try exact matches first
  for (const target of targets) {
    const idx = normalizedHeaders.indexOf(target);
    if (idx !== -1) return headers[idx];
  }

  // Try partial matches
  for (const target of targets) {
    const idx = normalizedHeaders.findIndex((h) => h.includes(target));
    if (idx !== -1) return headers[idx];
  }

  return '';
}

export default function ColumnMapper({
  headers,
  provider,
  fileName,
  onConfirm,
  onCancel,
}: ColumnMapperProps): React.JSX.Element {
  const [trxId, setTrxId] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [timestamp, setTimestamp] = useState<string>('');
  const [senderMobile, setSenderMobile] = useState<string>('');

  const uniqueHeaders = Array.from(new Set(headers.map((h) => h.trim()).filter(Boolean)));

  // Auto-fill fuzzy matches on mount/headers change
  useEffect(() => {
    setTrxId(getFuzzyMatch(uniqueHeaders, 'trxId'));
    setAmount(getFuzzyMatch(uniqueHeaders, 'amount'));
    setTimestamp(getFuzzyMatch(uniqueHeaders, 'timestamp'));
    setSenderMobile(getFuzzyMatch(uniqueHeaders, 'senderMobile'));
  }, [headers]);

  // Cancel on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onCancel]);

  // Validation
  const hasDuplicates = (() => {
    const selections = [trxId, amount, timestamp].filter(Boolean);
    if (senderMobile) selections.push(senderMobile);
    return new Set(selections).size !== selections.length;
  })();

  const isValid = trxId !== '' && amount !== '' && timestamp !== '' && !hasDuplicates;

  const handleSubmit = (e: React.FormEvent): void => {
    e.preventDefault();
    if (!isValid) return;
    onConfirm({
      trxId,
      amount,
      timestamp,
      senderMobile: senderMobile || undefined,
    });
  };

  return (
    <div className="relative rounded-ledger border-2 border-paper-line bg-paper p-5 shadow-sm text-left">
      <button
        type="button"
        onClick={onCancel}
        aria-label="Cancel mapping"
        title="Cancel Mapping (Esc)"
        className="absolute right-4 top-4 p-1 text-ink-faint hover:text-ink rounded-ledger hover:bg-paper-line transition-colors"
      >
        <X className="h-4 w-4" />
      </button>

      <div className="mb-4 pr-6">
        <h3 className="text-md font-semibold text-ink">
          Map Columns for {PROVIDER_LABELS[provider] || provider}
        </h3>
        <p className="text-xs text-ink-faint truncate" title={fileName}>
          File: {fileName}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        {/* Transaction ID */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-ink flex items-center justify-between">
            <span>Transaction ID / Ref Column</span>
            <span className="text-[10px] text-stamp-red font-normal">* Required</span>
          </label>
          <select
            value={trxId}
            onChange={(e) => setTrxId(e.target.value)}
            className="w-full rounded-ledger border border-paper-line bg-paper-raised px-2.5 py-1.5 text-xs text-ink font-medium focus:border-taka focus:outline-none"
          >
            <option value="">-- Select Column --</option>
            {uniqueHeaders.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
        </div>

        {/* Amount */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-ink flex items-center justify-between">
            <span>Transaction Amount Column</span>
            <span className="text-[10px] text-stamp-red font-normal">* Required</span>
          </label>
          <select
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full rounded-ledger border border-paper-line bg-paper-raised px-2.5 py-1.5 text-xs text-ink font-medium focus:border-taka focus:outline-none"
          >
            <option value="">-- Select Column --</option>
            {uniqueHeaders.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
        </div>

        {/* Date/Time */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-ink flex items-center justify-between">
            <span>Transaction Date Column</span>
            <span className="text-[10px] text-stamp-red font-normal">* Required</span>
          </label>
          <select
            value={timestamp}
            onChange={(e) => setTimestamp(e.target.value)}
            className="w-full rounded-ledger border border-paper-line bg-paper-raised px-2.5 py-1.5 text-xs text-ink font-medium focus:border-taka focus:outline-none"
          >
            <option value="">-- Select Column --</option>
            {uniqueHeaders.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
        </div>

        {/* Sender Mobile / Customer Phone */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-ink flex items-center justify-between">
            <span>Customer Phone / Mobile Column</span>
            <span className="text-[10px] text-ink-faint font-normal">Optional</span>
          </label>
          <select
            value={senderMobile}
            onChange={(e) => setSenderMobile(e.target.value)}
            className="w-full rounded-ledger border border-paper-line bg-paper-raised px-2.5 py-1.5 text-xs text-ink font-medium focus:border-taka focus:outline-none"
          >
            <option value="">-- None (Skip) --</option>
            {uniqueHeaders.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
        </div>

        {/* Warnings */}
        {hasDuplicates && (
          <div className="flex items-start gap-1.5 rounded-ledger bg-stamp-red-light p-2 text-[11px] text-stamp-red">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>Warning: Multiple mappings are using the same column name. Each mapping must be unique.</span>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 mt-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-ledger border border-paper-line px-3 py-1.5 text-xs font-medium text-ink-faint transition-colors hover:bg-paper-raised"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!isValid}
            className="flex items-center gap-1 rounded-ledger bg-taka px-3.5 py-1.5 text-xs font-semibold text-paper transition-colors hover:bg-opacity-95 disabled:bg-paper-line disabled:text-ink-faint disabled:cursor-not-allowed"
          >
            <span>Process File</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </form>
    </div>
  );
}
