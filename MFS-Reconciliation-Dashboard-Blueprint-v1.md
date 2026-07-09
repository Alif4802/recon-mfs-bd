# Unified MFS Merchant Reconciliation Dashboard
### Product Specification & System Architecture Blueprint — v1.0

| | |
|---|---|
| **Project Codename** | `recon-mfs-bd` |
| **Target Users** | Bangladeshi SME & F-Commerce merchants (bKash / Nagad payout reconciliation) |
| **Stack** | Vite + React 18 + Tailwind CSS + Zustand |
| **Infra Model** | 100% client-side — Zero Backend, Zero Database, Zero Network Persistence |
| **Document Status** | v1.0 — Pre-implementation architecture freeze |

---

## 1. Problem Statement (Why This Exists)

Bangladeshi F-Commerce runs on a fragile stack: a Facebook Page for the storefront, a spreadsheet or basic order-log tool for order tracking, and **bKash Merchant / Personal accounts or Nagad** for collecting payment. None of these systems talk to each other.

Every evening (or every week, for less disciplined shops), an owner or a hired "accounts" person manually opens the MFS statement PDF/CSV next to the order log and eyeballs which `TrxID` matches which order. This breaks down at scale because:

- **Cash-out fee leakage is invisible.** A merchant sees ৳980 land in their account for a ৳1,000 order and doesn't immediately register that ~2% evaporated into MFS charges — across thousands of orders/month this materially erodes margin, and nobody is charting it.
- **Fraud vectors are specific to this ecosystem.** Buyers screenshot fake "payment confirmed" SMS, submit a bogus or already-used `TrxID` at checkout, or send a partial amount hoping the seller ships anyway. Manual matching catches maybe half of these before the product has already left the shop.
- **Unsettled/orphaned transactions pile up silently.** Orders marked "paid" in the internal log with no corresponding MFS payout (or vice versa — money received with no matching order) rot for weeks because nobody has a systematic sweep for them.
- **Every merchant does this differently in Excel**, with formulas that break the moment column order changes in a statement export.

This project targets that exact reconciliation gap — not payment processing, not a new MFS gateway, just **the missing verification layer** between "what my shop thinks it sold" and "what actually landed in my wallet, net of fees."

---

## 2. Scope Definition (v1.0)

### In Scope
- Client-side ingestion of bKash & Nagad statement exports (CSV/XLSX)
- Client-side ingestion of an internal order log (CSV/XLSX, merchant-authored schema)
- Deterministic `TxnID`-based cross-matching engine
- Configurable cash-out/MDR fee modeling (1.5%–1.85% band, per-provider, per-tier)
- Anomaly detection & flagging (see §5.2)
- Interactive analytics panel (fee leakage, net margin, reconciliation health)
- Exportable reconciliation report (CSV, and optionally print-to-PDF via browser)
- Fully responsive single-page dashboard (desktop accountant view + mobile F-Commerce seller view)

### Explicitly Out of Scope (v1.0)
- Any server, API, or hosted database — **this is a hard architectural constraint, not a placeholder**
- Direct bKash/Nagad API integration or automated statement fetching (merchant exports files manually — this is what preserves the zero-backend guarantee and avoids handling live credentials)
- Multi-user accounts, auth, or roles
- Rocket, Upay, and bank-based reconciliation (planned for v1.1, see §13)
- Persistent cross-session storage by default (session is memory-only unless the user explicitly opts into local encrypted snapshotting — see §12)

---

## 3. Primary Personas

| Persona | Context | Device Reality | Primary Need |
|---|---|---|---|
| **The Bookkeeper/Accountant** | Hired part-time or in-house at a growing SME, does reconciliation as a weekly ritual | Mid-range Windows laptop, keyboard-driven, multiple browser tabs open | Dense tabular view, fast filtering, exportable proof for the owner |
| **The Solo F-Commerce Seller** | Runs a Facebook Page shop alone, does everything on her phone between customer replies | Mid-range Android device, one hand, patchy connectivity | Fast glance at "did I get shortchanged today," simple visual flags, no jargon |

---

## 4. End-to-End User Flow

```
┌──────────────┐     ┌──────────────┐     ┌───────────────┐     ┌────────────────┐     ┌──────────────┐
│ 1. Ingest     │ →  │ 2. Normalize  │ →  │ 3. Match &     │ →  │ 4. Review &    │ →  │ 5. Export /   │
│ Drop bKash/   │     │ Parse rows,   │     │    Flag        │     │    Triage      │     │    Archive    │
│ Nagad + Order │     │ detect        │     │ Hash-index by  │     │ Sort/filter    │     │ Download CSV  │
│ Log files     │     │ provider      │     │ TxnID, apply   │     │ grid by flag   │     │ report, or    │
│               │     │ schema,       │     │ fee model,     │     │ severity,      │     │ print-to-PDF  │
│               │     │ coerce types  │     │ compute deltas │     │ manually       │     │ summary       │
│               │     │               │     │                │     │ resolve edge   │     │                │
│               │     │               │     │                │     │ cases          │     │                │
└──────────────┘     └──────────────┘     └───────────────┘     └────────────────┘     └──────────────┘
        │                                                                                        │
        └──────────────────────── all state lives in browser memory only ─────────────────────────┘
```

Nothing in this pipeline ever leaves the tab. Closing/refreshing the browser without exporting means the session is gone — this is a **feature**, framed clearly to the merchant in the UI empty-state copy, not a bug to apologize for.

---

## 5. Functional Requirements

### 5.1 Ingestion Module

**Accepted inputs (3 file "lanes"):**

| Lane | Source | Typical Raw Columns (pre-normalization) |
|---|---|---|
| bKash Statement | bKash Merchant/PRA portal export (CSV/XLSX) | Date/Time, `TrxID`, Transaction Type (Payment/Cash In/Send Money), Amount, Fee, Balance |
| Nagad Statement | Nagad Merchant portal export (CSV/XLSX) | Date/Time, Transaction Reference, Type, Amount, Charge, Closing Balance |
| Internal Order Log | Merchant-authored (Excel/Sheets export) | Order ID, Customer Phone (last 4 digits), Expected Amount, Order Date, Fulfillment Status, Buyer-Provided TxnID (if manually recorded) |

**Design decisions:**

- **Adapter/Strategy pattern per provider.** bKash and Nagad exports don't share a column schema, and either can change column order/casing between app updates. Each provider gets its own `StatementAdapter` that maps raw columns → one **normalized internal `Transaction` shape** (see §11). Adding Rocket later means writing one new adapter, not touching the reconciliation core.
- **Header-sniffing auto-detection.** On drop, inspect the header row against known column-signature sets per provider and auto-select the correct adapter; fall back to a manual "Which file is this?" picker if confidence is low.
- **Encoding guardrails.** Many local bank/MFS exports arrive as Windows-1252/Latin-1 rather than UTF-8 (breaks Bengali merchant names/notes fields) — the ingestion layer must sniff and transcode, not assume UTF-8.
- **Multi-file, multi-month support.** Drag in several monthly statement exports at once; they get concatenated into one working dataset before matching begins.
- **Duplicate-file guard.** Hash the raw file content client-side (e.g., a fast non-cryptographic hash) before parsing so re-dropping the same statement twice doesn't double-count transactions.
- **Validation surface, not silent failure.** If required columns are missing or a row fails type coercion (bad date, non-numeric amount), surface it as a row-level ingestion warning rather than either crashing or silently dropping the row.

### 5.2 Reconciliation Core (The Matching Engine)

**Step 1 — Normalization.** Every ingested row (from either MFS statement or the order log) is coerced into one shared `Transaction` interface: trimmed/upper-cased `TxnID`, ISO-normalized timestamp, numeric amount in poisha (integer paisa units, never floating point BDT, to avoid rounding drift), and a `source` tag (`bkash` | `nagad` | `internal`).

**Step 2 — Indexing, not nested loops.** The naive approach — looping the order log against the MFS statement for every row — is O(n×m) and is exactly what will choke a 5,000-row dataset on a budget Android browser. Instead:
- Build a `Map<TxnID, PayoutRecord>` from the MFS statement(s) once, in a single pass — O(n).
- Stream the order log once against that map for O(1) lookups per row — overall O(n+m) instead of O(n×m).

**Step 3 — Fee-adjusted amount verification.** For each matched pair, compute:
```
expectedNet = grossOrderAmount − (grossOrderAmount × applicableFeeRate)
delta       = |expectedNet − actualSettledAmount|
```
`applicableFeeRate` is not hardcoded — it's a merchant-configurable value per provider (defaulting to the 1.5%–1.85% band the user already specified), because negotiated merchant rates vary by account tier and volume. A small tolerance window (e.g., ±1–2 BDT) absorbs legitimate rounding, anything beyond that tolerance is flagged.

**Step 4 — Anomaly taxonomy.** Every row exits the engine tagged with exactly one primary status:

| Flag | Meaning | Trigger Condition |
|---|---|---|
| `MATCHED` | Clean reconciliation | TxnID found both sides, delta within tolerance |
| `AMOUNT_MISMATCH` | Wrong amount settled | TxnID matched, delta exceeds tolerance |
| `FEE_DRIFT` | Fee rate doesn't match configured tier | Implied fee % from actual settlement deviates from configured rate beyond a small epsilon |
| `PARTIAL_SETTLEMENT` | Buyer/MFS sent less than expected, but a real (non-zero) partial amount landed | Actual settled amount is meaningfully less than expected, but > 0 |
| `ORPHAN_PAYOUT` | Money received, no matching order | TxnID exists in MFS statement, absent from order log |
| `ORPHAN_ORDER` (Unsettled) | Order marked paid internally, no matching payout | TxnID exists in order log, absent from MFS statement — this is the "did I actually get paid?" case |
| `MALFORMED_TXNID` | Suspicious/forged reference | Buyer-provided TxnID fails the known provider pattern (bKash TrxIDs are documented as 10-character alphanumeric strings; Nagad reference formats are validated similarly) before a match is even attempted |
| `DUPLICATE_TXNID` | Same reference used twice | Same TxnID appears more than once within the same statement — a common resubmission/fraud pattern |
| `STALE_UNSETTLED` | Aging unresolved order | `ORPHAN_ORDER` older than a configurable threshold (e.g., 3 days) — escalated visually so it doesn't get lost |

This taxonomy is a flat enum by design — one primary status per row keeps the grid scannable. Secondary detail (e.g., the exact delta amount, the implied fee %) lives in the row's expandable detail, not in the status itself.

### 5.3 Live Analytics Panel

KPI summary layer, computed as derived/memoized values off the reconciled dataset (never separately re-fetched or re-computed from scratch on every render — see §9):

- **Gross Sales** (sum of internal order log expected amounts)
- **Net Settled** (sum of actual MFS payouts received)
- **Total Fee Leakage** (Gross − Net, isolated from actual anomalies — i.e., "expected cost of doing business" vs. "money lost to problems")
- **Reconciliation Health %** (`MATCHED` rows ÷ total rows)
- **Open Anomaly Count** (grouped by the taxonomy above)

Chart set:
- **Fee Leakage Over Time** — area/line chart, day-by-day or week-by-week fee drag, so a merchant can see if their negotiated rate tier is actually being honored
- **Net Margin by Provider** — bKash vs. Nagad side-by-side, since fee bands differ
- **Anomaly Breakdown** — donut chart by flag type, this is the "where do I focus my next 10 minutes" view

---

## 6. UI/UX Component Architecture

### 6.1 Layout Strategy

Single page, no routing needed for v1. Desktop-first information density that **gracefully re-flows**, not two separate codebases:

- **Desktop (≥1024px):** 3-zone layout — Ingestion sidebar (collapsible after upload) | Reconciliation Matrix Grid (main, side-by-side row comparison) | Analytics rail (right, or below matrix on shorter viewports)
- **Tablet (640–1023px):** Ingestion collapses into a top drawer; matrix becomes the primary focus with analytics accessible via a tab, not a permanent rail
- **Mobile (<640px):** The side-by-side grid pattern (Order | Payout | Delta as adjacent columns) does not survive on a narrow screen — the Reconciliation Matrix **transforms into a stacked card list**, one card per transaction, with the same information reflowed vertically (Order details on top, Payout details below, delta/flag as a colored badge). This is a deliberate responsive *pattern change*, not just a squeeze.

### 6.2 Component Tree

```
<App>
├── <AppShell>                          // header, privacy notice, theme toggle
│
├── <IngestionPanel>
│   ├── <DropZone provider="bkash" />
│   ├── <DropZone provider="nagad" />
│   ├── <DropZone provider="internal" />
│   ├── <IngestionSummaryStrip />       // "3 files loaded, 4,812 rows parsed"
│   └── <ParsingWarningsList />         // row-level ingestion issues, dismissible
│
├── <FinancialSummaryHighlightCard>     // KPI strip: Gross / Net / Leakage / Health%
│   ├── <KPIStat label="Gross Sales" />
│   ├── <KPIStat label="Net Settled" />
│   ├── <KPIStat label="Fee Leakage" />
│   └── <KPIStat label="Reconciliation Health %" />
│
├── <ReconciliationWorkspace>
│   ├── <MatrixToolbar>
│   │   ├── <FlagFilterChips />         // filter by anomaly type
│   │   ├── <SearchByTxnID />
│   │   └── <ExportButton />
│   │
│   ├── <ReconciliationMatrixGrid>      // desktop/tablet: virtualized table
│   │   └── <MatrixRow                 // one per transaction
│   │         orderCell
│   │         payoutCell
│   │         deltaCell
│   │         flagBadge />
│   │
│   └── <ReconciliationCardList>        // mobile: virtualized card list, same data
│       └── <TransactionCard />
│
├── <AnalyticsPanel>
│   ├── <FeeLeakageTrendChart />
│   ├── <NetMarginByProviderChart />
│   └── <AnomalyBreakdownDonut />
│
└── <EmptyStateNotice>                  // shown pre-ingestion; states the zero-persistence model explicitly
```

### 6.3 Row Highlight Legend (Matrix Grid)

| Color | Status |
|---|---|
| Neutral/Green | `MATCHED` |
| Amber | `PARTIAL_SETTLEMENT`, `FEE_DRIFT` |
| Red | `AMOUNT_MISMATCH`, `MALFORMED_TXNID`, `DUPLICATE_TXNID` |
| Gray (dashed border) | `ORPHAN_PAYOUT`, `ORPHAN_ORDER` — pending, not yet failed |
| Red + pulsing badge | `STALE_UNSETTLED` — needs attention now |

---

## 7. Directory / Boilerplate Structure

```
recon-mfs-bd/
├── public/
├── src/
│   ├── main.jsx
│   ├── App.jsx
│   │
│   ├── layout/                        # shell, responsive containers
│   │   ├── AppShell.jsx
│   │   ├── ReconciliationWorkspace.jsx
│   │   └── responsive/
│   │       ├── MatrixGrid.jsx         # desktop/tablet variant
│   │       └── CardList.jsx           # mobile variant
│   │
│   ├── components/
│   │   ├── ingestion/
│   │   │   ├── DropZone.jsx
│   │   │   ├── IngestionSummaryStrip.jsx
│   │   │   └── ParsingWarningsList.jsx
│   │   ├── matrix/
│   │   │   ├── MatrixRow.jsx
│   │   │   ├── MatrixToolbar.jsx
│   │   │   ├── FlagFilterChips.jsx
│   │   │   └── FlagBadge.jsx
│   │   ├── summary/
│   │   │   └── FinancialSummaryHighlightCard.jsx
│   │   └── analytics/
│   │       ├── FeeLeakageTrendChart.jsx
│   │       ├── NetMarginByProviderChart.jsx
│   │       └── AnomalyBreakdownDonut.jsx
│   │
│   ├── stores/                        # Zustand slices (see §9)
│   │   ├── index.js                   # composed store
│   │   ├── ingestionSlice.js
│   │   ├── transactionSlice.js
│   │   ├── reconciliationSlice.js
│   │   ├── settingsSlice.js            # fee-tier config, thresholds
│   │   └── uiSlice.js                  # active filters, view mode
│   │
│   ├── parsers/                       # statement adapters (Strategy pattern)
│   │   ├── adapters/
│   │   │   ├── bkashAdapter.js
│   │   │   ├── nagadAdapter.js
│   │   │   └── internalLogAdapter.js
│   │   ├── detectProvider.js          # header-sniffing auto-detect
│   │   ├── normalizeTransaction.js    # raw row → Transaction shape
│   │   └── encodingSniffer.js
│   │
│   ├── engine/                        # the "mathematical engine" — pure functions, no React
│   │   ├── indexByTxnId.js
│   │   ├── matchTransactions.js
│   │   ├── feeModel.js                # applicable fee-rate resolution
│   │   ├── anomalyRules/
│   │   │   ├── amountMismatch.js
│   │   │   ├── feeDrift.js
│   │   │   ├── orphanDetection.js
│   │   │   ├── duplicateTxnId.js
│   │   │   └── malformedTxnId.js       # provider TxnID pattern validators
│   │   └── deriveAnalytics.js         # KPI + chart-ready aggregates
│   │
│   ├── workers/
│   │   └── reconciliation.worker.js   # offloads matchTransactions + deriveAnalytics
│   │
│   ├── hooks/
│   │   ├── useReconciliationWorker.js
│   │   ├── useVirtualizedRows.js
│   │   └── useResponsiveView.js       # picks Matrix vs. CardList
│   │
│   └── utils/
│       ├── currency.js                # poisha-safe arithmetic helpers
│       ├── dateNormalize.js
│       └── fileHash.js
│
├── index.html
├── tailwind.config.js
├── vite.config.js
└── package.json
```

**Why `engine/` is separate from `stores/`:** the matching algorithm, fee math, and anomaly rules are pure, framework-agnostic functions. They take data in, return data out. This is what makes them (a) unit-testable without mounting React, and (b) directly transplantable into a Web Worker with zero rewrite (§10).

---

## 8. Tech Stack & Library Recommendations

| Concern | Recommendation | Why |
|---|---|---|
| Build tool | **Vite** | Given | 
| UI | **React 18** | Given |
| Styling | **Tailwind CSS** | Given — utility classes also keep the Matrix/Card responsive variants lean |
| State | **Zustand** | Given — see §9 for slice architecture |
| CSV Parsing | **PapaParse** | Streaming-capable, handles malformed rows gracefully, tree-shakeable |
| Excel Parsing | **SheetJS (xlsx)** | Handles both `.xlsx` and legacy `.xls` exports merchants may still have |
| Table Rendering | **TanStack Table** (headless) + **TanStack Virtual** for row virtualization | Headless = you control every DOM node for the highlight/flag styling; virtualization is *the* answer to rendering 5,000 rows without destroying scroll performance |
| Charts | **Recharts** or **visx** | Both tree-shake reasonably; Recharts is faster to ship for standard bar/line/donut, visx if you want more custom control later |
| Worker Communication | **Comlink** | Removes the boilerplate of manual `postMessage`/`onmessage` wiring around the reconciliation worker |
| Icons | **lucide-react** | Tree-shakeable, matches Tailwind aesthetic conventions |
| Testing | **Vitest** + **React Testing Library** | Vitest shares Vite's config/transform pipeline, near-zero extra setup |

**Deliberately avoided:** any heavyweight enterprise data-grid (e.g., full AG Grid Enterprise) for v1 — TanStack Table + Virtual gives you 90% of the capability at a fraction of the bundle cost, and it's fully tree-shakeable, which matters on the mobile Android target.

---

## 9. State Management Architecture (Zustand)

### 9.1 Slice Decomposition

A single monolithic store is the fastest way to cause unnecessary re-renders once you have thousands of rows. Split into cooperating slices, composed at the top level:

- **`ingestionSlice`** — raw file metadata, parsing progress, warnings. Changes frequently during upload, irrelevant to the matrix once ingestion is done.
- **`transactionSlice`** — the normalized raw dataset (order log + payout records) as `Map`-backed structures, not plain arrays, for O(1) lookups.
- **`reconciliationSlice`** — the *output* of the matching engine: reconciled rows + anomaly flags + derived analytics. This is what the Matrix and Analytics panel actually subscribe to.
- **`settingsSlice`** — merchant-configurable fee tiers, tolerance thresholds, stale-order day count. Rarely changes, but read by the engine on every recompute.
- **`uiSlice`** — active filters, selected flag chips, view mode (matrix vs. card), search query. Purely presentational state, isolated so a filter change never triggers a re-parse or re-match.

### 9.2 Why This Split Matters for Performance

- Components must use **narrow, shallow-equality selectors** (`useStore(s => s.reconciliationSlice.rows, shallow)`) — never subscribe to the whole store. A component reading only `uiSlice.viewMode` should never re-render when `transactionSlice` mutates during ingestion.
- **Derived data is computed once, downstream, not duplicated across slices.** KPI totals and chart-ready aggregates are produced by `engine/deriveAnalytics.js` off `reconciliationSlice`, memoized, and only recomputed when the underlying reconciled dataset actually changes — not on every UI-only state change like a filter chip toggle.
- **The raw, large-N dataset itself does not live inside reactive React state as a plain array.** Keeping 5,000+ objects in a naive array inside state that's spread/cloned on every update (`[...rows, newRow]`) is the single most common way this kind of app becomes unusable on a budget Android device. Instead, the engine operates on `Map`s outside the render cycle, and only the **current visible window** (post-filter, post-virtualization) is what components actually touch reactively.

---

## 10. Performance Engineering for 5,000-Row Datasets on Low-Spec Devices

This is the section that separates a portfolio piece that *looks* like a dashboard from one that demonstrates real front-end engineering judgment. Concretely:

1. **Move the matching computation off the main thread.** `matchTransactions`, `feeModel`, and `deriveAnalytics` run identically whether called directly or inside a Web Worker (because `engine/` has zero DOM/React dependency — see §7). On file drop or settings change, dispatch the job to `reconciliation.worker.js` via Comlink, show a lightweight progress/skeleton state, and let the main thread stay free to paint and respond to scroll/touch input the whole time. This is the single biggest win for a mid-range Android phone, where a synchronous 5,000-row nested computation on the main thread is exactly what produces the dreaded "page unresponsive" browser warning.

2. **Virtualize the grid, don't paginate it away.** TanStack Virtual renders only the ~20–40 DOM rows currently in the viewport regardless of whether the dataset is 50 rows or 5,000. Pagination is a worse UX for an accountant who wants to Ctrl+F scan visually; virtualization gives the *feel* of a single scrollable list at native-list-like DOM cost.

3. **Stream/chunk the ingestion parse itself.** PapaParse's streaming mode (or manual chunking for XLSX via SheetJS) parses in batches with `requestIdleCallback`/`setTimeout(0, ...)` yields between chunks, so a 5,000-row Excel file doesn't block the thread for a multi-second unbroken stretch — the progress bar actually moves, and the tab doesn't appear frozen.

4. **Avoid full-array cloning in the hot path.** Every `[...array, x]` or `array.map()` over the full dataset on every keystroke of a search box is a performance tax that compounds with row count. Filtering/searching operates on **indices or a pre-built search index**, not by re-deriving from the full raw dataset each time; text input is debounced (~150–250ms) before triggering any recompute.

5. **Memoize row components aggressively.** `MatrixRow`/`TransactionCard` are wrapped in `React.memo` with a stable, content-derived key (the `TxnID`, not array index) so that virtualization scroll events don't cause the entire visible window to re-render on every frame.

6. **Code-split the Analytics tab.** Chart libraries are not part of the initial bundle — `AnalyticsPanel` and its chart dependencies load via `React.lazy`/dynamic `import()` only when the merchant actually opens that tab, keeping the initial ingestion-screen bundle lean for a first paint on a throttled mobile connection.

7. **Set and respect a bundle budget.** A reasonable v1 target: initial gzipped JS under ~200–250KB before any chart library loads. This is a concrete, measurable engineering constraint worth stating explicitly in the README — it's exactly the kind of detail a senior interviewer will probe.

---

## 11. Data Model Sketch (Structural — Not Implementation)

```
Transaction (normalized, shared shape for both order-log and payout records)
├── txnId: string              // uppercase-normalized
├── source: 'bkash' | 'nagad' | 'internal'
├── timestamp: string (ISO)
├── amountPoisha: integer      // never float BDT — avoids rounding drift
├── rawRowRef: number          // index back into original file, for debugging/export
└── meta: { customerPhoneLast4?, orderRef?, feeChargedPoisha? }

ReconciledRow
├── txnId: string
├── order: Transaction | null
├── payout: Transaction | null
├── expectedNetPoisha: integer
├── deltaPoisha: integer
├── impliedFeeRate: number
├── flag: AnomalyFlag           // enum from §5.2 taxonomy
└── flaggedAt: string (ISO)

AnalyticsSnapshot (derived, memoized)
├── grossSalesPoisha, netSettledPoisha, feeLeakagePoisha
├── reconciliationHealthPct
├── anomalyCountsByFlag: Record<AnomalyFlag, number>
└── feeLeakageTrend: { period, leakagePoisha }[]
```

---

## 12. Security & Privacy Model

- **No network calls carry merchant financial data — ever.** The only acceptable network requests in the entire app are static asset/CDN loads (fonts, icons) that carry zero user data; full self-hosting of those assets is a reasonable hardening step if you want a genuinely zero-external-request build.
- **Memory-only by default.** All parsed transaction data lives in the JS heap via Zustand. A page refresh wipes it. This is stated plainly in the empty-state UI, framed as a privacy guarantee ("your statement data never leaves this tab, and disappears when you close it") rather than left implicit.
- **Optional, explicit local persistence (stretch, opt-in only).** If session continuity across refreshes is worth adding later, it should be an explicit opt-in toggle that encrypts the snapshot client-side (Web Crypto `AES-GCM`) before writing to `IndexedDB` — still zero backend, still zero server-side database, but honest about the fact that *browser storage* and *zero database* are not contradictory as long as it's transparent and optional.
- **Positioning note:** this architecture is a genuine differentiator to highlight to a Bangladeshi merchant audience specifically — SME owners are often (rightly) wary of uploading real transaction/sales data to yet another third-party SaaS dashboard. "Your data never leaves your browser" is not just a technical footnote, it's the product's core trust pitch.

---

## 13. Roadmap

| Version | Additions |
|---|---|
| **v1.0 (MVP)** | bKash + Nagad ingestion, core matching engine, anomaly taxonomy, analytics panel, CSV export, responsive Matrix/Card views |
| **v1.1** | Rocket & Upay adapters; Bengali/English i18n toggle; dark mode; saved fee-tier presets per merchant; multi-month merge/dedupe UI |
| **v2.0 (stretch)** | Installable PWA (offline-first, add-to-homescreen for the mobile persona); user-authorable custom anomaly rules via a lightweight rules-builder UI (no code); shareable encrypted export file so a merchant can hand an accountant a single file that only they can decrypt/re-open — still zero backend, just user-controlled file exchange |

---

## 14. Portfolio Positioning Notes

For a CGPA-screening-bypass portfolio piece, the README should foreground exactly the parts of this blueprint that a generic CRUD-app clone can't claim:

- **Deliberate zero-backend architecture** as a privacy-driven product decision, not a limitation — this signals product thinking, not just coding ability.
- **The Web Worker + virtualization performance story** for 5,000-row datasets on low-spec Android — this is the single most interview-worthy technical detail in the whole project, because it's concrete, measurable, and demonstrates you understand *why* naive React state patterns fail at scale, not just that you can use `useState`.
- **The adapter/strategy pattern for statement parsing** — shows you designed for extensibility (new MFS provider = new adapter, zero core changes) rather than hardcoding two `if` branches.
- **Domain depth** — correctly modeling real BD MFS fee structures, TxnID formats, and fraud patterns signals you actually understood the problem space instead of building a generic "upload two CSVs and diff them" toy.

---

*End of Blueprint v1.0 — ready for repository scaffolding.*
