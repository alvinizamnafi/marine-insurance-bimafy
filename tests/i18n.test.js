// Run with:  node --test "tests/*.test.js"   (from the calculator folder)
// Checks that the Bengali version covers every text the page can show. A failing test lists the
// English texts that would still show in English: add them to data/i18n-bn.js.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const D = require("../data/tariff-data.js");
const S = require("../data/simple-mode-data.js");
const C = require("../lib/marine-core.js");
const BNPACK = require("../data/i18n-bn.js");
const I18N = require("../lib/i18n.js");
const bn = I18N.createTranslator(BNPACK);
const root = path.join(__dirname, "..");

// Every text must come back in Bengali script, or be a key on purpose left in English (clause names)
function missing(texts) {
  return [...new Set(texts.filter(Boolean))].filter((t) => !I18N.isBengali(bn(t)) && !Object.prototype.hasOwnProperty.call(BNPACK.DICT, t.trim()));
}

test("Translator: exact, ignoring capitals, patterns, parts and unknown text", () => {
  assert.equal(bn("Net premium"), "নিট প্রিমিয়াম");
  assert.equal(bn("net premium"), "নিট প্রিমিয়াম");
  assert.equal(bn("Extra 30 days of cover"), "অতিরিক্ত 30 দিনের কভার");
  assert.equal(bn("Vessel 16–20 years (Institute Classification Clause)"), "জাহাজের বয়স 16–20 বছর (Institute Classification Clause)");
  assert.equal(bn("All risks (ICC-A) · Import by sea: general cargo (Schedules 1 & 1A) · 0.45% + Schedule 1A loadings 0.83%"),
    "সকল ঝুঁকি (ICC-A) · সমুদ্রপথে আমদানি: সাধারণ পণ্য (শিডিউল 1 ও 1A) · 0.45% + শিডিউল 1A লোডিং 0.83%");
  assert.equal(bn("Some tariff item nobody translated"), "Some tariff item nobody translated");
  assert.equal(bn(""), "");
});

test("Numbers and amounts are never changed by the translation", () => {
  const s = bn("The tariff does not allow a marine policy premium below Tk 1,500");
  assert.ok(s.includes("Tk 1,500"), s);
  assert.ok(!/[০-৯]/.test(Object.values(BNPACK.DICT).join(" ")), "Bengali digits found: numbers must stay as 0-9");
});

test("Every app.js text passed to tx() has a Bengali entry", () => {
  const src = fs.readFileSync(path.join(root, "app.js"), "utf8").replace(/^\s*\/\/.*$/gm, "");
  // "…" literals in a stretch of code, except ones compared with === / !== (keys like "hull")
  const literals = (code) => [...code.matchAll(/(===\s*|!==\s*)?"((?:[^"\\]|\\.)*)"/g)].filter((m) => !m[1]).map((m) => JSON.parse(`"${m[2]}"`));
  // The full argument list of each tx( … ) call, parentheses balanced, strings skipped
  const keys = [];
  for (const m of src.matchAll(/\btx\(/g)) {
    let i = m.index + 3, depth = 1, q = null;
    for (; i < src.length && depth; i++) {
      const ch = src[i];
      if (q) { if (ch === "\\") i++; else if (ch === q) q = null; }
      else if (ch === '"' || ch === "'" || ch === "`") q = ch;
      else if (ch === "(") depth++;
      else if (ch === ")") depth--;
    }
    keys.push(...literals(src.slice(m.index + 3, i - 1)));
  }
  // Texts stored first and translated when shown: warnings, errors, to-do list, hull/shut-out names
  for (const m of src.matchAll(/warnings\.push\(("(?:[^"\\]|\\.)*")\)/g)) keys.push(JSON.parse(m[1]));
  for (const m of src.matchAll(/error: ("(?:[^"\\]|\\.)*")/g)) keys.push(JSON.parse(m[1]));
  for (const m of src.matchAll(/\[(?:hasGoods\(\)|true|si > 0|num\("shutOutOrigRate"\) > 0), ([^\]]+)\]/g)) keys.push(...literals(m[1]));
  for (const m of src.matchAll(/(?:coverName|itemName) = ([^;]+);/g)) keys.push(...literals(m[1]));
  const wanted = [...new Set(keys)].filter((k) => k !== "missing-si" && /[A-Za-z]{2}/.test(k) && !/^[a-z]+$/.test(k) || ["crore", "lakh", "thousand", "taka"].includes(k));
  assert.ok(wanted.length > 100, `only ${wanted.length} texts found`);
  const gaps = wanted.filter((k) => !Object.prototype.hasOwnProperty.call(BNPACK.DICT, k));
  assert.deepEqual(gaps, []);
});

test("Every marked text in index.html has a Bengali entry", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const decode = (s) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
  const keys = [];
  for (const m of html.matchAll(/<[a-z0-9]+\b[^>]*\bdata-i18n(?![-\w])[^>]*>([^<]*)</gi)) keys.push(decode(m[1]));
  for (const m of html.matchAll(/<[^>]*\bdata-i18n-ph\b[^>]*>/gi)) keys.push(decode(m[0].match(/placeholder="([^"]*)"/)[1]));
  for (const m of html.matchAll(/<[^>]*\bdata-i18n-aria\b[^>]*>/gi)) keys.push(decode(m[0].match(/aria-label="([^"]*)"/)[1]));
  assert.ok(keys.length > 70, `only ${keys.length} marked texts found`);
  assert.deepEqual(keys.filter((k) => !Object.prototype.hasOwnProperty.call(BNPACK.DICT, k)), []);
});

test("Journeys, quick picks, follow-up questions, currencies and (i) texts are all in Bengali", () => {
  const texts = [];
  S.JOURNEYS.forEach((j) => { texts.push(j.label, j.desc, j.period); (j.sources || []).forEach((s) => texts.push(s.group)); });
  Object.values(S.QUICK_PICKS).forEach((list) => list.forEach((q) => {
    texts.push(q.label);
    if (q.question) { texts.push(q.question.text); q.question.options.forEach((o) => texts.push(o.label)); }
  }));
  S.CURRENCIES.forEach((c) => texts.push(c.label));
  Object.values(S.INFO).forEach((t) => texts.push(t));
  assert.deepEqual(missing(texts), []);
});

test("Every cover name and description the tariff can offer is in Bengali", () => {
  const texts = [];
  S.JOURNEYS.filter((j) => j.sources).forEach((j) => C.buildItems(D, j.sources).forEach((it) => it.covers.forEach((c) => {
    const info = C.coverInfo(c.label);
    texts.push(info.name, info.desc);
  })));
  assert.deepEqual(missing(texts), []);
});

test("Tariff conditions, notes and documents are in Bengali", () => {
  const texts = [];
  Object.values(D.documentRequirements).forEach((a) => a.forEach((t) => texts.push(t)));
  const W = D.sections.importWaterborne.schedules;
  texts.push(W.bulkShipment.note, W.bulkShipment.conditionsForItem12, W.exportOrientedIndustries.termsNote,
    D.sections.importLandborne.note, D.sections.inlandTariff.note, D.sections.juteExport.note, D.warSrcc.note,
    D.sections.shutOutCargo.note, D.sections.inlandHull.installments, D.sections.inlandHull.woodenVesselsNote, D.meta.title);
  D.sections.specie.rules.forEach((r) => texts.push(r));
  D.generalRules.compulsoryExcess.forEach((e) => texts.push(e.appliesTo, e.basis));
  Object.values(D.generalRules.extensionOfCoverRules).forEach((r) => texts.push(r.note));
  D.vesselAgeLoading.bands.forEach((b) => texts.push(b.band));
  S.JOURNEYS.filter((j) => j.sources).forEach((j) => C.buildItems(D, j.sources).forEach((it) => {
    texts.push(it.note);
    it.covers.forEach((c) => { if (c.note) texts.push(c.note); });
  }));
  assert.deepEqual(missing(texts), []);
});

test("Hull and shut-out choices are in Bengali", () => {
  const H = D.sections.inlandHull;
  const texts = [H.label, H.tradingLimitSurcharge.appliesTo, D.sections.shutOutCargo.label];
  Object.values(H.steelVessels).forEach((v) => { texts.push(v.label); (v.rows || []).forEach((r) => texts.push(r.ageBand)); });
  Object.values(H.woodenVessels).forEach((v) => {
    texts.push(v.label, v.label.split(" — ")[0], v.note, v.over15YearsRule, v.over10YearsRule);
    (v.rows || []).forEach((r) => texts.push(r.ageBand));
    v.valueBands.forEach((x) => texts.push(x));
  });
  D.sections.shutOutCargo.rules.forEach((r) => texts.push(r.item, r.per));
  assert.deepEqual(missing(texts), []);
});

test("Every line of the price breakdown is in Bengali (apart from the tariff item name)", () => {
  const items = C.buildItems(D, S.JOURNEYS[0].sources);
  const machinery = C.findItem(items, { src: "importWaterborne.standard", name: "Machinery, spare parts" });
  const lines = [], warns = [], errors = [];
  const cargo = C.cargoQuote({
    si: 100000, item: machinery, cover: machinery.covers[0], onDeck: true, onDeckMultiplier: 2,
    vesselBand: D.vesselAgeLoading.bands[4], warRate: 0.05, minPremium: 5000,
    extension: { rule: D.generalRules.extensionOfCoverRules.importWaterborne, blocks: 2 }
  });
  cargo.lines.forEach((l) => { lines.push(l.section, l.detail); if (l.key !== "base") lines.push(l.peril); });
  warns.push(...cargo.warnings);
  const H = D.sections.inlandHull;
  [
    { constr: "steel", steelCat: "poweredExclFishingTankers", age: "over30", exactAge: 33, cover: "TC", claimRatio: 80, trading: true, periodMonths: 6, fleetCount: 12 },
    { constr: "steel", steelCat: "poweredExclFishingTankers", age: "0", cover: "TLO", periodMonths: 1 },
    { constr: "wood", woodCat: "poweredInclFishing", woodAge: "0", woodValue: "0", periodMonths: 12 },
    { constr: "wood", woodCat: Object.keys(H.woodenVessels)[1], woodAge: "0", woodValue: "0", periodMonths: 12 }
  ].forEach((inp) => {
    const q = C.hullQuote(H, Object.assign({ si: 1000000 }, inp));
    assert.ok(!q.error, q.error);
    q.lines.forEach((l) => lines.push(l.section, l.peril, l.detail));
    warns.push(...q.warnings);
  });
  errors.push(C.hullQuote(H, { si: 1000000, constr: "steel", steelCat: "poweredExclFishingTankers", age: "over45", cover: "TLO", periodMonths: 12 }).error);
  errors.push(C.hullQuote(H, { si: 1000000, constr: "steel", steelCat: "poweredExclFishingTankers", age: "over30", exactAge: 44, cover: "TC", periodMonths: 12 }).error);
  errors.push(C.hullQuote(H, { si: 1000000, constr: "steel", steelCat: "poweredExclFishingTankers", age: "over30", exactAge: "", cover: "TLO", periodMonths: 12 }).error);
  Object.keys(H.woodenVessels).forEach((k) => errors.push(C.hullQuote(H, { si: 1000000, constr: "wood", woodCat: k, woodAge: "over", woodValue: "0", periodMonths: 12 }).error));
  D.sections.shutOutCargo.rules.forEach((r) => {
    const q = C.shutOutQuote(r, { si: 100000, origRate: 0.25, periods: 3 });
    q.lines.forEach((l) => lines.push(l.section, l.peril, l.detail));
  });
  errors.push(C.shutOutQuote(D.sections.shutOutCargo.rules[0], { si: 100000, origRate: 0 }).error);
  assert.deepEqual(missing(lines), [], "breakdown lines");
  assert.deepEqual(missing(warns), [], "warnings");
  assert.deepEqual(missing(errors), [], "errors");
});
