import { normalizeTransaction } from '../normalizeTransaction';
import { toPoisha } from '../../utils/currency';

/**
 * bkashAdapter.js
 * -------------------------------------------------------------------------
 * Maps a raw bKash Merchant/PRA statement export to the shared Transaction
 * shape. Handles standard Excel/CSV exports, customer app PDFs, and features
 * a global date-anchored block extractor for multi-line customer statement logs.
 */
export const bkashHeaderSignature = ['transaction id', 'amount', 'type'];

/**
 * @param {Record<string, string>[]} rawRows - parsed with header row as keys
 * @param {Record<string, string>} [mapping={}] - custom column mappings
 * @returns {import('../../engine/types').Transaction[]}
 */
export function parseBkashStatement(rawRows, mapping = {}) {
  // 1. Direct pass-through for already fallback-extracted fields from pdfAdapter.ts
  if (rawRows.length > 0 && rawRows[0].trxId !== undefined && rawRows[0].amount !== undefined) {
    const results = rawRows.map((row, index) =>
      normalizeTransaction({
        rawTxnId: row.trxId,
        source: 'bkash',
        rawTimestamp: row.timestamp,
        rawAmount: row.amount,
        rowIndex: index,
        meta: {
          feeChargedPoisha: undefined,
          reference: row.reference ?? '',
          senderMobile: row.senderMobile ?? '',
        },
      })
    );
    console.log('[bKash Adapter] Parsed Transactions Count:', results.length);
    return results;
  }

  // 2. Global Date-Anchored Block Extractor (for customer multi-line PDF formats)
  const datePattern = /\b\d{1,2}-[A-Za-z]{3}-\d{2}\b/;
  const hasDateBlocks = rawRows.some((row) => datePattern.test(Object.values(row).join(' ')));

  if (hasDateBlocks) {
    const dateBlocks = [];
    let currentBlock = null;

    rawRows.forEach((row) => {
      const lineText = Object.values(row).join(' ');
      const cleanLine = lineText.replace(/[\u00A0\s]+/g, ' ').trim();
      if (!cleanLine) return;

      // Skip standalone page numbers
      if (/^Page \d+ of \d+$/i.test(cleanLine)) {
        return;
      }

      if (datePattern.test(cleanLine)) {
        if (currentBlock) {
          dateBlocks.push(currentBlock);
        }
        currentBlock = {
          lines: [cleanLine],
          rows: [row],
        };
      } else {
        if (currentBlock) {
          currentBlock.lines.push(cleanLine);
          currentBlock.rows.push(row);
        }
      }
    });

    if (currentBlock) {
      dateBlocks.push(currentBlock);
    }

    const results = [];

    dateBlocks.forEach((block, blockIdx) => {
      const blockText = block.lines.join(' ');

      // Extract TRX ID: Match any standalone 10-character alphanumeric token in block
      const bKashTrxRegex = /\b(?!\d{10})([A-Z0-9]{10})\b/i;
      const trxMatch = blockText.match(bKashTrxRegex);
      if (!trxMatch) return;
      const trxId = trxMatch[1].toUpperCase();

      // Extract Date & Time
      const dateMatch = blockText.match(datePattern);
      const timeMatch =
        blockText.match(/(\d{2}:\d{2}:\d{2}\s*(?:AM|PM)?)/i) ||
        blockText.match(/(\d{2}:\d{2}\s*(?:AM|PM)?)/i);
      const datePart = dateMatch ? dateMatch[0] : '';
      const timePart = timeMatch ? timeMatch[0] : '';
      const timestamp = datePart && timePart ? `${datePart} ${timePart}` : datePart || timePart || '';

      // Extract senderMobile
      const mobileRegex = /(01[3-9]\d{8})/;
      const mobileMatch = blockText.match(mobileRegex);
      const senderMobile = mobileMatch ? mobileMatch[1] : undefined;

      // Extract Amount:
      let amountStr = '';
      const firstRow = block.rows[0];
      const keys = Object.keys(firstRow);
      const outKey = keys.find((k) => k.toLowerCase().includes('out'));
      const inKey = keys.find((k) => k.toLowerCase().includes('in'));
      const outVal = outKey ? (firstRow[outKey] || '').trim() : '';
      const inVal = inKey ? (firstRow[inKey] || '').trim() : '';

      if (outVal || inVal) {
        amountStr = inVal || outVal;
      } else {
        // Look strictly in the first line or two of the block
        const checkText = (block.lines[0] || '') + ' ' + (block.lines[1] || '');
        
        // Remove Charge/Fee and Balance pattern matches so they are never captured as transaction amount
        const cleanCheckText = checkText
          .replace(/(?:charge|fee|charge\/fee)\s*(?:Tk|৳)?\s*\d+(?:\.\d{2})?/gi, '')
          .replace(/(?:balance)\s*(?:Tk|৳)?\s*\d+(?:\.\d{2})?/gi, '');

        const decimals = cleanCheckText.match(/\b\d+(?:,\d{3})*\.\d{2}\b/g) ||
                         cleanCheckText.match(/\b\d+\.\d{2}\b/g);

        if (decimals && decimals.length > 0) {
          amountStr = decimals[0];
        } else {
          const simple = cleanCheckText.match(/(\d+(?:\.\d{2})?)/);
          if (simple) amountStr = simple[0];
        }
      }
      amountStr = amountStr.replace(/[৳Tk,\s]/gi, '');

      results.push(
        normalizeTransaction({
          rawTxnId: trxId,
          source: 'bkash',
          rawTimestamp: timestamp,
          rawAmount: amountStr,
          rowIndex: blockIdx,
          meta: {
            feeChargedPoisha: undefined,
            reference: blockText,
            senderMobile,
          },
        })
      );
    });

    console.log('[bKash Parser] Total Date blocks found:', dateBlocks.length);
    console.log('[bKash Parser] Total valid transactions parsed:', results.length);
    return results;
  }

  // 3. Fallback Regex Line Extractor (only if no custom mapping is defined)
  const hasCustomMapping = mapping && Object.keys(mapping).length > 0;
  if (!hasCustomMapping && rawRows.length > 0) {
    const regexResults = [];
    let lastValidDate = '';

    rawRows.forEach((row, index) => {
      const lineText = Object.values(row).join(' ');

      const bKashTrxRegex = /TRX\s*ID:\s*([A-Z0-9]{10})/i;
      const fallbackTrxRegex = /\b(?!\d{10})[A-Za-z0-9]{10}\b/;
      const trxMatch = lineText.match(bKashTrxRegex) || lineText.match(fallbackTrxRegex);
      if (!trxMatch) return;

      const trxId = (trxMatch[1] || trxMatch[0]).toUpperCase();

      const dateRegex = /(\d{2}[-/.]\d{2}[-/.]\d{2,4})/;
      const timeRegex = /(\d{2}:\d{2}(?::\d{2})?(?:\s*[AP]M)?)/i;
      const dateMatch = lineText.match(dateRegex);
      if (dateMatch) {
        lastValidDate = dateMatch[1];
      }
      const timeMatch = lineText.match(timeRegex);
      const timePart = timeMatch ? timeMatch[1] : '';
      const timestamp = lastValidDate && timePart ? `${lastValidDate} ${timePart}` : lastValidDate || timePart || '';

      const mobileRegex = /(01[3-9]\d{8})/;
      const mobileMatch = lineText.match(mobileRegex);
      const senderMobile = mobileMatch ? mobileMatch[1] : undefined;

      let amount = '';
      const tkAmountMatch = lineText.match(/(?:Tk|৳)\s*(\d+(?:,\d{3})*(?:\.\d{2})?)/i);
      if (tkAmountMatch) {
        amount = tkAmountMatch[1];
      } else {
        const matches = lineText.match(/\b\d+,\d{3}(?:\.\d{2})?\b|\b\d+(?:\.\d{2})\b/g);
        if (matches && matches.length > 0) {
          amount = matches[0];
        } else {
          const simpleMatch = lineText.match(/(\d+(?:\.\d{2})?)/);
          if (simpleMatch) amount = simpleMatch[1];
        }
      }
      amount = amount.replace(/[৳Tk,\s]/gi, '');

      regexResults.push(
        normalizeTransaction({
          rawTxnId: trxId,
          source: 'bkash',
          rawTimestamp: timestamp,
          rawAmount: amount,
          rowIndex: index,
          meta: {
            feeChargedPoisha: undefined,
            reference: lineText,
            senderMobile,
          },
        })
      );
    });

    if (regexResults.length > 0) {
      console.log('[bKash Adapter] Parsed Transactions Count:', regexResults.length);
      return regexResults;
    }
  }

  // 4. Customer App PDF columns mapping parser
  const isCustomerAppPdf =
    rawRows.length > 0 &&
    (Object.keys(rawRows[0]).some((k) => k.trim().toLowerCase() === 'date & time') ||
      rawRows.some((row) => Object.values(row).some((val) => /\b[A-Za-z0-9]{10}\b/i.test(String(val)))));

  if (isCustomerAppPdf) {
    const results = [];
    let lastValidDate = '';

    rawRows.forEach((row, index) => {
      const keys = Object.keys(row);
      const dateTimeKey = keys.find((k) => k.toLowerCase().includes('date & time')) || '';
      const detailsKey = keys.find((k) => k.toLowerCase().includes('transaction details')) || '';
      const outKey = keys.find((k) => k.toLowerCase().includes('out')) || '';
      const inKey = keys.find((k) => k.toLowerCase().includes('in')) || '';
      const typeKey = keys.find((k) => k.toLowerCase().includes('type')) || '';

      const rawDateTime = (row[dateTimeKey] || '').trim();
      const details = (row[detailsKey] || '').trim();
      const outVal = (row[outKey] || '').trim();
      const inVal = (row[inKey] || '').trim();
      const typeVal = typeKey ? (row[typeKey] || '').trim() : '';

      // Skip footer/header noise lines (e.g. page labels, print statements)
      const rowValues = Object.values(row).map((v) => String(v).toLowerCase());
      const isNoise = rowValues.some((v) => v.includes('page') || v.includes('generated on') || v.includes('statement period'));

      // Extract transaction ID
      const bKashTrxRegex = /TRX\s*ID:\s*([A-Z0-9]{10})/i;
      const fallbackTrxRegex = /\b(?!\d{10})[A-Za-z0-9]{10}\b/;
      const trxMatch = details.match(bKashTrxRegex) || details.match(fallbackTrxRegex);
      const trxId = trxMatch ? (trxMatch[1] || trxMatch[0]).toUpperCase() : '';

      if (!trxId) {
        return; // Safe skip header rows and page noises
      }

      // Extract Amount: read from In (or Out if In is empty) and clean currency details
      let amtStr = inVal || outVal;
      amtStr = amtStr.replace(/[৳Tk,\s]/gi, '');

      // Extract senderMobile
      const mobileMatch = (details + ' ' + typeVal).match(/(01[3-9]\d{8})/);
      const senderMobile = mobileMatch ? mobileMatch[1] : undefined;

      // Handle split date/time lines
      let timestamp = rawDateTime;
      const onlyTimeRegex = /^\d{1,2}:\d{2}:\d{2}\s*(AM|PM)?$/i;

      if (onlyTimeRegex.test(rawDateTime)) {
        if (lastValidDate) {
          timestamp = `${lastValidDate} ${rawDateTime}`;
        }
      } else {
        const datePartMatch = rawDateTime.match(/^(\d{1,2}[/-]\d{1,2}[/-]\d{2,4})/);
        if (datePartMatch) {
          lastValidDate = datePartMatch[1];
        }
      }

      results.push(
        normalizeTransaction({
          rawTxnId: trxId,
          source: 'bkash',
          rawTimestamp: timestamp,
          rawAmount: amtStr,
          rowIndex: index,
          meta: {
            feeChargedPoisha: undefined,
            reference: details,
            senderMobile,
          },
        })
      );
    });

    console.log('[bKash Adapter] Parsed Transactions Count:', results.length);
    return results;
  }

  // 5. Default merchant portal statement layout parsing
  const results = rawRows.map((row, index) =>
    normalizeTransaction({
      rawTxnId: row[mapping.trxId] ?? row['Transaction ID'] ?? row['TrxID'] ?? row['Trx ID'],
      source: 'bkash',
      rawTimestamp: row[mapping.timestamp] ?? row['Date'] ?? row['Date/Time'] ?? row['Transaction Date'],
      rawAmount: row[mapping.amount] ?? row['Amount'] ?? row['Credit'],
      rowIndex: index,
      meta: {
        feeChargedPoisha: row['Fee'] !== undefined ? toPoisha(row['Fee']) : undefined,
        reference: row['Reference'],
        senderMobile: mapping.senderMobile ? row[mapping.senderMobile] : undefined,
      },
    })
  );

  console.log('[bKash Adapter] Parsed Transactions Count:', results.length);
  return results;
}
