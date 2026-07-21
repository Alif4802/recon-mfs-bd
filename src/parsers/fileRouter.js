import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { decodeStatementBuffer } from './encodingSniffer';
import { parsePdfStatement } from './adapters/pdfAdapter';
import { parseNagadPdfStatement } from './adapters/nagadPdfAdapter';

/**
 * parseFile
 * -------------------------------------------------------------------------
 * Client-side file routing and parsing wrapper. Routes Nagad PDFs to
 * the specialized nagadPdfAdapter and fallback/other formats to standard
 * parser logic.
 *
 * @param {File} file The raw uploaded browser File object
 * @param {string} [password] Optional password for encrypted PDFs
 * @param {string} [provider] Expected provider: 'bkash' | 'nagad' | 'rocket' | 'internal'
 * @returns {Promise<Record<string, string>[]>}
 */
export async function parseFile(file, password, provider) {
  const name = file.name.toLowerCase();

  // Route Nagad PDFs directly to the nagadPdfAdapter
  if (provider === 'nagad' && name.endsWith('.pdf')) {
    const buffer = await file.arrayBuffer();
    const { transactions, errors } = await parseNagadPdfStatement(buffer, password);
    if (errors && errors.length > 0 && transactions.length === 0) {
      throw new Error(errors.join(', '));
    }
    // Return formatted transaction rows for the nagadAdapter.js to consume:
    return transactions.map((t) => ({
      'Transaction Reference': t.trxId,
      'Date': t.date,
      'Amount': t.amount,
      'Type': t.type,
      'Charge': t.isFee ? t.amount : '0.00',
      'Counterparty': t.counterparty,
      'RawText': t.rawText,
    }));
  }

  // Fallback to standard PDF Parser
  if (name.endsWith('.pdf')) {
    const buffer = await file.arrayBuffer();
    return parsePdfStatement(buffer, password);
  }

  // Fallback to Excel Sheet Parser
  if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array', cellDates: false });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    return XLSX.utils.sheet_to_json(sheet, { defval: '' });
  }

  // Default to CSV parser
  const buffer = await file.arrayBuffer();
  const text = decodeStatementBuffer(buffer);
  const { data } = Papa.parse(text, { header: true, skipEmptyLines: true });
  return data;
}
