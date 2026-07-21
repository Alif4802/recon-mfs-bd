import { useState } from 'react';
import { ShieldCheck, Settings, Lock, Info } from 'lucide-react';
import { useAppStore } from '../../stores';
import SettingsPanel from '../common/SettingsPanel';

/**
 * Header
 * -------------------------------------------------------------------------
 * Header navigation bar with security badge, session lock, settings modal trigger,
 * and an Info / How It Works button to toggle the Hero Banner.
 */
export default function Header() {
  const { encryptedPersistenceEnabled } = useAppStore((s) => s.settings);
  const { lockSession } = useAppStore((s) => s.persistenceActions);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const handleToggleInfo = () => {
    window.dispatchEvent(new CustomEvent('toggle-hero-banner', { detail: { open: true } }));
  };

  return (
    <header className="border-b border-paper-line bg-paper-raised">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-lg font-semibold text-ink sm:text-xl">
            Reconciliation Ledger
          </h1>
          <p className="text-xs text-ink-soft">
            bKash, Nagad & Rocket payout reconciliation, on your device only
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 mt-2 sm:mt-0">
          <div className="hidden sm:flex items-center gap-1.5 text-xs text-taka-dark mr-1">
            <ShieldCheck className="h-4 w-4" />
            <span>No files leave this browser tab</span>
          </div>

          {/* Info / How It Works button to expand Hero Banner at any time */}
          <button
            onClick={handleToggleInfo}
            title="Show info and how it works"
            className="flex items-center gap-1 rounded-ledger border border-paper-line bg-paper px-2.5 py-1.5 text-xs font-semibold text-ink hover:bg-paper-line transition-colors focus:outline-none"
          >
            <Info className="h-3.5 w-3.5 text-taka" />
            <span>Info / How It Works</span>
          </button>

          {encryptedPersistenceEnabled && (
            <button
              onClick={lockSession}
              title="Lock ledger session"
              className="flex items-center gap-1 rounded-ledger border border-paper-line bg-paper px-2.5 py-1.5 text-xs text-ink-soft hover:bg-paper-line transition-colors focus:outline-none"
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

      <SettingsPanel isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
    </header>
  );
}
