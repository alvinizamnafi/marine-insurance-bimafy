// Run with:  node --test "tests/*.test.js"   (from the calculator folder)
// Unit tests for the marine rating core: stamp duty, totals, item lists, cargo, hull and shut-out pricing.

const test = require("node:test");
const assert = require("node:assert/strict");
const D = require("../data/tariff-data.js");
const S = require("../data/simple-mode-data.js");
const C = require("../lib/marine-core.js");

const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-6, `${msg || ""} expected ${b}, got ${a}`);
const itemsOf = (key) => C.buildItems(D, S.JOURNEYS.find((j) => j.key === key).sources);
const item = (key, src, name, exact) => C.findItem(itemsOf(key), { src, name, exact });

// ---------------- Stamp duty & totals ----------------
test("Stamp duty slab: Tk 20 up to 1 lakh, + Tk 10 per further lakh or part", () => {
  assert.equal(C.marineStampDuty(100000), 20);
  assert.equal(C.marineStampDuty(100001), 30);
  assert.equal(C.marineStampDuty(200000), 30);
  assert.equal(C.marineStampDuty(200001), 40);
  assert.equal(C.marineStampDuty(50000000), 5010);
  assert.equal(C.marineStampDuty(0), 0);
  assert.equal(C.marineStampDuty(""), 0);
});

test("Total payable = net premium + VAT + stamp duty (no VAT on stamp duty)", () => {
  // Tk 10,00,000 at 1.28%: net 12,800, VAT 1,920, stamp Tk 110
  const stamp = C.marineStampDuty(1000000);
  assert.equal(stamp, 110);
  const { vat, total } = C.totalPayable(12800, 15, stamp);
  assert.equal(vat, 1920);
  assert.equal(total, 14830);
  assert.equal(C.totalPayable(12800, 15).total, 14720); // no stamp given → none added
  assert.equal(C.stampLabel(), "Stamp duty (Stamp Act 1899, Sch. I, sea insurance)");
});

test("Sum insured from a foreign-currency invoice with the 10% uplift", () => {
  assert.equal(C.sumInsuredFromInvoice(50000, 122, 10), 6710000);
  assert.equal(C.sumInsuredFromInvoice(1000000, 1, 0), 1000000);
  assert.equal(C.sumInsuredFromInvoice(50000, 0, 10), 0); // no exchange rate yet
  assert.equal(C.formatBDT(6710000), "67,10,000");
});

// ---------------- Items ----------------
test("Every journey item has numeric rates, or is a referral with no rate", () => {
  S.JOURNEYS.filter((j) => j.sources).forEach((j) => {
    const items = C.buildItems(D, j.sources);
    assert.ok(items.length > 0, j.key);
    items.forEach((it) => {
      if (it.referral) assert.equal(it.covers.length, 0, it.name);
      else it.covers.forEach((c) => assert.ok(typeof c.rate === "number" && c.rate > 0, `${j.key}: ${it.name} / ${c.label}`));
    });
    assert.equal(new Set(items.map((i) => i.id)).size, items.length, `${j.key} ids are unique`);
  });
});

test("Every quick pick and follow-up answer points at a real tariff item", () => {
  Object.entries(S.QUICK_PICKS).forEach(([key, picks]) => {
    const items = itemsOf(key);
    picks.forEach((p) => {
      const refs = p.item ? [p.item] : p.question.options.map((o) => o.item);
      refs.forEach((r) => assert.ok(C.findItem(items, r), `${key}: ${p.label} → ${r.name}`));
      // Different answers to one question must not land on the same tariff row, except a
      // deliberate "None of these" fallback.
      if (p.question) {
        const ids = p.question.options.filter((o) => !/^none/i.test(o.label)).map((o) => C.findItem(items, o.item).id);
        assert.equal(new Set(ids).size, ids.length, `${key}: answers to "${p.question.text}" are distinct`);
      }
    });
  });
});

test("Import by sea, Schedule 1 + 1A: ICC-A = 0.45% + the commodity's loadings; B and C flat", () => {
  const m = item("importSea", "importWaterborne.standard", "Machinery, spare parts");
  assert.deepEqual(m.covers.map((c) => c.label), ["ICC-A", "ICC-B", "ICC-C"]);
  near(m.covers[0].rate, 1.28, "machinery ICC-A"); // 0.45 + 0.18 + 0.11 + 0.11 + 0.07 + 0.36
  near(m.covers[1].rate, 0.45);
  near(m.covers[2].rate, 0.30);
  const glass = item("importSea", "importWaterborne.standard", "Sheet/Plate Glass");
  near(glass.covers[0].rate, 0.45 + 0.18 + 0.11 + 0.11 + 0.14 + 3.25, "sheet glass ICC-A");
});

test("Export by land is turned into goods × cover", () => {
  const other = item("exportLand", "exportTariff.byLand", "Any other goods");
  assert.deepEqual(other.covers.map((c) => c.rate), [0.29, 0.72]);
  const haz = item("exportLand", "exportTariff.byLand", "Extra hazardous");
  assert.deepEqual(haz.covers.map((c) => c.rate), [0.36, 1.00]);
});

test("Specie by road has no tariff rate (referral)", () => {
  const road = item("specie", "specie.rows", "By Road");
  assert.equal(road.referral, true);
});

// ---------------- Covers ----------------
test("Plain cover names and the default (widest) cover", () => {
  assert.equal(C.coverInfo("ICC-A").name, "All risks (ICC-A)");
  assert.equal(C.coverInfo("ICC-B+TPND").name, "Named accidents (ICC-B) + theft & non-delivery");
  assert.equal(C.coverInfo("Rail/Lorry Risk only").name, "Accidents only");
  assert.equal(C.coverInfo("Air All Risks").name, "All risks");
  const covers = [{ label: "ICC-C" }, { label: "ICC-A" }, { label: "ICC-B" }];
  assert.equal(C.pickCover(covers, null), 1);           // widest
  assert.equal(C.pickCover(covers, "ICC-B"), 2);        // keeps the user's clause
  assert.equal(C.pickCover([{ label: "Risk only" }, { label: "All Risks" }], "ICC-A"), 1); // same kind of cover
  const river = [{ label: "Risk only" }, { label: "All Risks — Raw Jute" }, { label: "All Risks — Other Goods" }];
  assert.equal(C.pickCover(river, null), 2);            // other goods, not raw jute
});

// ---------------- Cargo premium ----------------
const machinery = () => item("importSea", "importWaterborne.standard", "Machinery, spare parts");

test("Cargo premium: base rate on the sum insured", () => {
  const it = machinery();
  const q = C.cargoQuote({ si: 1000000, item: it, cover: it.covers[0], minPremium: 500 });
  near(q.netPremium, 12800);
  assert.equal(q.lines.length, 1);
});

test("On deck doubles the rate; vessel age, extension and war add on", () => {
  const it = machinery();
  const q = C.cargoQuote({
    si: 1000000, item: it, cover: it.covers[1], onDeck: true, onDeckMultiplier: 2,
    vesselBand: D.vesselAgeLoading.bands[1],                        // 16–20 years: +0.185%
    extension: { rule: D.generalRules.extensionOfCoverRules.importWaterborne, blocks: 2 }, // +0.25% × 2
    warRate: 0.05, minPremium: 500
  });
  const byKey = Object.fromEntries(q.lines.map((l) => [l.key, l]));
  near(byKey.base.rate, 0.45);
  near(byKey.onDeck.rate, 0.45);
  near(byKey.vessel.rate, 0.185);
  near(byKey.extension.rate, 0.5);
  near(byKey.war.rate, 0.05);
  near(q.netPremium, 1000000 * (0.45 + 0.45 + 0.185 + 0.5 + 0.05) / 100);
  near(q.marineRate, 1.585);
});

test("Inland extension is 25% of the tariff rate per 7 days", () => {
  const rule = D.generalRules.extensionOfCoverRules.inlandTariff;
  near(C.extensionRate(rule, 1, 0.72), 0.18);
  near(C.extensionRate(rule, 2, 0.72), 0.36);
});

test("Vessel over 30 years: no loading, referral warning", () => {
  const it = machinery();
  const q = C.cargoQuote({ si: 1000000, item: it, cover: it.covers[0], vesselBand: D.vesselAgeLoading.bands[4], minPremium: 500 });
  assert.equal(q.lines.length, 1);
  assert.match(q.warnings[0], /over 30 years/i);
});

test("Minimum premium Tk 500 per policy, Tk 100 per declaration", () => {
  const it = machinery();
  const small = C.cargoQuote({ si: 50000, item: it, cover: it.covers[2], minPremium: 500 }); // 150
  assert.equal(small.netPremium, 500);
  assert.equal(small.minApplied, true);
  near(small.lines.find((l) => l.key === "min").premium, 350);
  const decl = C.cargoQuote({ si: 50000, item: it, cover: it.covers[2], minPremium: 100 });
  near(decl.netPremium, 150);
  assert.equal(decl.minApplied, false);
});

// ---------------- Hull ----------------
const H = D.sections.inlandHull;
const steel = (o) => Object.assign({ si: 10000000, constr: "steel", steelCat: "poweredExclFishingTankers", age: 0, cover: "TLO", periodMonths: 12 }, o);

test("Hull: powered steel vessel up to 10 years, TLO and TC", () => {
  near(C.hullQuote(H, steel()).netPremium, 158000);
  near(C.hullQuote(H, steel({ cover: "TC" })).netPremium, 234000);
});

test("Hull: over 30 years adds 0.25% a year; TC not allowed over 40; over 45 refers", () => {
  near(C.hullQuote(H, steel({ age: "over30", exactAge: 33 })).rate, 2.90 + 0.75);
  assert.match(C.hullQuote(H, steel({ age: "over30", exactAge: 41, cover: "TC" })).error, /not available/);
  assert.match(C.hullQuote(H, steel({ age: "over45" })).error, /45 years/);
});

test("Hull: claims loading, trading surcharge, short period and fleet discount", () => {
  const q = C.hullQuote(H, steel({ claimRatio: 60, trading: true, periodMonths: 3, fleetCount: 12 }));
  const r = 1.58 * 1.075 * 1.2 * 0.4;           // +7.5% claims, +20% India, 3 months = 40%
  const gross = 10000000 * r / 100;
  near(q.netPremium, gross * 0.9);              // fleet group B: 10% off
  assert.ok(q.lines.some((l) => l.key === "fleet" && l.premium < 0));
});

test("Hull: wooden powered boat by age and value band", () => {
  const q = C.hullQuote(H, { si: 1500000, constr: "wood", woodCat: "poweredInclFishing", woodAge: 1, woodValue: 1, periodMonths: 12 });
  near(q.rate, 7.05);
  near(q.netPremium, 105750);
  assert.ok(q.warnings.some((w) => /TLO only/.test(w)));
});

// ---------------- Shut-out ----------------
test("Shut-out cargo: 50% for the return trip, 20% per 2 weeks of storage", () => {
  const [ret, storage] = D.sections.shutOutCargo.rules;
  near(C.shutOutQuote(ret, { si: 1000000, origRate: 0.25 }).netPremium, 1250);
  near(C.shutOutQuote(storage, { si: 1000000, origRate: 0.25, periods: 3 }).rate, 0.15);
  assert.match(C.shutOutQuote(ret, { si: 1000000, origRate: 0 }).error, /original policy/);
});
