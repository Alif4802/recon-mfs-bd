import { FileStack } from 'lucide-react';

/**
 * EmptyStateNotice
 * -------------------------------------------------------------------------
 * Shown pre-ingestion, in place of the workspace/analytics panel. States the
 * memory-only model explicitly, as a trust pitch rather than a caveat.
 */
export default function EmptyStateNotice() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-ledger border border-dashed border-paper-line py-16 text-center">
      <FileStack className="h-8 w-8 text-ink-faint" />
      <p className="max-w-sm text-sm text-ink-soft">
        Drop your bKash statement, Nagad statement, Rocket statement, and order log above to start reconciling.
        Nothing is uploaded anywhere — everything runs in this browser tab, and disappears when you close it.
      </p>
    </div>
  );
}
