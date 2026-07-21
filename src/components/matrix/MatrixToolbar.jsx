import { useState, useRef, useEffect } from 'react';
import { Search, Download, ChevronDown } from 'lucide-react';
import { useAppStore } from '../../stores';
import FlagFilterChips from './FlagFilterChips';

/**
 * MatrixToolbar
 * -------------------------------------------------------------------------
 * Search + flag filters + export, sitting above the Matrix Grid / Card List.
 * `onExport` is passed in from the parent workspace and accepts a filter option.
 */
export default function MatrixToolbar({ onExport }) {
  const searchQuery = useAppStore((s) => s.ui.searchQuery);
  const setSearchQuery = useAppStore((s) => s.uiActions.setSearchQuery);
  
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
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
    if (onExport) {
      onExport(option);
    }
  };

  return (
    <div className="flex flex-col gap-3 border-b border-paper-line pb-3 sm:flex-row sm:items-center sm:justify-between">
      <FlagFilterChips />

      <div className="flex items-center gap-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search TxnID…"
            className="w-40 rounded-ledger border border-paper-line bg-paper-raised py-1.5 pl-8 pr-3 font-mono text-sm
              placeholder:text-ink-faint focus:border-taka sm:w-56"
          />
        </div>

        {/* Premium Export Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="flex items-center gap-1.5 rounded-ledger border border-ink px-3 py-1.5 text-sm font-medium
              text-ink bg-paper transition-colors hover:bg-ink hover:text-paper focus:outline-none"
          >
            <Download className="h-4 w-4" />
            <span>Export</span>
            <ChevronDown className="h-3 w-3 opacity-60" />
          </button>

          {isDropdownOpen && (
            <div className="absolute right-0 mt-1.5 w-48 rounded-ledger border border-paper-line bg-paper shadow-lg py-1 z-50">
              <button
                onClick={() => handleExportClick('all')}
                className="w-full text-left px-4 py-2 text-xs text-ink hover:bg-paper-raised transition-colors"
              >
                Export All
              </button>
              <button
                onClick={() => handleExportClick('anomalies')}
                className="w-full text-left px-4 py-2 text-xs text-stamp-red hover:bg-stamp-red-light transition-colors"
              >
                Export Anomalies Only
              </button>
              <button
                onClick={() => handleExportClick('matched')}
                className="w-full text-left px-4 py-2 text-xs text-taka hover:bg-taka-light transition-colors"
              >
                Export Matched Only
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
