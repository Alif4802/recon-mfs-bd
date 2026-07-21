import { useState, useEffect } from 'react';
import { ShieldCheck, Zap, FileText, Lock, ChevronDown, ChevronUp, Info, Check } from 'lucide-react';

const STORAGE_KEY = 'recon_hero_collapsed';

/**
 * HeroBanner
 * -------------------------------------------------------------------------
 * Integrated Collapsible Hero Banner emphasizing privacy, instant client-side
 * speed, and multi-format bKash/Nagad PDF & CSV parsing.
 *
 * Persists collapsed/expanded state in localStorage ('recon_hero_collapsed').
 */
export default function HeroBanner({ onToggle }) {
  const [isCollapsed, setIsCollapsed] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  // Sync state with localStorage & handle external toggle events (e.g. from Header)
  useEffect(() => {
    const handleToggleEvent = (e) => {
      const targetState = e.detail?.open !== undefined ? !e.detail.open : null;
      setIsCollapsed((prev) => {
        const next = targetState !== null ? targetState : !prev;
        try {
          localStorage.setItem(STORAGE_KEY, String(next));
        } catch {
          // Ignore localStorage errors
        }
        return next;
      });
    };

    window.addEventListener('toggle-hero-banner', handleToggleEvent);
    return () => {
      window.removeEventListener('toggle-hero-banner', handleToggleEvent);
    };
  }, []);

  const handleDismiss = () => {
    setIsCollapsed(true);
    try {
      localStorage.setItem(STORAGE_KEY, 'true');
    } catch {
      // Ignore localStorage errors
    }
    if (onToggle) onToggle(true);
  };

  const handleExpand = () => {
    setIsCollapsed(false);
    try {
      localStorage.setItem(STORAGE_KEY, 'false');
    } catch {
      // Ignore localStorage errors
    }
    if (onToggle) onToggle(false);
  };

  if (isCollapsed) {
    return (
      <div className="rounded-ledger border border-paper-line bg-paper-raised px-4 py-2.5 shadow-sm transition-all duration-200">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-ink-soft">
          <div className="flex items-center gap-2">
            <Lock className="h-3.5 w-3.5 text-taka flex-shrink-0" />
            <span>
              <strong className="font-semibold text-ink">100% Client-Side MFS Reconciliation Tool.</strong> Files are parsed locally in your browser engine.
            </span>
          </div>
          <button
            onClick={handleExpand}
            className="inline-flex items-center gap-1 font-medium text-taka hover:text-taka-dark focus:outline-none transition-colors self-start sm:self-auto text-xs"
          >
            <Info className="h-3.5 w-3.5" />
            <span>Show Info</span>
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative rounded-ledger border border-paper-line bg-paper-raised p-5 shadow-sm transition-all duration-200">
      {/* Upper header section with Title & Dismiss Action */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-ledger bg-taka-light px-2 py-0.5 text-[11px] font-semibold text-taka-dark border border-taka/20">
              <ShieldCheck className="h-3 w-3" /> Zero-Backend Privacy
            </span>
          </div>
          <h2 className="font-display text-xl font-bold tracking-tight text-ink sm:text-2xl">
            Automated bKash & Nagad Statement Reconciliation
          </h2>
          <p className="text-xs sm:text-sm text-ink-soft leading-relaxed">
            Reconcile customer payment logs against official MFS merchant statements without manual auditing. Verify TrxIDs, spot unpaid orders, and detect fee mismatches instantly.
          </p>
        </div>

        <button
          onClick={handleDismiss}
          className="inline-flex items-center justify-center gap-1.5 rounded-ledger border border-paper-line bg-paper px-3 py-1.5 text-xs font-semibold text-ink-soft hover:bg-paper-line hover:text-ink transition-colors focus:outline-none self-start flex-shrink-0"
          title="Collapse Banner"
        >
          <Check className="h-3.5 w-3.5 text-taka" />
          <span>Got It / Dismiss</span>
          <ChevronUp className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Feature & Trust Badges */}
      <div className="mt-4 flex flex-wrap gap-2 text-xs">
        <div className="inline-flex items-center gap-1.5 rounded-ledger border border-paper-line bg-paper px-2.5 py-1 text-ink">
          <span>🔒</span>
          <span className="font-medium">100% Private (Processed Locally in Browser)</span>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-ledger border border-paper-line bg-paper px-2.5 py-1 text-ink">
          <Zap className="h-3.5 w-3.5 text-amber-600" />
          <span className="font-medium">Instant TrxID & Amount Matching</span>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-ledger border border-paper-line bg-paper px-2.5 py-1 text-ink">
          <FileText className="h-3.5 w-3.5 text-blue-600" />
          <span className="font-medium">bKash & Nagad PDF/CSV Compatible</span>
        </div>
      </div>

      {/* Security Reassurance Callout */}
      <div className="mt-4 rounded-ledger border border-taka/20 bg-taka-light/40 p-3 text-xs text-taka-dark flex items-start gap-2.5">
        <span className="text-base leading-none flex-shrink-0">🛡️</span>
        <div>
          <strong className="font-semibold text-taka-dark">Security Note:</strong> Your statement files and financial records are parsed entirely within your browser engine. Zero data is uploaded to any backend or third-party server.
        </div>
      </div>
    </div>
  );
}
