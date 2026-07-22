import { useState, useRef, useEffect } from 'react';
import { Search, Download, ChevronDown, Check, X } from 'lucide-react';
import { useAppStore } from '../../stores';
import FlagFilterChips from './FlagFilterChips';

/**
 * MatrixToolbar
 * -------------------------------------------------------------------------
 * Compact control strip housing search, flag filters, and the 3-state CSV Export.
 * High spatial density, minimal borders, immediate visual feedback.
 */
export default function MatrixToolbar({ onExport }) {
  const searchQuery = useAppStore((s) => s.ui.searchQuery);
  const setSearchQuery = useAppStore((s) => s.uiActions.setSearchQuery);

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [exportedState, setExportedState] = useState(null); // 'all' | 'anomalies' | 'matched' | null
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleExportClick = (option) => {
    setIsDropdownOpen(false);
    setExportedState(option);
    if (onExport) {
      onExport(option);
    }
    setTimeout(() => setExportedState(null), 2500);
  };

  return (
    <div className="flex flex-col gap-3 rounded-ledger border border-paper-line bg-paper p-3 shadow-sm">
      {/* Top row: Search & Export Controls */}
      <div className="flex items-center justify-between gap-3">
        {/* Search input */}
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-faint" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search TrxID or Order Ref…"
            className="w-full rounded-ledger border border-paper-line bg-paper-raised py-1.5 pl-8 pr-8 font-mono text-xs text-ink placeholder:text-ink-faint focus:border-taka focus:outline-none shadow-inner"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-faint hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* 3-State CSV Export Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="flex items-center gap-1.5 rounded-ledger border border-taka bg-taka px-3 py-1.5 text-xs font-semibold text-paper hover:bg-taka-dark transition-colors focus:outline-none shadow-sm"
          >
            {exportedState ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Exported!</span>
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5" />
                <span>Export CSV</span>
                <ChevronDown className="h-3 w-3 opacity-80" />
              </>
            )}
          </button>

          {isDropdownOpen && (
            <div className="absolute right-0 mt-1 w-48 rounded-ledger border border-paper-line bg-paper-raised shadow-lg py-1 z-50 text-xs">
              <button
                onClick={() => handleExportClick('all')}
                className="w-full text-left px-3 py-2 font-medium text-ink hover:bg-paper transition-colors flex items-center justify-between"
              >
                <span>Export All Rows</span>
                <span className="text-[10px] text-ink-faint">Full dataset</span>
              </button>
              <button
                onClick={() => handleExportClick('anomalies')}
                className="w-full text-left px-3 py-2 font-medium text-stamp-red hover:bg-stamp-red-light transition-colors flex items-center justify-between"
              >
                <span>Anomalies Only</span>
                <span className="text-[10px] text-stamp-red/70">Unmatched/Mismatch</span>
              </button>
              <button
                onClick={() => handleExportClick('matched')}
                className="w-full text-left px-3 py-2 font-medium text-taka hover:bg-taka-light transition-colors flex items-center justify-between"
              >
                <span>Matched Only</span>
                <span className="text-[10px] text-taka/70">Green items</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom row: Filter Chips */}
      <FlagFilterChips />
    </div>
  );
}
