/**
 * currency.js
 * -------------------------------------------------------------------------
 * All monetary values inside the engine are integers denominated in POISHA
 * (1 BDT = 100 poisha), never floats. Comparing floating-point BDT amounts
 * across thousands of rows is exactly how you get "off by 0.01" ghost
 * mismatches that erode trust in the whole tool. Convert at the boundary
 * (parsing in/display out) and never in between.
 */

/** Parse a raw statement amount string (e.g. "1,000.00", "৳1,000.00") into integer poisha. */
export function toPoisha(rawAmount) {
  if (typeof rawAmount === 'number') {
    return Math.round(rawAmount * 100);
  }
  const cleaned = String(rawAmount)
    .replace(/[৳,\s]/g, '')
    .replace(/^\((.*)\)$/, '-$1'); // accounting-style negatives: (100.00) -> -100.00
  const value = Number.parseFloat(cleaned);
  if (Number.isNaN(value)) {
    throw new Error(`toPoisha: unparsable amount "${rawAmount}"`);
  }
  return Math.round(value * 100);
}

/** Format integer poisha back to a display BDT string, e.g. 123456 -> "৳1,234.56" */
export function formatPoisha(poisha) {
  const sign = poisha < 0 ? '-' : '';
  const abs = Math.abs(poisha);
  const bdt = (abs / 100).toLocaleString('en-BD', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${sign}৳${bdt}`;
}

/** Apply a percentage fee rate (e.g. 0.0185) to a gross poisha amount, rounded to nearest poisha. */
export function applyFeeRate(grossPoisha, feeRate) {
  return Math.round(grossPoisha * feeRate);
}
