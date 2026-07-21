import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { exportRowsToCsv } from '../exportCsv';

describe('exportRowsToCsv', () => {
  let blobContent = '';
  let clicked = false;
  let downloadFilename = '';

  beforeEach(() => {
    blobContent = '';
    clicked = false;
    downloadFilename = '';

    // Mock URL.createObjectURL and URL.revokeObjectURL
    global.URL.createObjectURL = vi.fn(() => 'blob://reconciliation-data');
    global.URL.revokeObjectURL = vi.fn();

    // Mock Blob constructor to capture the serialized CSV string
    vi.spyOn(global, 'Blob').mockImplementation((parts) => {
      blobContent = parts.join('');
      return {
        size: blobContent.length,
        type: 'text/csv;charset=utf-8;',
      };
    });

    // Mock DOM elements and append/remove child actions
    vi.spyOn(document, 'createElement').mockImplementation((tagName) => {
      if (tagName === 'a') {
        return {
          href: '',
          download: '',
          style: {},
          click: () => {
            clicked = true;
          },
        };
      }
      return {};
    });

    vi.spyOn(document.body, 'appendChild').mockImplementation((el) => {
      downloadFilename = el.download;
      return el;
    });
    vi.spyOn(document.body, 'removeChild').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const MOCK_ROWS = [
    {
      txnId: 'TXN12345',
      order: {
        txnId: 'TXN12345',
        source: 'internal',
        timestamp: '2026-07-20T12:00:00Z',
        amountPoisha: 100000, // 1000.00
        rawRowRef: 0,
        meta: { orderRef: 'ORD-101' },
      },
      payout: {
        txnId: 'TXN12345',
        source: 'bkash',
        timestamp: '2026-07-20T12:05:00Z',
        amountPoisha: 98150, // 981.50
        rawRowRef: 0,
      },
      expectedNetPoisha: 98150,
      deltaPoisha: 0,
      impliedFeeRate: 0.0185,
      flag: 'MATCHED',
      flaggedAt: '2026-07-21T07:00:00Z',
    },
    {
      txnId: 'TXN67890',
      order: {
        txnId: 'TXN67890',
        source: 'internal',
        timestamp: '2026-07-20T13:00:00Z',
        amountPoisha: 50000, // 500.00
        rawRowRef: 1,
        meta: { orderRef: 'ORD-102' },
      },
      payout: null,
      expectedNetPoisha: 49075,
      deltaPoisha: 49075,
      impliedFeeRate: 0.0185,
      flag: 'ORPHAN_ORDER',
      flaggedAt: '2026-07-21T07:00:00Z',
    },
  ];

  it('should export all rows when filterOption is all', () => {
    exportRowsToCsv(MOCK_ROWS, 'all', 'test-export.csv');

    expect(clicked).toBe(true);
    expect(downloadFilename).toBe('test-export.csv');
    
    const lines = blobContent.split('\n');
    expect(lines.length).toBe(3); // Header + 2 data rows
    
    // Header includes BOM prefix \uFEFF
    expect(lines[0]).toBe('\uFEFFTxnID,Flag,Order Amount (BDT),Payout Amount (BDT),Expected Net (BDT),Delta (BDT),Provider,Implied Fee Rate,Order Ref,Flagged At');
    
    // Matched Row
    expect(lines[1]).toContain('TXN12345');
    expect(lines[1]).toContain('MATCHED');
    expect(lines[1]).toContain('1000.00');
    expect(lines[1]).toContain('981.50');
    expect(lines[1]).toContain('bkash');
    expect(lines[1]).toContain('1.85%');
    expect(lines[1]).toContain('ORD-101');

    // Orphan Row
    expect(lines[2]).toContain('TXN67890');
    expect(lines[2]).toContain('ORPHAN_ORDER');
    expect(lines[2]).toContain('500.00');
    expect(lines[2]).toContain('ORD-102');
  });

  it('should export only anomalies when filterOption is anomalies', () => {
    exportRowsToCsv(MOCK_ROWS, 'anomalies');

    const lines = blobContent.split('\n');
    expect(lines.length).toBe(2); // Header + 1 data row (TXN67890)
    expect(lines[1]).toContain('TXN67890');
    expect(lines[1]).not.toContain('TXN12345');
  });

  it('should export only matched rows when filterOption is matched', () => {
    exportRowsToCsv(MOCK_ROWS, 'matched');

    const lines = blobContent.split('\n');
    expect(lines.length).toBe(2); // Header + 1 data row (TXN12345)
    expect(lines[1]).toContain('TXN12345');
    expect(lines[1]).not.toContain('TXN67890');
  });

  it('should properly escape special characters in CSV cells', () => {
    const customRow = [
      {
        txnId: 'TXN,WITH,COMMAS',
        order: {
          txnId: 'TXN,WITH,COMMAS',
          source: 'internal',
          timestamp: '2026-07-20T12:00:00Z',
          amountPoisha: 100000,
          rawRowRef: 0,
          meta: { orderRef: 'ORD"QUOTE"101' },
        },
        payout: null,
        expectedNetPoisha: 100000,
        deltaPoisha: 100000,
        impliedFeeRate: 0,
        flag: 'ORPHAN_ORDER',
        flaggedAt: '2026-07-21T07:00:00Z',
      },
    ];

    exportRowsToCsv(customRow, 'all');
    const lines = blobContent.split('\n');
    
    // Verify commas are escaped with double quotes
    expect(lines[1]).toContain('"TXN,WITH,COMMAS"');
    // Verify quotes are escaped with double-double quotes
    expect(lines[1]).toContain('"ORD""QUOTE""101"');
  });
});
