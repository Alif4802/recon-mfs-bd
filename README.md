# Reconciliation Ledger — MFS Merchant Reconciliation Dashboard

Client-side bKash/Nagad payout reconciliation for Bangladeshi SME & F-Commerce
merchants. No backend, no database — statement data never leaves the browser
tab it's opened in.

This repo is the implementation scaffold for **Blueprint v1.0**
(`MFS-Reconciliation-Dashboard-Blueprint-v1.md`) — read that first if you're
picking this project back up, it has the full product spec, anomaly
taxonomy, and performance rationale behind every architectural decision made
here.

## Getting started

```bash
npm install
npm run dev       # starts Vite on http://localhost:5173
npm test          # runs the engine unit tests (Vitest)
npm run build     # production build to dist/
```

> This scaffold was generated without network access, so dependencies have
> not been installed or version-locked yet. Run `npm install` once, then
> `npm run dev` — if anything in `package.json` needs a version bump, this is
> the point you'll find out.

## What's implemented vs. stubbed

**Implemented and unit-tested:**
- `src/engine/` — matching algorithm, fee model, full anomaly taxonomy
- `src/parsers/` — bKash/Nagad/internal-log adapters, provider auto-detection,
  encoding sniffing
- `src/stores/` — all five Zustand slices
- `src/workers/reconciliation.worker.js` + `useReconciliationWorker` — the
  off-main-thread orchestration
- Full component tree, wired to real state (drop a bKash file, a Nagad file,
  and an order log — it reconciles automatically)

**Known gaps, worth tackling next:**
- `parsers/adapters/*` column-name mappings are a best-effort starting point,
  **not verified against real exported statements** — see the comment at the
  top of `bkashAdapter.js` and `nagadAdapter.js`. Grab a real statement export
  from your own merchant portal and adjust the column keys first.
- `nagadAdapter`'s TxnID shape regex is a placeholder — same story, verify
  against real samples before trusting `MALFORMED_TXNID` flags on Nagad data.
- CSV export (`MatrixToolbar`'s `onExport`) is stubbed to `console.info` —
  needs a small `utils/exportCsv.js` (Blob + `<a download>`, no library
  required).
- No column-mapping UI yet for the internal order log — right now it expects
  merchant order exports to already use the column names in
  `internalLogAdapter.js`.

## Project structure

See §7 of the blueprint for the full annotated directory tree and the
reasoning behind the `engine/` vs `stores/` vs `parsers/` split.
