/**
 * fileHash.js
 * -------------------------------------------------------------------------
 * Hashes raw file bytes client-side (native Web Crypto — no extra dependency)
 * so re-dropping the same statement export twice can be caught and rejected
 * before it ever reaches the parser, instead of silently double-counting
 * every transaction in it.
 */
export async function hashFile(file) {
  const buffer = await file.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
