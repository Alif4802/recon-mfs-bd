import { parseFile as routedParseFile } from './fileRouter';

/**
 * parseFile
 * -------------------------------------------------------------------------
 * Unified client-side file ingestion parsing logic.
 * Delegated to fileRouter for conditional routing (e.g. Nagad PDF parsing).
 *
 * @param file The raw browser File object uploaded by the merchant.
 * @param password Optional password for encrypted PDFs.
 * @param provider Expected provider: 'bkash' | 'nagad' | 'rocket' | 'internal'
 */
export async function parseFile(
  file: File,
  password?: string,
  provider?: string
): Promise<Record<string, string>[]> {
  return routedParseFile(file, password, provider);
}

