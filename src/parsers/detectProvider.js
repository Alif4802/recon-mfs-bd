import { bkashHeaderSignature } from './adapters/bkashAdapter';
import { nagadHeaderSignature } from './adapters/nagadAdapter';
import { rocketHeaderSignature } from './adapters/rocketAdapter';
import { internalLogHeaderSignature } from './adapters/internalLogAdapter';

const CANDIDATES = [
  { provider: 'bkash', signature: bkashHeaderSignature },
  { provider: 'nagad', signature: nagadHeaderSignature },
  { provider: 'rocket', signature: rocketHeaderSignature },
  { provider: 'internal', signature: internalLogHeaderSignature },
];

/**
 * detectProvider.js
 * -------------------------------------------------------------------------
 * Header-sniffing auto-detection: on file drop, compares the parsed header
 * row against each adapter's known column signature and picks the best
 * match. Falls back to `null` (triggering a manual "Which file is this?"
 * picker in the UI) when confidence is too low to guess safely.
 *
 * @param {string[]} headerRow - raw column headers from the parsed file
 * @returns {'bkash'|'nagad'|'internal'|null}
 */
export function detectProvider(headerRow) {
  const normalizedHeaders = headerRow.map((h) => h.trim().toLowerCase());

  let best = { provider: null, score: 0 };

  for (const { provider, signature } of CANDIDATES) {
    const score = signature.filter((expected) => normalizedHeaders.includes(expected)).length;
    if (score > best.score) {
      best = { provider, score };
    }
  }

  // Require at least half of a candidate's signature columns to match
  // before trusting the auto-detection over asking the user directly.
  const bestCandidate = CANDIDATES.find((c) => c.provider === best.provider);
  const minRequired = bestCandidate ? Math.ceil(bestCandidate.signature.length / 2) : Infinity;

  return best.score >= minRequired ? best.provider : null;
}
