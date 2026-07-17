import DropZone from './DropZone';
import IngestionSummaryStrip from './IngestionSummaryStrip';
import ParsingWarningsList from './ParsingWarningsList';

/**
 * IngestionPanel
 * -------------------------------------------------------------------------
 * The three fixed ingestion lanes (bKash, Nagad, internal order log) plus
 * the summary strip and any row-level warnings raised while parsing.
 */
export default function IngestionPanel() {
  return (
    <section className="flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <DropZone provider="bkash" />
        <DropZone provider="nagad" />
        <DropZone provider="rocket" />
        <DropZone provider="internal" />
      </div>
      <IngestionSummaryStrip />
      <ParsingWarningsList />
    </section>
  );
}
