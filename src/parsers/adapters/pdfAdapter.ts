import * as pdfjsLib from 'pdfjs-dist';

// Initialize PDFJS Worker source using Vite new URL URL-wrapper.
// This preserves 100% offline service worker caching in our PWA setup.
if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).toString();
}

export class PdfPasswordError extends Error {
  needsPassword = true;
  isInvalidPassword = false;

  constructor(message: string, isInvalidPassword = false) {
    super(message);
    this.name = 'PdfPasswordError';
    this.isInvalidPassword = isInvalidPassword;
  }
}

/**
 * parsePdfStatement
 * -------------------------------------------------------------------------
 * Client-side PDF Statement Ingestion.
 * Extract page text fragments, groups adjacent text items horizontally by Y-coordinate
 * (within 5px tolerance) to reconstruct rows, identifies the table headers, and returns
 * a normalized list of CSV-like row objects. Supports multi-page statements.
 *
 * @param arrayBuffer The raw uploaded PDF statement bytes
 * @param password Optional password for encrypted PDFs
 */
export async function parsePdfStatement(
  arrayBuffer: ArrayBuffer,
  password?: string
): Promise<Record<string, string>[]> {
  let pdf;
  try {
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer, password });
    pdf = await loadingTask.promise;
  } catch (err: any) {
    if (
      err &&
      (err.name === 'PasswordException' ||
        err.message?.includes('password') ||
        err.code === 1 ||
        err.code === 2)
    ) {
      const isIncorrect = !!password;
      throw new PdfPasswordError('Password required or incorrect', isIncorrect);
    }
    throw err;
  }

  const numPages = pdf.numPages;
  const result: Record<string, string>[] = [];
  const allRows: string[][] = [];
  let headers: string[] = [];
  
  const headerKeywords = [
    'transaction', 'trxid', 'trx id', 'transaction reference', 'txn id',
    'date', 'amount', 'credit', 'type', 'fee', 'charge', 'balance',
    'reference', 'ref'
  ];

  // Strictly sequential async page loop
  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();

    const rawItems = textContent.items.map((item: any) => {
      const sanitizedText = item.str.replace(/[\u00A0\s]+/g, ' ').trim();
      return {
        text: sanitizedText,
        x: item.transform[4],
        y: item.transform[5],
      };
    });

    // Group adjacent layout cells stacked vertically (multi-line)
    const sortedRawItems = [...rawItems].sort((a, b) => {
      if (Math.abs(a.y - b.y) <= 5) {
        return a.x - b.x;
      }
      return b.y - a.y;
    });

    const items: typeof rawItems = [];
    for (const rawItem of sortedRawItems) {
      const matchIndex = items.findIndex(
        (item) =>
          Math.abs(item.x - rawItem.x) <= 10 &&
          item.y > rawItem.y &&
          item.y - rawItem.y <= 15
      );
      if (matchIndex !== -1) {
        items[matchIndex].text = (items[matchIndex].text + ' ' + rawItem.text).replace(/[\u00A0\s]+/g, ' ').trim();
      } else {
        items.push(rawItem);
      }
    }

    // Horizontal Y-coordinate grouping (5px tolerance)
    const yTolerance = 5;
    const rowsMap = new Map<number, typeof items>();
    for (const item of items) {
      let matchedY = Array.from(rowsMap.keys()).find((y) => Math.abs(y - item.y) <= yTolerance);
      if (matchedY === undefined) {
        matchedY = item.y;
        rowsMap.set(matchedY, []);
      }
      rowsMap.get(matchedY)!.push(item);
    }

    const sortedY = Array.from(rowsMap.keys()).sort((a, b) => b - a);
    const pageRows: string[][] = [];
    for (const y of sortedY) {
      const rowItems = rowsMap.get(y)!;
      rowItems.sort((a, b) => a.x - b.x);
      const rowStrings = rowItems.map((item) => item.text.trim()).filter(Boolean);
      if (rowStrings.length > 0) {
        pageRows.push(rowStrings);
      }
    }

    if (pageRows.length === 0) continue;

    // Accumulate all rows across pages for mapping/diagnostics
    allRows.push(...pageRows);

    // Detect header row if not already found (typically on Page 1)
    let pageHeaderIndex = -1;
    if (headers.length === 0) {
      for (let i = 0; i < Math.min(15, pageRows.length); i++) {
        const row = pageRows[i];
        const hasColon = row.some((cell) => cell.includes(':') && !/\b\d{2}:\d{2}/.test(cell));
        if (hasColon || row.length < 3) continue;

        const matchCount = row.filter((cell) =>
          headerKeywords.some((keyword) => cell.toLowerCase().includes(keyword))
        ).length;

        if (matchCount >= 3 || (row.length > 1 && matchCount / row.length >= 0.5)) {
          pageHeaderIndex = i;
          headers = row;
          break;
        }
      }

      // Deduplicate header names to prevent object collision
      if (headers.length > 0) {
        const seen = new Set<string>();
        headers = headers.map((header, idx) => {
          let cleanHeader = header.trim();
          if (!cleanHeader) {
            cleanHeader = `Column ${idx + 1}`;
          }
          if (seen.has(cleanHeader)) {
            let counter = 1;
            while (seen.has(`${cleanHeader}_${counter}`)) {
              counter++;
            }
            cleanHeader = `${cleanHeader}_${counter}`;
          }
          seen.add(cleanHeader);
          return cleanHeader;
        });
      }
    }

    let dataStartIndex = 0;
    if (pageHeaderIndex !== -1) {
      dataStartIndex = pageHeaderIndex + 1;

      // Preserve the header row itself on Page 1 so that adapter auto-detection succeeds
      if (pageNum === 1) {
        const headerRow = pageRows[pageHeaderIndex];
        const rowObj: Record<string, string> = {};
        headers.forEach((header, idx) => {
          rowObj[header] = headerRow[idx] || '';
        });
        result.push(rowObj);
      }
    }

    for (let i = dataStartIndex; i < pageRows.length; i++) {
      const row = pageRows[i];

      // ONLY filter out explicit standalone page footers matching ^Page \d+ of \d+$
      if (row.length === 1 && /^Page \d+ of \d+$/i.test(row[0])) {
        continue;
      }

      // Map to headers or parse fallback directly
      if (headers.length > 0) {
        const rowObj: Record<string, string> = {};
        headers.forEach((header, idx) => {
          rowObj[header] = row[idx] || '';
        });
        result.push(rowObj);
      } else {
        // Fallback direct Regex parsing (per-row fallback)
        const bKashTrxRegex = /TRX\s*ID:\s*([A-Z0-9]{10})/i;
        const fallbackTrxRegex = /\b(?!\d{10})[A-Za-z0-9]{10}\b/;
        const nagadTrxRegex = /^[A-Z0-9]{8,12}$/i;
        const dateRegex = /\d{2,4}[-/.\s][A-Za-z0-9]{2,3}[-/.\s]\d{2,4}/;
        const amountRegex = /^\d+(?:\.\d{2})?$/;
        const mobileRegex = /\b01[3-9]\d{8}\b/;

        let matchedTrxId = '';
        let matchedAmount = '';
        let matchedTimestamp = '';
        let matchedMobile = '';

        for (const cell of row) {
          const cleanCell = cell.trim();
          if (!matchedMobile && mobileRegex.test(cleanCell)) {
            const match = cleanCell.match(mobileRegex);
            if (match) matchedMobile = match[0];
            continue;
          }
          if (!matchedTimestamp && dateRegex.test(cleanCell)) {
            matchedTimestamp = cleanCell;
            continue;
          }
          if (!matchedTrxId) {
            const match = cleanCell.match(bKashTrxRegex) || cleanCell.match(fallbackTrxRegex);
            if (match) {
              matchedTrxId = (match[1] || match[0]).toUpperCase();
              continue;
            }
            if (nagadTrxRegex.test(cleanCell) && !/^\d+$/.test(cleanCell)) {
              matchedTrxId = cleanCell.toUpperCase();
              continue;
            }
          }
          const rawNum = cleanCell.replace(/[৳Tk,\s]/gi, '');
          if (!matchedAmount && amountRegex.test(rawNum) && !dateRegex.test(cleanCell)) {
            matchedAmount = rawNum;
            continue;
          }
        }

        if (matchedTrxId) {
          result.push({
            trxId: matchedTrxId,
            amount: matchedAmount,
            timestamp: matchedTimestamp,
            senderMobile: matchedMobile,
          });
        }
      }
    }
  }

  // Diagnostic Logs
  console.log('[bKash Parser] Total pages processed:', numPages);
  const allLines = allRows.map(row => row.join(' '));
  console.log('[PDF Direct Extractor] Raw Lines Sample:', allLines.slice(0, 10));

  return result;
}
