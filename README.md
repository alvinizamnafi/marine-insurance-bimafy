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
- A few individual cells (Inland Tariff "Chemicals" sub-rows, part of the Tea Tariff local
  leg, the non-powered wooden Inland Hull table, one Import-Landborne "Rubber goods" rate).

Everything else (all Import Waterborne schedules 1/1A/1B/1C/1D/1E, Import Landborne/Airborne,
Export by Ship/Air/Land — all 73+33 commodity rows, Inland Tariff, Inland Waterborne,
Specie, Jute, Shut-Out Cargo, and Inland Hull) was read cleanly from the source.

## Note

This folder also contains several **older tariff-digitization spreadsheets** in the parent
"Marine Calc" folder (`Marine_Tariff_Tables.xlsx`, `Marine_Tariff_Tables_WORKFILE.xlsx`,
`Marine Insurance Calculator.xlsx`, etc.) that look like earlier attempts at this same task.
They were not cross-checked against this build — worth comparing if you want to resolve the
"reconstructed" gaps above.
