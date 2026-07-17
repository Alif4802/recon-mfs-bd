import { ShieldCheck } from 'lucide-react';

/**
 * AppShell
 * -------------------------------------------------------------------------
 * Header chrome + the privacy notice. The "your data never leaves this tab"
 * line is stated plainly here rather than buried in a settings page — for
 * this product, the zero-backend architecture IS the pitch, not a footnote.
 */
export default function AppShell({ children }) {
  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-paper-line bg-paper-raised">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-lg font-semibold text-ink sm:text-xl">
              Reconciliation Ledger
            </h1>
            <p className="text-xs text-ink-soft">bKash, Nagad & Rocket payout reconciliation, on your device only</p>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-taka-dark">
            <ShieldCheck className="h-4 w-4" />
            <span>No files leave this browser tab</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
