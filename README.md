# Bimafy Marine Insurance Premium Calculator

A local, no-server-needed calculator for pricing Marine insurance policies under the
**Bangladesh Marine Tariff (effective 13.01.2020, IDRA)**. Covers Import (Waterborne /
Landborne / Airborne), Export, Jute & Jute Goods, Tea, Domestic Inland Transit (Rail/Road
and Waterborne), Bullion/Specie/Securities/Jewellery, Shut-Out Cargo, and Inland Vessel
Hull — the whole tariff, not just cargo import.

## How to run it

Just double-click **`index.html`**. No install, no server, no internet connection needed.
(The tariff data is loaded as a `<script>` tag rather than fetched, specifically so this
works from a plain double-click without hitting browser CORS restrictions on local files.)

## Files

| File | Purpose |
|---|---|
| `index.html` | Page structure / the calculator form |
| `style.css` | Styling |
| `app.js` | The calculation engine + all UI wiring |
| `data/tariff-data.js` | **The tariff data**, as a JS object (`TARIFF_DATA`) — this is what the app actually loads |
| `data/tariff-data.json` | The same data as pure JSON, for reference or editing in any JSON-aware tool/spreadsheet importer. **Not loaded by the app** — if you edit the tariff, edit `tariff-data.js` (keep both in sync, or regenerate the `.json` from it) |

## Downloading a quotation

Once a premium is calculated, two buttons appear under "Total Payable":

- **🖨 Print / Save Quotation as PDF** — opens a Bimafy-branded, print-ready quotation
  (assured name, cover selected, premium breakdown, required documents, signature lines)
  and triggers your browser's print dialog. Choose **"Microsoft Print to PDF"** (or "Save
  as PDF") as the printer to get a real PDF file.
- **⬇ Download Quotation (.html)** — saves the same document as a standalone `.html` file
  instead, for when pop-ups are blocked or you'd rather email/archive it as-is (it still
  opens print-ready if you open it later).

The optional **"Quotation details"** panel at the top of the form (Assured/Client name,
Shipment description, Prepared by) feeds into the quotation header — it doesn't affect the
premium calculation itself. A quotation reference number and a 15-day validity date are
generated automatically.

## Finding a commodity fast

The "Commodity / item" field (5) is a type-to-search box, not a plain dropdown — click it to
see the full scrollable list, or start typing to filter (e.g. "cement", "frozen") across the
current schedule's items. Arrow keys + Enter work too.

## Converting a foreign-currency invoice value

Under "Sum Insured" there's a link to the Bangladesh Bank exchange-rate page, opened in a new
tab, so you can look up today's rate without leaving the calculator. This is a link, not an
integration — Bangladesh Bank doesn't publish a free machine-readable rate feed, so pulling
rates in automatically would mean either scraping their site (fragile, breaks silently) or a
paid FX-data subscription. A link costs nothing and never goes stale.

## Proforma invoice upload

The "Proforma invoice" panel (above Sum Insured) lets you pick a PDF or image and view it
inline while you fill in the calculator — nothing is uploaded anywhere, the file only ever
exists as a local object URL in your own browser tab.

It does **not** auto-read the invoice total for you. That's a deliberate low-cost choice:
- A real invoice-reading feature needs either (a) a free client-side OCR library (e.g.
  Tesseract.js), which is workable but frequently misreads which number is *the* total on a
  freeform invoice layout — you'd still have to double-check every figure it picks, or
  (b) a paid AI/OCR API call, which is accurate but means an ongoing per-document cost, a
  live internet connection, and (since this tool has no backend) exposing an API key in the
  browser — not appropriate for a locally-run tool.
- View-and-manually-enter has neither cost.

If accuracy becomes worth the tradeoff later, Tesseract.js is the natural next step and can
be added without changing anything else here — ask and it can be wired in as an opt-in
"try to read the total" button that still leaves the figure editable.

## Stamp Duty

Two modes, chosen under "Stamp Duty & VAT":

- **Stamp Act 1899 slab (default)** — Tk.20 for a policy value (Sum Insured) up to
  Tk.1,00,000, plus Tk.10 for every additional Tk.1,00,000 or part thereof. This is computed
  automatically from Sum Insured; see `generalRules.stampDuty.slab` in the data file. This
  figure was supplied by Bimafy and independently corroborated by web search against the
  current official Schedule I of the Stamp Act (as last amended by the Finance Act 2022) —
  the primary government PDF itself could not be directly fetched to quote verbatim (the
  bdlaws.minlaw.gov.bd domain refused the fetch), so treat this as *well-corroborated*, not
  *primary-source-verified*. Worth a final check against the actual Schedule I PDF when
  convenient.
- **Custom flat %** — the original behavior: a flat percentage of Gross Premium, for cases
  where the slab doesn't apply or you have a different figure to use.

## Editing / extending the tariff data

Every rate table lives in `data/tariff-data.js`. It's plain, JSON-shaped data (numbers,
strings, arrays, objects) — no logic — so you can hand-edit it without touching `app.js`,
as long as you keep the same shape:

- A commodity/item row usually looks like:
  `{ item: "...", cover: [ { label: "ICC-A", value: 0.45 }, ... ] }` — `value` is a
  **percent** (0.45 means 0.45%).
- Rows with one all-inclusive rate use `{ item: "...", flatRatePct: 0.60 }` instead of `cover`.
- Any row/table with `"confidence": "reconstructed"` means the source tariff document's
  table was OCR-damaged at that point and the figure was inferred logically rather than
  read cleanly — **re-check these against the printed tariff book** before relying on them
  for a real quotation. Search the file for `"reconstructed"` to find all of them.
- `generalRules.stampDuty.pct` and `generalRules.vat.pct` are **not** fixed by the tariff
  itself — they're just pre-filled defaults in the calculator (editable per-quote in the UI
  too). Update the defaults here if Bimafy's applicable rates change.
- `warSrcc.defaultRatePct` is a **placeholder** flat rate — the tariff's real War/Strikes/
  Riot/Civil-Commotion schedule is a full country-by-country table (Schedule 83) that could
  not be reliably read from the source document (see disclaimer below). Treat any War/SRCC
  premium this tool produces as indicative only.

## Known gaps (be aware before quoting off these)

The source `Marine tariff.docx` is an OCR'd scan and several tables were damaged in ways
that lost their column structure. These are flagged with `"confidence": "reconstructed"`
in the data and with a ⚠ in the UI:

- The full War & SRCC country/route rate schedule (Schedule 83) — replaced with a single
  editable flat rate.
- The Institute Classification Clause vessel-age loading schedule — simplified to one
  representative column instead of its original 5 cargo-category columns.
- The non-powered wooden Inland Hull rate table (age/value cells couldn't be reliably
  mapped — an approximate range is shown instead).
- One Import-Landborne rate ("Raw and/or Rubber goods", Rail/Lorry Risk-only): the source
  tariff itself prints "0.8%", which is inconsistent with every other row in that table
  (Risk-only should be cheaper than All-Risks, not ~5x more) — flagged in the data and UI
  rather than silently corrected. See below.

Everything else (all Import Waterborne schedules 1/1A/1B/1C/1D/1E, Import Landborne/Airborne,
Export by Ship/Air/Land — all 73+33 commodity rows, Inland Tariff, Inland Waterborne,
Specie, Jute, Shut-Out Cargo, and Inland Hull) was read cleanly from the source.

## Cross-check against independent sources (Aug 2026)

Bimafy has several older tariff-digitization spreadsheets from an earlier attempt at this
task, in `...\Downloads\Thinkpad X1 Carbon Files\Random Files\Marine Insurance Calculator\`
(moved there since this calculator was first built — same source folder, new location).
`Marine_Tariff_Tables_WORKFILE.xlsx` in particular is a clean, human-prepared re-transcription
of the Import side of the tariff (Schedules 1/1A/1B/1C/1D/1E, Rail, Air, WSRCC).

Every figure in it was checked cell-by-cell against this calculator's data. Result: **near-total
agreement** — only two real discrepancies found, both now fixed:

1. **Import Bulk Shipment, Rice & Wheat ("without any excess" row)** — the ICC-B+TPND (0.49%)
   and ICC-C+TPND (0.38%) combination rates were attached to the wrong sub-row in this
   calculator; corrected to belong to the "without any excess" row per the independent source.
2. **Import Landborne "Raw and/or Rubber goods"** — see the Known Gaps note above; the
   independent source shows the same "0.8%" figure, so this is very likely a genuine error in
   the *printed tariff itself* rather than a one-off OCR slip, and is now flagged rather than
   silently guessed at.

As a bonus, several previously-uncertain combination rates (Telecom Equipment, TV Channel
Machinery, Radio/TV/Freeze/AC — Schedule 1C) were confirmed and filled in from the same source.

The Export Tariff (by Ship) wasn't covered by that workfile, but every item was re-checked
directly against a second, independent read of the original docx and matched with no
discrepancies. Sections beyond Import/Export (Inland, Specie, Tea, Jute, Hull) were not
independently cross-checked this round.
