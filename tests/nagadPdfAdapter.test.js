import { describe, it, expect, vi, beforeEach } from 'vitest';
import { parseNagadPdfStatement } from '../src/parsers/adapters/nagadPdfAdapter';

let mockPasswordChallenge = false;
const mockCorrectPassword = 'correct-password';
let mockPdfPages = [];

// Mock pdfjs-dist dynamically to support custom page extraction
vi.mock('pdfjs-dist', () => {
  return {
    GlobalWorkerOptions: {
      workerSrc: '',
    },
    getDocument: vi.fn((params) => {
      if (mockPasswordChallenge) {
        if (!params.password) {
          const err = new Error('Password required');
          err.name = 'PasswordException';
          err.code = 1;
          return { promise: Promise.reject(err) };
        }
        if (params.password !== mockCorrectPassword) {
          const err = new Error('Incorrect password');
          err.name = 'PasswordException';
          err.code = 2;
          return { promise: Promise.reject(err) };
        }
      }

      return {
        promise: Promise.resolve({
          numPages: mockPdfPages.length,
          getPage: vi.fn((pageNum) => {
            const pageIndex = pageNum - 1;
            return Promise.resolve({
              getTextContent: vi.fn(() => {
                return Promise.resolve({
                  items: mockPdfPages[pageIndex] || [],
                });
              }),
            });
          }),
        }),
      };
    }),
  };
});

describe('nagadPdfAdapter', () => {
  beforeEach(() => {
    mockPasswordChallenge = false;
    mockPdfPages = [];
  });

  it('should parse a single-page Nagad PDF statement successfully', async () => {
    // 05-01-26 20:07 Merchant Payment 01812345678 1,000.00 74S4LI7U
    mockPdfPages = [
      [
        { str: '05-01-26 20:07', transform: [0, 0, 0, 0, 10, 100] },
        { str: 'Merchant Payment', transform: [0, 0, 0, 0, 120, 100] },
        { str: '01812345678', transform: [0, 0, 0, 0, 240, 100] },
        { str: '1,000.00', transform: [0, 0, 0, 0, 340, 100] },
        { str: '74S4LI7U', transform: [0, 0, 0, 0, 440, 100] },
      ],
    ];

    const result = await parseNagadPdfStatement(new ArrayBuffer(0));
    expect(result.errors.length).toBe(0);
    expect(result.transactions.length).toBe(1);

    const tx = result.transactions[0];
    expect(tx.trxId).toBe('74S4LI7U');
    expect(tx.date).toBe('05-01-26 20:07');
    expect(tx.type).toBe('PAYMENT');
    expect(tx.amount).toBe('1000.00');
    expect(tx.counterparty).toBe('01812345678');
    expect(tx.isFee).toBe(false);
  });

  it('should parse a multi-page Nagad PDF statement preserving sequential order', async () => {
    mockPdfPages = [
      // Page 1
      [
        { str: '05-01-26 20:07', transform: [0, 0, 0, 0, 10, 100] },
        { str: 'Merchant Payment', transform: [0, 0, 0, 0, 120, 100] },
        { str: '01812345678', transform: [0, 0, 0, 0, 240, 100] },
        { str: '1,000.00', transform: [0, 0, 0, 0, 340, 100] },
        { str: '74S4LI7U', transform: [0, 0, 0, 0, 440, 100] },
      ],
      // Page 2
      [
        { str: '05-01-26 20:09', transform: [0, 0, 0, 0, 10, 100] },
        { str: 'Cash Out', transform: [0, 0, 0, 0, 120, 100] },
        { str: '01987654321', transform: [0, 0, 0, 0, 240, 100] },
        { str: '500.00', transform: [0, 0, 0, 0, 340, 100] },
        { str: '75P9LIOJ', transform: [0, 0, 0, 0, 440, 100] },
      ],
    ];

    const result = await parseNagadPdfStatement(new ArrayBuffer(0));
    expect(result.errors.length).toBe(0);
    expect(result.transactions.length).toBe(2);

    expect(result.transactions[0].trxId).toBe('74S4LI7U');
    expect(result.transactions[1].trxId).toBe('75P9LIOJ');
  });

  it('should handle single-line OCR corruptions, typos, and dual date anchors', async () => {
    mockPdfPages = [
      [
        // Case A: Semicolon in time (14;05 -> 14:05), Typo "Marchent Payment", format A date
        { str: '05-01-26 14;05', transform: [0, 0, 0, 0, 10, 100] },
        { str: 'Marchent Payment', transform: [0, 0, 0, 0, 120, 100] },
        { str: '01812345678', transform: [0, 0, 0, 0, 240, 100] },
        { str: '2,500', transform: [0, 0, 0, 0, 340, 100] },
        { str: 'ABC123XYZ', transform: [0, 0, 0, 0, 440, 100] },

        // Case B: Format B date (AUG 09, 03:17 PM)
        { str: 'AUG 09, 03:17 PM', transform: [0, 0, 0, 0, 10, 80] },
        { str: 'Cash In', transform: [0, 0, 0, 0, 150, 80] },
        { str: '01511223344', transform: [0, 0, 0, 0, 260, 80] },
        { str: '750.50', transform: [0, 0, 0, 0, 360, 80] },
        { str: 'NGD888999', transform: [0, 0, 0, 0, 460, 80] },
      ],
    ];

    const result = await parseNagadPdfStatement(new ArrayBuffer(0));
    expect(result.transactions.length).toBe(2);

    const tx1 = result.transactions[0];
    expect(tx1.date).toBe('05-01-26 14:05');
    expect(tx1.type).toBe('PAYMENT');
    expect(tx1.amount).toBe('2500.00');
    expect(tx1.trxId).toBe('ABC123XYZ');

    const tx2 = result.transactions[1];
    expect(tx2.date).toBe('AUG 09, 03:17 PM');
    expect(tx2.type).toBe('CASH_IN');
    expect(tx2.amount).toBe('750.50');
    expect(tx2.trxId).toBe('NGD888999');
  });

  it('should support block splitting and multi-line concatenation', async () => {
    // If a line doesn't start with a date or keyword, it should append to preceding row buffer
    mockPdfPages = [
      [
        // First part of the transaction (Y = 100)
        { str: '05-01-26 20:07 Merchant Payment', transform: [0, 0, 0, 0, 10, 100] },
        // Second part stacked lower (Y = 88)
        { str: '01812345678 1,000.00 74S4LI7U', transform: [0, 0, 0, 0, 10, 88] },
      ],
    ];

    const result = await parseNagadPdfStatement(new ArrayBuffer(0));
    expect(result.transactions.length).toBe(1);

    const tx = result.transactions[0];
    expect(tx.trxId).toBe('74S4LI7U');
    expect(tx.amount).toBe('1000.00');
    expect(tx.counterparty).toBe('01812345678');
  });

  it('should correctly extract the amount and not get confused by mobile numbers or date components', async () => {
    mockPdfPages = [
      [
        { str: 'AUG 09, 03:17 PM', transform: [0, 0, 0, 0, 10, 100] },
        { str: 'Received Money', transform: [0, 0, 0, 0, 150, 100] },
        { str: '01712345678', transform: [0, 0, 0, 0, 260, 100] },
        { str: '1,500.00', transform: [0, 0, 0, 0, 360, 100] },
        { str: '75P9LIOJ', transform: [0, 0, 0, 0, 460, 100] },
      ],
    ];

    const result = await parseNagadPdfStatement(new ArrayBuffer(0));
    expect(result.transactions.length).toBe(1);
    expect(result.transactions[0].amount).toBe('1500.00');
    expect(result.transactions[0].counterparty).toBe('01712345678');
  });

  it('should sanitize all text fields against CSV/Excel formula injection characters (=, +, -, @)', async () => {
    mockPdfPages = [
      [
        { str: '=05-01-26 20:07', transform: [0, 0, 0, 0, 10, 100] },
        { str: 'Merchant Payment', transform: [0, 0, 0, 0, 120, 100] },
        { str: '+01812345678', transform: [0, 0, 0, 0, 240, 100] },
        { str: '1,000.00', transform: [0, 0, 0, 0, 340, 100] },
        { str: '@74S4LI7U', transform: [0, 0, 0, 0, 440, 100] },
      ],
    ];

    const result = await parseNagadPdfStatement(new ArrayBuffer(0));
    expect(result.transactions.length).toBe(1);

    const tx = result.transactions[0];
    expect(tx.trxId).toBe('74S4LI7U'); // @ stripped
    expect(tx.date).toBe('05-01-26 20:07'); // = stripped
    expect(tx.counterparty).toBe('01812345678'); // + stripped
  });

  it('should return empty transactions on corrupt or unparsable PDF bytes', async () => {
    mockPdfPages = [];
    const result = await parseNagadPdfStatement(new ArrayBuffer(0));
    expect(result.transactions).toEqual([]);
    expect(result.errors.length).toBe(0);
  });
});
