/**
 * encodingSniffer.js
 * -------------------------------------------------------------------------
 * Many local bank/MFS portal CSV exports are saved as Windows-1252 (a
 * legacy Excel default), not UTF-8. Assuming UTF-8 blindly breaks Bengali
 * merchant names/notes and the ৳ symbol into mojibake. This sniffs by
 * attempting a strict UTF-8 decode first and falling back on failure.
 *
 * @param {ArrayBuffer} buffer
 * @returns {string} decoded text
 */
export function decodeStatementBuffer(buffer) {
  try {
    // { fatal: true } makes TextDecoder throw on invalid UTF-8 byte sequences
    // instead of silently replacing them with the U+FFFD replacement character.
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder('windows-1252').decode(buffer);
  }
}
