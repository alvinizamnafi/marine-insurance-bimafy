# Bimafy Marine Insurance Premium Calculator

Open `index.html` in any browser (double-click). No server or internet needed.

Prices marine insurance from the **Bangladesh Marine Tariff (effective 13.01.2020, IDRA)**: imports and exports by sea, air and land, inland transit by road, rail and river, jute, tea, bullion and jewellery, shut-out cargo, and inland vessel hull.

## How a user gets a price
Four plain questions. Only steps 2 and 3 must be answered; 1 and 4 start on the most common answer.
1. **Where are the goods going?** Import by sea / air / land, export by sea / air / land, within Bangladesh by road or rail, or by river. "Something else" covers gold & jewellery, shut-out cargo and insuring a boat or vessel.
2. **What are you shipping?** One-tap buttons for that journey (machinery, garment factory, electronics, frozen fish…) or a search across every tariff schedule that prices it. Some buttons ask one follow-up question in plain words, e.g. "Is the factory a BGMEA, BKMEA, BTMA or SME member?" or "In bags or loose in the ship's hold?", which picks the right tariff schedule.
3. **How much is it worth?** Invoice value in Tk or a foreign currency (type in the exchange rate; there is a link to Bangladesh Bank's rate page). "Add 10%" is ticked for imports and exports because banks usually insure L/C shipments at invoice value + 10%. The sum insured is shown with lakh/crore commas and in words.
4. **What should it be covered against?** Cards built from the covers the tariff offers for those goods, in plain words, each with its rate, a rough premium and an (i) with what it covers. The widest cover (ICC-A / All Risks) is preselected. Under "Click to add…": war & strikes (SRCC), extra days of cover, goods on deck, and the age of the ship.

**More options** holds the quotation details, the policy type (single shipment, minimum Tk 500, or a declaration under an open policy, minimum Tk 100), a proforma invoice viewer (the file never leaves the computer) and VAT.

The results show the total, how it is worked out, conditions from the tariff, and the documents usually needed. "Print / Save Quotation as PDF" and "Download Quotation (.html)" produce a Bimafy-branded quote (valid 15 days).

## Files
- `index.html`, `style.css`, `app.js`: the calculator page
- `data/tariff-data.js`: all tariff rates (as a JS object, so double-clicking works without a server). Edit rates here. `data/tariff-data.json` is a reference copy that the page does not load; keep it in step if you edit rates.
- `data/simple-mode-data.js`: the plain-language layer: journeys and which tariff schedules price each one, quick-pick buttons and follow-up questions, search synonyms, currencies, (i) texts
- `lib/marine-core.js`: all the rating maths (item lists, cover names, cargo / hull / shut-out premium, minimum premium, stamp duty, totals). Shared by the page and the tests
- `data/i18n-bn.js`: the Bengali (বাংলা) text: English text on the left, Bengali on the right. Fix a translation here
- `lib/i18n.js`: looks texts up in `data/i18n-bn.js`; anything without an entry shows in English
- `tests/`: `node --test "tests/*.test.js"` for the rating core and the Bengali coverage; open `tests/browser-tests.html` over http for the page, both languages and the quotation

## English and বাংলা
The **English | বাংলা** switch at the top right shows the whole calculator in Bengali: questions, buttons, covers, the price breakdown, conditions, documents and the printed quotation. Prices and numbers are identical in both. Numbers stay in 0-9 digits, except the sum insured written out in words, which uses Bengali digits (৬৭ লাখ ১০ হাজার টাকা).
- Every visit opens in English. The choice then lasts until the browser tab is closed, so "Start over" keeps it.
- A link that opens straight in Bengali: add `?lang=bn` to the address, e.g. `https://<github-user>.github.io/<repository-name>/?lang=bn`.
- Stays in English on purpose: the official tariff item names (e.g. "Machinery, spare parts & accessories…"), clause codes (ICC-A, TPND), "Tk." and the quotation dates. Typing Bengali words in the search box works (সিমেন্ট, চাল, মোবাইল…).
- After changing any text on the page, run `node --test "tests/*.test.js"`: it lists any English text that has no Bengali entry yet.
- After changing any file, raise the `?v=3` number on the links at the bottom of `index.html` (and on `style.css` at the top) so visitors' browsers fetch the new files.

## How the premium is built
| Part | Rate source | Applied on |
|---|---|---|
| Marine cover | The tariff row for the goods and journey, and the chosen clause (ICC-A/B/C, ± ND/TPND, All Risks, Risk only…). Import by sea general cargo: ICC-A = 0.45% + the commodity's Schedule 1A loadings; ICC-B 0.45%, ICC-C 0.30% | Sum insured |
| Goods on deck | Rate × 2 (not for containers or cars, which have their own on-deck rate) | Sum insured |
| Older ship | Institute Classification Clause loading, 16–30 years (one representative column, see Known limits); over 30 years is referred | Sum insured |
| Extra days of cover | Import: +0.25% per 15 days (max 30). Inland: +25% of the tariff rate per 7 days (max 2 weeks) | Sum insured |
| War & SRCC (optional) | Placeholder 0.05%, editable | Sum insured |
| Minimum premium | Tk 500 per policy, Tk 100 per open-policy declaration (General Rules), on the whole premium | Net premium |
| VAT | 15% (editable) | Net premium |
| Stamp duty | Tk 20 up to Tk 1,00,000 sum insured + Tk 10 per further Tk 1,00,000 or part. No VAT on it. Config: `STAMP_DUTY` in `lib/marine-core.js` | Sum insured, per policy |
| **Total payable** | Net premium + VAT + stamp duty | — |

Unlike the fire calculator (where stamp duty is a footnote only), marine stamp duty is part of the total, on screen and on the quotation.

**Inland hull:** steel vessels by type, age and cover (TLO or TC Hull), 0.25% a year over 30 years (TC not over 40, refer over 45); wooden boats by age and value band (TLO only). Then claims-ratio loading, +20% for voyages to India, short-period scale, and fleet discount (5% from 5 vessels to 20% from 51). Compulsory deductible 1% (min Tk 1,00,000) is shown as a note.

**Shut-out cargo:** 50% of the original rate for the return trip by lighter/barge, or 20% per two weeks in storage.

## Known limits
Flagged with ⚠ in the search and as a note on the quote. Check these against the printed tariff before relying on them:
- **War & SRCC:** the country-by-country Schedule 83 could not be read from the scanned tariff, so a single editable rate is used.
- **Vessel age loading:** the schedule has five cargo columns; one representative column is used.
- **Wooden non-powered boats:** the table was damaged; a mid-range rate is used.
- **Inland chemicals (items 6a–6f) and tea legs:** pairing of rates was reconstructed.
- **Import by land, "Raw and/or Rubber goods":** the tariff prints Risk-only 0.8% vs All Risks 0.15%, which looks like a printing error (0.08% likely). Printed figure kept and flagged.
- Bulk cargo not listed in Schedule 1D, specie by road, and anything else the tariff refers to the Central Rating Committee: use "Can't find it? Enter a rate manually".

Bimafy's earlier cross-check (Aug 2026) of the Import schedules against an independent transcription found two discrepancies, both fixed in `tariff-data.js` (Rice & Wheat bulk combination rates; the rubber-goods figure above).

## Publishing on GitHub Pages
The calculator is a plain static site, so GitHub Pages can host it for free.
1. Push this folder to the `main` branch of the GitHub repository (`index.html` must be at the top level).
2. Open the **repository** page (`github.com/<github-user>/<repository-name>`), click the repository's own **Settings** tab (top of the repo, next to Insights; not the Settings in your profile menu), then **Pages** in the left sidebar under "Code and automation". Under "Build and deployment" set **Source: Deploy from a branch**, **Branch: `main`**, folder **`/ (root)`**, and **Save**. (Your profile menu's Settings → Pages only shows verified domains; that is the wrong page.)
3. After a minute the calculator is live at `https://<github-user>.github.io/<repository-name>/`. Each new push to `main` updates it.

Anyone with the link can open a GitHub Pages site, and the repository must be public on a free GitHub plan.

## Testing locally
- Unit tests: `node --test "tests/*.test.js"` from this folder.
- Browser tests: from this folder run `python -m http.server 8766`, then open `http://localhost:8766/tests/browser-tests.html`. In the Claude desktop browser pane, start the `marine-calc` server from `../.claude/launch.json`.
