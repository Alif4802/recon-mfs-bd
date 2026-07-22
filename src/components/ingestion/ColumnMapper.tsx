import React, { useState, useEffect } from 'react';
import { AlertTriangle, ArrowRight, X, Sparkles, Check } from 'lucide-react';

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

  const [autoMatched, setAutoMatched] = useState<{
    trxId?: boolean;
    amount?: boolean;
    timestamp?: boolean;
    senderMobile?: boolean;
  }>({});

  const uniqueHeaders = Array.from(new Set(headers.map((h) => h.trim()).filter(Boolean)));

  // Auto-fill fuzzy matches on mount/headers change
  useEffect(() => {
    const matchTrx = getFuzzyMatch(uniqueHeaders, 'trxId');
    const matchAmt = getFuzzyMatch(uniqueHeaders, 'amount');
    const matchTime = getFuzzyMatch(uniqueHeaders, 'timestamp');
    const matchMob = getFuzzyMatch(uniqueHeaders, 'senderMobile');

    setTrxId(matchTrx);
    setAmount(matchAmt);
    setTimestamp(matchTime);
    setSenderMobile(matchMob);

    setAutoMatched({
      trxId: !!matchTrx,
      amount: !!matchAmt,
      timestamp: !!matchTime,
      senderMobile: !!matchMob,
    });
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
  const selections = [trxId, amount, timestamp, senderMobile].filter(Boolean);
  const hasDuplicates = new Set(selections).size !== selections.length;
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
    <div className="relative rounded-ledger border border-taka/30 bg-paper-raised p-4 shadow-md text-left transition-all">
      <button
        type="button"
        onClick={onCancel}
        aria-label="Cancel mapping"
        title="Cancel Mapping (Esc)"
        className="absolute right-3.5 top-3.5 p-1 text-ink-faint hover:text-ink rounded hover:bg-paper-line transition-colors"
      >
        <X className="h-4 w-4" />
      </button>

      <div className="mb-3.5 pr-8 border-b border-paper-line pb-2.5">
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-taka inline-block" />
          <h3 className="text-xs font-bold uppercase tracking-stamp text-ink">
            Column Mapping required — {PROVIDER_LABELS[provider] || provider}
          </h3>
        </div>
        <p className="text-[11px] font-mono text-ink-faint truncate mt-0.5" title={fileName}>
          File: {fileName}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        {/* Transaction ID */}
        <div className="flex flex-col gap-1">
          <label className="text-[11px] font-semibold text-ink flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <span>TrxID / Reference</span>
              {autoMatched.trxId && (
                <span className="inline-flex items-center gap-0.5 rounded bg-taka-light/60 px-1 py-0.2 text-[9px] font-bold text-taka-dark border border-taka/20">
                  <Sparkles className="h-2.5 w-2.5" /> Auto-detected
                </span>
              )}
            </span>
            <span className="text-[10px] text-stamp-red font-semibold">* Required</span>
          </label>
          <select
            value={trxId}
            onChange={(e) => {
              setTrxId(e.target.value);
              setAutoMatched((prev) => ({ ...prev, trxId: false }));
            }}
            className="w-full rounded border border-paper-line bg-paper px-2.5 py-1.5 text-xs text-ink font-mono focus:border-taka focus:outline-none"
          >
            <option value="">-- Select TrxID Column --</option>
            {uniqueHeaders.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
        </div>

        {/* Amount */}
        <div className="flex flex-col gap-1">
          <label className="text-[11px] font-semibold text-ink flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <span>Amount (BDT / Poisha)</span>
              {autoMatched.amount && (
                <span className="inline-flex items-center gap-0.5 rounded bg-taka-light/60 px-1 py-0.2 text-[9px] font-bold text-taka-dark border border-taka/20">
                  <Sparkles className="h-2.5 w-2.5" /> Auto-detected
                </span>
              )}
            </span>
            <span className="text-[10px] text-stamp-red font-semibold">* Required</span>
          </label>
          <select
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              setAutoMatched((prev) => ({ ...prev, amount: false }));
            }}
            className="w-full rounded border border-paper-line bg-paper px-2.5 py-1.5 text-xs text-ink font-mono focus:border-taka focus:outline-none"
          >
            <option value="">-- Select Amount Column --</option>
            {uniqueHeaders.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
        </div>

        {/* Date/Time */}
        <div className="flex flex-col gap-1">
          <label className="text-[11px] font-semibold text-ink flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <span>Transaction Date</span>
              {autoMatched.timestamp && (
                <span className="inline-flex items-center gap-0.5 rounded bg-taka-light/60 px-1 py-0.2 text-[9px] font-bold text-taka-dark border border-taka/20">
                  <Sparkles className="h-2.5 w-2.5" /> Auto-detected
                </span>
              )}
            </span>
            <span className="text-[10px] text-stamp-red font-semibold">* Required</span>
          </label>
          <select
            value={timestamp}
            onChange={(e) => {
              setTimestamp(e.target.value);
              setAutoMatched((prev) => ({ ...prev, timestamp: false }));
            }}
            className="w-full rounded border border-paper-line bg-paper px-2.5 py-1.5 text-xs text-ink font-mono focus:border-taka focus:outline-none"
          >
            <option value="">-- Select Date Column --</option>
            {uniqueHeaders.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
        </div>

        {/* Customer Phone / Sender Mobile */}
        <div className="flex flex-col gap-1">
          <label className="text-[11px] font-semibold text-ink flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <span>Customer Mobile</span>
              {autoMatched.senderMobile && (
                <span className="inline-flex items-center gap-0.5 rounded bg-taka-light/60 px-1 py-0.2 text-[9px] font-bold text-taka-dark border border-taka/20">
                  <Sparkles className="h-2.5 w-2.5" /> Auto-detected
                </span>
              )}
            </span>
            <span className="text-[10px] text-ink-faint font-normal">Optional</span>
          </label>
          <select
            value={senderMobile}
            onChange={(e) => {
              setSenderMobile(e.target.value);
              setAutoMatched((prev) => ({ ...prev, senderMobile: false }));
            }}
            className="w-full rounded border border-paper-line bg-paper px-2.5 py-1.5 text-xs text-ink font-mono focus:border-taka focus:outline-none"
          >
            <option value="">-- None (Skip) --</option>
            {uniqueHeaders.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
        </div>

        {/* Duplicate Selection Warning */}
        {hasDuplicates && (
          <div className="flex items-center gap-1.5 rounded border border-stamp-red/30 bg-stamp-redLight/40 p-2 text-[11px] text-stamp-red font-medium">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Duplicate column assignment detected. Each field must use a unique column.</span>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 mt-1.5 pt-2 border-t border-paper-line">
          <button
            type="button"
            onClick={onCancel}
            className="rounded border border-paper-line px-3 py-1.5 text-xs font-semibold text-ink-soft hover:bg-paper transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!isValid}
            className="flex items-center gap-1.5 rounded bg-taka px-4 py-1.5 text-xs font-semibold text-paper hover:bg-taka-dark transition-colors disabled:bg-paper-line disabled:text-ink-faint disabled:cursor-not-allowed shadow-sm"
          >
            <Check className="h-3.5 w-3.5" />
            <span>Confirm & Process</span>
          </button>
        </div>
      </form>
    </div>
  );
}
