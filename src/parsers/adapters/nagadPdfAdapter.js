import * as pdfjsLib from 'pdfjs-dist';
import { sanitize } from '../../utils/sanitizer';

// Initialize PDFJS Worker source using Vite new URL URL-wrapper.
if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).toString();
}

/**
 * parseNagadPdfStatement
 * -------------------------------------------------------------------------
 * Parser for Nagad PDF & Document statements.
 * Features sequential async page extraction, Y-coordinate line clustering (3px),
 * line pre-normalization/cleaning, date-anchored block splitting, and field
 * extraction via regex. All fields are sanitized before output.
 *
 * @param {ArrayBuffer} arrayBuffer The raw uploaded PDF statement bytes
 * @param {string} [password] Optional password for encrypted PDFs
 * @returns {Promise<{ transactions: Array<any>, errors: Array<string> }>}
 */
export async function parseNagadPdfStatement(arrayBuffer, password) {
  let pdf;
  try {
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer, password });
    pdf = await loadingTask.promise;
  } catch (err) {
    if (
      err &&
      (err.name === 'PasswordException' ||
        err.message?.includes('password') ||
        err.code === 1 ||
        err.code === 2)
    ) {
      const isIncorrect = !!password;
      const pwdError = new Error('Password required or incorrect');
      pwdError.needsPassword = true;
      pwdError.isInvalidPassword = isIncorrect;
      throw pwdError;
    }
    return { transactions: [], errors: [err.message || String(err)] };
  }

  const transactions = [];
  const errors = [];

  try {
    // 1. PDF Sequential Async Extraction
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();

      const rawItems = textContent.items.map((item) => ({
        text: item.str,
        x: item.transform[4],
        y: item.transform[5],
      }));

      // Sort items: top-to-bottom (Y desc), then left-to-right (X asc)
      const sortedRawItems = [...rawItems].sort((a, b) => {
        if (Math.abs(a.y - b.y) <= 3) {
          return a.x - b.x;
        }
        return b.y - a.y;
      });

      // Group items by line using Y-coordinate clustering (threshold tolerance: 3px)
      const lines = [];
      for (const item of sortedRawItems) {
        let matchedLine = lines.find((line) => Math.abs(line[0].y - item.y) <= 3);
        if (matchedLine) {
          matchedLine.push(item);
        } else {
          lines.push([item]);
        }
      }

      const cleanLines = [];
      for (const line of lines) {
        // Sort line items horizontally
        line.sort((a, b) => a.x - b.x);
        const lineText = line.map((item) => item.text).join(' ');

        // 2. Line Cleaning & Pre-normalization
        const cleanLine = lineText
          .replace(/[\x00-\x1F\x7F-\x9F]/g, '')
          .replace(/(\d{1,2});(\d{2})/g, '$1:$2')
          .replace(/Marchent\s+Payment/gi, 'Merchant Payment')
          .replace(/\s+/g, ' ')
          .trim();

        if (cleanLine) {
          cleanLines.push(cleanLine);
        }
      }

      // 3. Date-Anchored Block Splitting
      const formatARegex = /^\d{2}-\d{2}-\d{2}\s+\d{1,2}:\d{2}/;
      const formatBRegex = /^[A-Za-z]{3}\s+\d{1,2},\s+\d{1,2}:\d{2}/i;
      const keywordRegex = /^(Merchant Payment|Marchent Payment|Cash In|Received Money|Cash Out|Send Money|Cash Out Fee|Fee)/i;

      const rowBuffers = [];
      let currentBuffer = null;

      for (const line of cleanLines) {
        // Strip leading formula injection characters for anchor-matching purposes
        let normalizedLine = line;
        const injectionChars = ['=', '+', '-', '@'];
        while (normalizedLine && injectionChars.includes(normalizedLine[0])) {
          normalizedLine = normalizedLine.slice(1).trim();
        }

        const isDateA = formatARegex.test(normalizedLine);
        const isDateB = formatBRegex.test(normalizedLine);
        const isKeyword = keywordRegex.test(normalizedLine);

        if (isDateA || isDateB || isKeyword) {
          if (currentBuffer) {
            rowBuffers.push(currentBuffer);
          }
          currentBuffer = line;
        } else {
          if (currentBuffer) {
            currentBuffer += ' ' + line;
          }
        }
      }
      if (currentBuffer) {
        rowBuffers.push(currentBuffer);
      }

      // 4. Regex Field Extraction & Sanitization
      const txnIdRegex = /\b([A-Z0-9]{8,10})\b/;

      for (const buffer of rowBuffers) {
        const txnMatch = buffer.match(txnIdRegex);
        if (!txnMatch) {
          continue; // skip lines without a transaction ID
        }
        const trxId = txnMatch[1].toUpperCase();

        // Extract Date
        let cleanBufferForDate = buffer;
        const injectionChars = ['=', '+', '-', '@'];
        while (cleanBufferForDate && injectionChars.includes(cleanBufferForDate[0])) {
          cleanBufferForDate = cleanBufferForDate.slice(1).trim();
        }

        let date = '';
        const matchA = cleanBufferForDate.match(formatARegex);
        if (matchA) {
          date = matchA[0];
        } else {
          const matchB = cleanBufferForDate.match(formatBRegex);
          if (matchB) {
            // Also capture optional AM/PM suffix if present in the buffer immediately following
            const suffixMatch = cleanBufferForDate.substring(matchB.index + matchB[0].length).match(/^\s*(?:AM|PM)/i);
            date = matchB[0] + (suffixMatch ? ' ' + suffixMatch[0].trim() : '');
          }
        }

        // Extract Amount: last standalone numeric value prior to the TxnID
        const txnIndex = buffer.indexOf(txnMatch[0]);
        const prefix = buffer.substring(0, txnIndex);
        const amount = extractAmount(prefix);

        // Transaction Type Mapping
        let type = 'UNKNOWN';
        let isFee = false;
        const upperBuffer = buffer.toUpperCase();

        if (upperBuffer.includes('CASH OUT FEE') || upperBuffer.includes('FEE')) {
          type = 'FEE';
          isFee = true;
        } else if (upperBuffer.includes('MERCHANT PAYMENT') || upperBuffer.includes('MARCHENT PAYMENT')) {
          type = 'PAYMENT';
        } else if (upperBuffer.includes('CASH IN') || upperBuffer.includes('RECEIVED MONEY')) {
          type = 'CASH_IN';
        } else if (upperBuffer.includes('CASH OUT') || upperBuffer.includes('SEND MONEY')) {
          type = 'CASH_OUT';
        }

        // Counterparty Mobile Number (11 digits starting with 01)
        const mobileRegex = /\b(01[3-9]\d{8})\b/;
        const mobileMatch = buffer.match(mobileRegex);
        const counterparty = mobileMatch ? mobileMatch[1] : '';

        // 5. Output Data Integrity & CSV Protection via sanitizer
        transactions.push({
          trxId: sanitize(trxId),
          date: sanitize(date),
          type: sanitize(type),
          amount: sanitize(amount),
          counterparty: sanitize(counterparty),
          rawText: sanitize(buffer),
          isFee,
        });
      }
    }
  } catch (err) {
    return { transactions: [], errors: [err.message || String(err)] };
  }

  return { transactions, errors };
}

/**
 * Extracts the last standalone numeric value from a prefix string.
 *
 * @param {string} prefix
 * @returns {string} Cleaned BDT amount string
 */
function extractAmount(prefix) {
  const tokens = prefix.trim().split(/\s+/);
  for (let i = tokens.length - 1; i >= 0; i--) {
    const rawToken = tokens[i];
    // Strip leading/trailing non-numeric punctuation (e.g. from end of sentences)
    const token = rawToken.replace(/^[^0-9]+|[^0-9]+$/g, '');
    if (/^[\d,]+(?:\.\d+)?$/.test(token)) {
      // Exclude Bangladeshi mobile phone numbers (11 digits, starts with 01)
      if (/^01[3-9]\d{8}$/.test(token)) {
        continue;
      }
      const num = parseFloat(token.replace(/,/g, ''));
      if (!isNaN(num)) {
        return num.toFixed(2);
      }
    }
  }
  return '';
}
