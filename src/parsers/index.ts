import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { decodeStatementBuffer } from './encodingSniffer';
import { parsePdfStatement } from './adapters/pdfAdapter';

/**
 * parseFile
 * -------------------------------------------------------------------------
 * Unified client-side file ingestion parsing logic.
 * Detects the file format (.csv, .xlsx, .xls, .pdf) by extension, parses the file
 * asynchronously without backend dependencies, and returns standard key-value row arrays.
 *
 * @param file The raw browser File object uploaded by the merchant.
 */
export async function parseFile(file: File, password?: string): Promise<Record<string, string>[]> {
  const name = file.name.toLowerCase();

  if (name.endsWith('.pdf')) {
    const buffer = await file.arrayBuffer();
    return parsePdfStatement(buffer, password);
  }

  if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array', cellDates: false });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    return XLSX.utils.sheet_to_json(sheet, { defval: '' }) as Record<string, string>[];
  }

  // Default to CSV / Text statement
  const buffer = await file.arrayBuffer();
  const text = decodeStatementBuffer(buffer);
  const { data } = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: true });
  return data;
}
