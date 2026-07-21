import { useState } from 'react';
import { ShieldCheck, Settings, Lock } from 'lucide-react';
import { useAppStore } from '../stores';
import SettingsPanel from '../components/common/SettingsPanel';

/**
 * AppShell
 * -------------------------------------------------------------------------
 * Header chrome + the privacy notice.
 */
export default function AppShell({ children }) {
  const { encryptedPersistenceEnabled } = useAppStore((s) => s.settings);
  const { lockSession } = useAppStore((s) => s.persistenceActions);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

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

          <div className="flex items-center gap-3 mt-2 sm:mt-0">
            <div className="flex items-center gap-1.5 text-xs text-taka-dark mr-1">
              <ShieldCheck className="h-4 w-4" />
              <span>No files leave this browser tab</span>
            </div>

            {encryptedPersistenceEnabled && (
              <button
                onClick={lockSession}
                title="Lock ledger session"
                className="flex items-center gap-1 rounded-ledger border border-paper-line bg-paper px-2 py-1 text-xs text-ink-soft hover:bg-paper-line transition-colors focus:outline-none"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Lock</span>
              </button>
            )}

            <button
              onClick={() => setIsSettingsOpen(true)}
              className="flex items-center gap-1 rounded-ledger border border-ink px-2.5 py-1.5 text-xs font-semibold text-ink hover:bg-ink hover:text-paper transition-colors focus:outline-none"
            >
              <Settings className="h-3.5 w-3.5" />
              <span>Settings</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>

      <SettingsPanel isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
    </div>
  );
}
