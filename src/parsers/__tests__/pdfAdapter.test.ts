import { describe, it, expect, vi, beforeEach } from 'vitest';
import { parsePdfStatement, PdfPasswordError } from '../adapters/pdfAdapter';
import { parseBkashStatement } from '../adapters/bkashAdapter';

let mockPasswordChallenge = false;
const mockCorrectPassword = 'correct-password';
let mockPdfItems: any[] = [];

// Mock pdfjs-dist dynamically to support password challenges and custom layouts
vi.mock('pdfjs-dist', () => {
  return {
    GlobalWorkerOptions: {
      workerSrc: '',
    },
    getDocument: vi.fn((params: any) => {
      if (mockPasswordChallenge) {
        if (!params.password) {
          const err = new Error('Password required');
          err.name = 'PasswordException';
          (err as any).code = 1;
          return { promise: Promise.reject(err) };
        }
        if (params.password !== mockCorrectPassword) {
          const err = new Error('Incorrect password');
          err.name = 'PasswordException';
          (err as any).code = 2;
          return { promise: Promise.reject(err) };
        }
      }

      return {
        promise: Promise.resolve({
          numPages: 1,
          getPage: vi.fn(() => {
            return Promise.resolve({
              getTextContent: vi.fn(() => {
                return Promise.resolve({
                  items: mockPdfItems,
                });
              }),
            });
          }),
        }),
      };
    }),
  };
});

describe('pdfAdapter', () => {
  const defaultItems = [
    // Header Row (Y = 100)
    { str: 'Date', transform: [0, 0, 0, 0, 10, 100] },
    { str: 'Transaction ID', transform: [0, 0, 0, 0, 110, 100] },
    { str: 'Amount', transform: [0, 0, 0, 0, 210, 100] },
    { str: 'Fee', transform: [0, 0, 0, 0, 310, 100] },

    // Data Row 1 (Y = 80)
    { str: '2026-07-20 12:30:00', transform: [0, 0, 0, 0, 10, 80] },
    { str: 'BKS0000001', transform: [0, 0, 0, 0, 110, 80] },
    { str: '1,000.00', transform: [0, 0, 0, 0, 210, 80] },
    { str: '18.50', transform: [0, 0, 0, 0, 310, 80] },

    // Data Row 2 (Y = 60)
    { str: '2026-07-20 13:00:00', transform: [0, 0, 0, 0, 10, 60] },
    { str: 'NGD9999999', transform: [0, 0, 0, 0, 110, 60] },
    { str: '500.00', transform: [0, 0, 0, 0, 210, 60] },
    { str: '0.00', transform: [0, 0, 0, 0, 310, 60] },
  ];

  beforeEach(() => {
    mockPasswordChallenge = false;
    mockPdfItems = [...defaultItems];
  });

  it('should group text items by Y-coordinate and sort X-coordinate to reconstruct rows', async () => {
    const mockBuffer = new ArrayBuffer(0);
    const parsed = await parsePdfStatement(mockBuffer);

    // Mapped rows include the preserved header row at index 0, so length is 3 (1 header + 2 data)
    expect(parsed.length).toBe(3);

    // Row 1 Assertions
    expect(parsed[1]['Date']).toBe('2026-07-20 12:30:00');
    expect(parsed[1]['Transaction ID']).toBe('BKS0000001');
    expect(parsed[1]['Amount']).toBe('1,000.00');
    expect(parsed[1]['Fee']).toBe('18.50');
  });

  it('should merge vertically stacked layout cells representing split data chunks', async () => {
    mockPdfItems = [
      // Headers
      { str: 'Date', transform: [0, 0, 0, 0, 10, 100] },
      { str: 'Transaction ID', transform: [0, 0, 0, 0, 110, 100] },
      { str: 'Amount', transform: [0, 0, 0, 0, 210, 100] },

      // Split Date and Time stacked vertically (similar X, Y diff <= 15)
      { str: '15/07/2026', transform: [0, 0, 0, 0, 10, 80] },
      { str: '08:44:05 PM', transform: [0, 0, 0, 0, 10, 72] }, // stacked below

      { str: 'BKS0000001', transform: [0, 0, 0, 0, 110, 80] },
      { str: '1,000.00', transform: [0, 0, 0, 0, 210, 80] },
    ];

    const mockBuffer = new ArrayBuffer(0);
    const parsed = await parsePdfStatement(mockBuffer);

    // Mapped rows include the preserved header row at index 0, so length is 2 (1 header + 1 data)
    expect(parsed.length).toBe(2);
    expect(parsed[1]['Date']).toBe('15/07/2026 08:44:05 PM');
    expect(parsed[1]['Transaction ID']).toBe('BKS0000001');
  });

  it('should parse bKash Customer App PDF statement layouts correctly', async () => {
    mockPdfItems = [
      // Customer app PDF headers
      { str: 'Date & Time', transform: [0, 0, 0, 0, 10, 100] },
      { str: 'Transaction Details', transform: [0, 0, 0, 0, 110, 100] },
      { str: 'Out', transform: [0, 0, 0, 0, 210, 100] },
      { str: 'In', transform: [0, 0, 0, 0, 310, 100] },

      // Row 1: Split Date/Time components (time-only cells should merge)
      { str: '15/07/2026 08:44:05 PM', transform: [0, 0, 0, 0, 10, 80] },
      { str: 'Send Money to 01712345678 TrxID AIB23KSL1P', transform: [0, 0, 0, 0, 110, 80] },
      { str: 'Tk 1,500.00', transform: [0, 0, 0, 0, 210, 80] },
      { str: '', transform: [0, 0, 0, 0, 310, 80] },

      // Row 2: Only time provided in date column
      { str: '09:30:12 PM', transform: [0, 0, 0, 0, 10, 60] },
      { str: 'Receive Money from 01987654321 TrxID BKS9998887', transform: [0, 0, 0, 0, 110, 60] },
      { str: '', transform: [0, 0, 0, 0, 210, 60] },
      { str: 'Tk 500.00', transform: [0, 0, 0, 0, 310, 60] },
    ];

    const mockBuffer = new ArrayBuffer(0);
    const parsedRaw = await parsePdfStatement(mockBuffer);
    
    // Pass raw rows to our bKash statement adapter
    const transactions = parseBkashStatement(parsedRaw);

    expect(transactions.length).toBe(2);

    // Row 1 matches
    expect(transactions[0].txnId).toBe('AIB23KSL1P');
    expect(transactions[0].amountPoisha).toBe(150000); // 1,500.00
    expect(transactions[0].timestamp).toContain('2026-07-15T20:44:05');
    expect(transactions[0].meta.senderMobile).toBe('01712345678');

    // Row 2 matches (inheriting date of 15/07/2026 from lastValidDate context)
    expect(transactions[1].txnId).toBe('BKS9998887');
    expect(transactions[1].amountPoisha).toBe(50000); // 500.00
    expect(transactions[1].timestamp).toContain('2026-07-15T21:30:12');
    expect(transactions[1].meta.senderMobile).toBe('01987654321');
  });

  it('should skip metadata summary rows containing colons when searching for the table headers', async () => {
    mockPdfItems = [
      { str: 'User Type: Merchant', transform: [0, 0, 0, 0, 10, 140] },
      { str: 'Statement Period: July 2026', transform: [0, 0, 0, 0, 10, 120] },
      ...defaultItems,
    ];

    const mockBuffer = new ArrayBuffer(0);
    const parsed = await parsePdfStatement(mockBuffer);

    // Mapped rows include preserved header row, so length is 3 (1 header + 2 data)
    expect(parsed.length).toBe(3);
    expect(parsed[1]['Transaction ID']).toBe('BKS0000001');
    expect(parsed[1]['User Type: Merchant']).toBeUndefined();
  });

  it('should automatically fall back to direct regex parsing when no clear header row exists', async () => {
    mockPdfItems = [
      { str: 'User Type: Merchant', transform: [0, 0, 0, 0, 10, 120] },
      { str: '20-Jul-2026 14:10:00', transform: [0, 0, 0, 0, 10, 80] },
      { str: 'AIB23KSL1P', transform: [0, 0, 0, 0, 110, 80] },
      { str: '1500.00', transform: [0, 0, 0, 0, 210, 80] },
      { str: '01712345678', transform: [0, 0, 0, 0, 310, 80] },
    ];

    const mockBuffer = new ArrayBuffer(0);
    const parsed = await parsePdfStatement(mockBuffer);

    // Direct regex fallback doesn't have a header row to preserve, so length is exactly 1
    expect(parsed.length).toBe(1);
    expect(parsed[0].trxId).toBe('AIB23KSL1P');
    expect(parsed[0].amount).toBe('1500.00');
    expect(parsed[0].timestamp).toBe('20-Jul-2026 14:10:00');
    expect(parsed[0].senderMobile).toBe('01712345678');
  });

  it('should throw PdfPasswordError with isInvalidPassword = false when no password is provided for encrypted PDF', async () => {
    mockPasswordChallenge = true;
    const mockBuffer = new ArrayBuffer(0);

    await expect(parsePdfStatement(mockBuffer)).rejects.toSatisfy((err: unknown) => {
      const pErr = err as PdfPasswordError;
      return pErr.name === 'PdfPasswordError' && pErr.needsPassword === true && pErr.isInvalidPassword === false;
    });
  });

  it('should throw PdfPasswordError with isInvalidPassword = true when wrong password is provided for encrypted PDF', async () => {
    mockPasswordChallenge = true;
    const mockBuffer = new ArrayBuffer(0);

    await expect(parsePdfStatement(mockBuffer, 'wrong-password')).rejects.toSatisfy((err: unknown) => {
      const pErr = err as PdfPasswordError;
      return pErr.name === 'PdfPasswordError' && pErr.needsPassword === true && pErr.isInvalidPassword === true;
    });
  });

  it('should successfully parse PDF when correct password is provided', async () => {
    mockPasswordChallenge = true;
    const mockBuffer = new ArrayBuffer(0);

    const parsed = await parsePdfStatement(mockBuffer, mockCorrectPassword);
    // Mapped rows include preserved header row, so length is 3 (1 header + 2 data)
    expect(parsed.length).toBe(3);
    expect(parsed[1]['Transaction ID']).toBe('BKS0000001');
  });
});
