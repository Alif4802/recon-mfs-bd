import { describe, it, expect } from 'vitest';
import { normalizeToIso } from '../dateNormalize';

describe('dateNormalize', () => {
  it('should normalize standard DD/MM/YYYY date strings to ISO-8601', () => {
    const raw = '20/07/2026';
    const iso = normalizeToIso(raw);
    expect(iso).toBe(new Date(Date.UTC(2026, 6, 20)).toISOString());
  });

  it('should normalize 2-digit years in DD/MM/YY format to 20YY', () => {
    const raw = '20/07/26';
    const iso = normalizeToIso(raw);
    expect(iso).toBe(new Date(Date.UTC(2026, 6, 20)).toISOString());
  });

  it('should normalize full date-time strings including AM/PM indicators', () => {
    const raw = '20-07-2026 08:44:05 PM';
    const iso = normalizeToIso(raw);
    expect(iso).toBe(new Date(Date.UTC(2026, 6, 20, 20, 44, 5)).toISOString());
  });

  it('should normalize DD-MMM-YY dates with 12-hour AM/PM timestamps', () => {
    const raw = '21-Jan-26 08:44:05 PM';
    const iso = normalizeToIso(raw);
    expect(iso).toBe(new Date(Date.UTC(2026, 0, 21, 20, 44, 5)).toISOString());
  });

  it('should gracefully fallback to current date instead of throwing when date is unparsable', () => {
    const raw = 'invalid-date-string';
    const iso = normalizeToIso(raw);
    expect(iso).toBeDefined();
    
    // Fallback date should parse to a valid date
    const d = new Date(iso);
    expect(Number.isNaN(d.getTime())).toBe(false);
  });
});
