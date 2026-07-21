/**
 * sanitizer.js
 * -------------------------------------------------------------------------
 * Utility to sanitize text fields to prevent CSV Injection (also known as
 * Excel Formula Injection). Strips leading formula characters (=, +, -, @)
 * from text fields.
 */

/**
 * Sanitizes a string field by stripping leading Excel formula injection characters.
 *
 * @param {any} val - The input value to sanitize
 * @returns {string} The sanitized string
 */
export function sanitize(val) {
  if (val === null || val === undefined) {
    return '';
  }
  let str = String(val).trim();
  
  // Recursively strip leading characters that can cause formula injection
  const injectionChars = ['=', '+', '-', '@'];
  while (str && injectionChars.includes(str[0])) {
    str = str.slice(1).trim();
  }
  
  return str;
}
