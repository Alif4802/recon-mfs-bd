/**
 * dateNormalize.js
 * -------------------------------------------------------------------------
 * bKash, Nagad, and merchant-authored order logs each format dates
 * differently (DD/MM/YYYY, "DD MMM YYYY, hh:mm A", spreadsheet serial
 * numbers from Excel, etc). Every adapter funnels through here so the rest
 * of the engine only ever sees ISO-8601 strings.
 */

const EXCEL_EPOCH_MS = Date.UTC(1899, 11, 30); // Excel's (incorrect) epoch, incl. the 1900 leap-year bug

/** Normalize a raw date value (string or Excel serial number) to an ISO-8601 string. */
export function normalizeToIso(rawDate) {
  if (typeof rawDate === 'number') {
    // Excel serial date (SheetJS returns these when cellDates isn't set)
    const ms = EXCEL_EPOCH_MS + rawDate * 86400000;
    return new Date(ms).toISOString();
  }

  const trimmed = String(rawDate).trim();

  // DD-MMM-YY (e.g., 21-Jan-26), optionally with a time component
  const dMmmY = trimmed.match(
    /^(\d{1,2})[-/]([A-Za-z]{3})[-/](\d{2,4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?)?$/i
  );
  if (dMmmY) {
    const [, d, mmm, y, h = '0', min = '0', sec = '0', meridiem] = dMmmY;
    const months = {
      jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
      jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11
    };
    const m = months[mmm.toLowerCase().slice(0, 3)];
    if (m !== undefined) {
      let hour = Number(h);
      if (meridiem) {
        const isPm = meridiem.toUpperCase() === 'PM';
        hour = (hour % 12) + (isPm ? 12 : 0);
      }
      let year = Number(y);
      if (year < 100) {
        year += 2000;
      }
      const date = new Date(Date.UTC(year, m, Number(d), hour, Number(min), Number(sec)));
      return date.toISOString();
    }
  }

  // DD/MM/YYYY or DD-MM-YYYY, optionally with a time component
  const dmy = trimmed.match(
    /^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?)?$/i
  );
  if (dmy) {
    const [, d, m, y, h = '0', min = '0', sec = '0', meridiem] = dmy;
    let hour = Number(h);
    if (meridiem) {
      const isPm = meridiem.toUpperCase() === 'PM';
      hour = (hour % 12) + (isPm ? 12 : 0);
    }
    let year = Number(y);
    if (year < 100) {
      year += 2000;
    }
    const date = new Date(Date.UTC(year, Number(m) - 1, Number(d), hour, Number(min), Number(sec)));
    return date.toISOString();
  }

  // Fall back to native parsing (handles ISO strings and most "DD MMM YYYY, hh:mm A" cases)
  const fallback = new Date(trimmed);
  if (!Number.isNaN(fallback.getTime())) {
    return fallback.toISOString();
  }

  console.warn(`normalizeToIso: unparsable date "${rawDate}". Falling back to current timestamp.`);
  return new Date().toISOString();
}

/** Whole-day difference between an ISO timestamp and now, used for STALE_UNSETTLED detection. */
export function daysSince(isoDate) {
  const ms = Date.now() - new Date(isoDate).getTime();
  return Math.floor(ms / 86400000);
}
