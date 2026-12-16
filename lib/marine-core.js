/* Bimafy Marine Calculator — pure rating functions shared by the page (window.MarineCore)
   and the Node tests (require("../lib/marine-core.js")). No DOM access here.

   Everything that turns tariff data + answers into a premium lives here, so it can be
   tested without a browser. app.js only collects the answers and draws the results. */

(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.MarineCore = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // ---------------------------------------------------------------------
  // STAMP DUTY — shown as a footnote only, never added to the total (same as the fire calculator).
  // Marine rule used: Tk 20 for a sum insured up to Tk 1,00,000, plus Tk 10 for every further
  // Tk 1,00,000 or part of it. This is the rule the earlier marine calculator used; it still
  // needs a final check against the official Stamp Act Schedule I. Change the figures here only.
  // ---------------------------------------------------------------------
  const STAMP_DUTY = {
    baseAmount: 20,          // Tk 20 …
    baseThreshold: 100000,   // … for a sum insured up to Tk 1,00,000
    incrementAmount: 10,     // + Tk 10 …
    incrementBlock: 100000,  // … for every further Tk 1,00,000 or part of it
    reference: "Stamp Act 1899, Sch. I, sea insurance"
  };

  function marineStampDuty(sumInsured, cfg) {
    const c = cfg || STAMP_DUTY;
    const si = Number(sumInsured) || 0;
    if (si <= 0) return 0;
    if (si <= c.baseThreshold) return c.baseAmount;
    return c.baseAmount + c.incrementAmount * Math.ceil((si - c.baseThreshold) / c.incrementBlock);
  }

  // Total payable = net premium + VAT. Stamp duty is deliberately left out.
  function totalPayable(netPremium, vatPct) {
    const vat = netPremium * vatPct / 100;
    return { vat, total: netPremium + vat };
  }

  // Bangladeshi digit grouping: 50000000 → "5,00,00,000"
  function formatBDT(n) {
    return Math.round(Number(n) || 0).toLocaleString("en-IN");
  }

  function stampFootnote(amount, cfg) {
    const c = cfg || STAMP_DUTY;
    if (!(amount > 0)) return "";
    return `* Government stamp duty of Tk ${formatBDT(amount)} (${c.reference}) is not included in the total and may be collected by the insurer at policy issuance.`;
  }

  // Sum insured in Tk from an invoice amount, an exchange rate (1 for taka) and an optional uplift
  // (banks usually ask for invoice value + 10% on L/C shipments).
  function sumInsuredFromInvoice(amount, fxRate, upliftPct) {
    const a = Number(amount) || 0, fx = Number(fxRate) || 0, up = Number(upliftPct) || 0;
    if (a <= 0 || fx <= 0) return 0;
    return Math.round(a * fx * (1 + up / 100) * 100) / 100;
  }

  const round4 = (x) => Math.round(x * 10000) / 10000;

  // ---------------------------------------------------------------------
  // ITEMS: flatten the tariff's many schedules into one searchable list per journey.
  // A source is { section, schedule?, kind?, only?, group? } (see data/simple-mode-data.js).
  // Each item: { id, name, group, covers: [{ label, rate, note }], note, reconstructed, referral }
  // ---------------------------------------------------------------------
  function rowName(row) { return row.item || row.leg || row.ageBand || "Item"; }

  function buildItems(D, sources) {
    const out = [];
    sources.forEach((src) => {
      const sec = D.sections[src.section];
      if (!sec) throw new Error("Unknown tariff section: " + src.section);

      if (src.kind === "icc1A") {
        // Import by sea, Rate Schedules 1 + 1A: ICC-A = 0.45% + the commodity's 1A loadings; B and C are flat.
        const std = sec.schedules.standard;
        const b = std.base;
        std.schedule1A.forEach((row, i) => {
          const loadings = Object.values(row.addOns).reduce((s, v) => s + v, 0);
          out.push({
            id: `${src.section}.standard.${i}`, name: row.item, no: row.no,
            group: src.group || std.label,
            covers: [
              { label: "ICC-A", rate: round4(b.ICC_A_base + loadings), note: `${b.ICC_A_base}% + Schedule 1A loadings ${round4(loadings)}%` },
              { label: "ICC-B", rate: b.ICC_B },
              { label: "ICC-C", rate: b.ICC_C }
            ],
            note: row.note || "", reconstructed: false, referral: false
          });
        });
        const f = std.furnitureNote;
        if (f) out.push({ id: `${src.section}.standard.furniture`, name: f.item, group: src.group || std.label,
          covers: [{ label: "ICC-A", rate: f.ICC_A }, { label: "ICC-B", rate: f.ICC_B }, { label: "ICC-C", rate: f.ICC_C }],
          note: "", reconstructed: false, referral: false });
        return;
      }

      if (src.kind === "transposeExportLand") {
        // Export by land: the tariff table is laid out cover-by-goods; turn it into goods-by-cover.
        const rows = sec.schedules.byLand.rows;
        const goodsLabels = rows[0].cover.map((c) => c.label);
        goodsLabels.forEach((g, j) => {
          out.push({
            id: `${src.section}.byLand.${j}`,
            name: /other/i.test(g) ? "Any other goods" : "Extra hazardous goods (as described in the Inland Tariff)",
            group: src.group || sec.schedules.byLand.label,
            covers: rows.map((r) => ({ label: r.item, rate: r.cover[j].value })),
            note: "", reconstructed: false, referral: false
          });
        });
        return;
      }

      const schedule = src.schedule ? sec.schedules[src.schedule] : sec.schedules;
      if (!schedule || !schedule.rows) throw new Error(`No rows in ${src.section}.${src.schedule || ""}`);
      schedule.rows.forEach((row, i) => {
        if (src.only && !src.only.includes(i)) return;
        let covers;
        if (row.flatRatePct !== undefined) covers = [{ label: "Tariff rate", rate: row.flatRatePct, note: row.note || "" }];
        else covers = (row.cover || []).map((c) => ({ label: c.label, rate: c.value, note: c.note || "" }));
        out.push({
          id: `${src.section}.${src.schedule || "rows"}.${i}`,
          name: (src.prefix || "") + rowName(row), no: row.no,
          group: src.group || schedule.label || sec.label,
          covers,
          note: row.flatRatePct !== undefined ? "" : (row.note || ""),
          reconstructed: row.confidence === "reconstructed" || (schedule.confidence === "reconstructed" && row.confidence !== "verified") || (sec.confidence === "reconstructed" && row.confidence !== "verified"),
          referral: covers.length === 0
        });
      });
    });
    return out;
  }

  // Find the item a quick pick points at: { src: "section.schedule", name, exact }
  function findItem(items, ref) {
    return items.find((it) => it.id.startsWith(ref.src + ".") &&
      (ref.exact ? it.name === ref.name : it.name.startsWith(ref.name))) || null;
  }

  // ---------------------------------------------------------------------
  // COVER NAMES in plain words. level: 3 widest … 1 narrowest (used to pick a default and
  // to keep the same kind of cover when the user changes the goods).
  // ---------------------------------------------------------------------
  const COVER_TEXT = {
    A: "Widest cover: any physical loss or damage from an outside cause, except the standard exclusions (wilful misconduct, ordinary leakage or wear, poor packing, delay, inherent vice, insolvency of the carrier).",
    B: "Named accidents: fire, explosion, sinking, stranding, collision, overturning, jettison, washing overboard, earthquake or lightning, sea or river water getting into the vessel, container or store, and a whole package lost while loading or unloading.",
    C: "Major accidents only: fire, explosion, sinking, stranding, collision, overturning or derailment of the vehicle, jettison, and general average.",
    ND: " Adds non-delivery of a whole package.",
    TP: " Adds theft and pilferage.",
    TPND: " Adds theft, pilferage and non-delivery of a whole package.",
    landRisk: "Accidents to the vehicle or vessel only: fire, collision, overturning, derailment, and for boats sinking or stranding. No theft or handling damage.",
    airRisk: "Accidents to the aircraft only: fire, crash, forced landing and similar. No theft or handling damage.",
    allRisks: "Widest cover for this journey: any physical loss or damage from an outside cause, except the standard exclusions.",
    flat: "The tariff sets one all-in rate for this cargo."
  };

  function coverInfo(label) {
    const l = String(label);
    const extra = /\+\s*TPND/i.test(l) ? "TPND" : /\+\s*ND/i.test(l) ? "ND" : /\+\s*TP\b/i.test(l) ? "TP" : null;
    const extraName = { TPND: " + theft & non-delivery", ND: " + non-delivery", TP: " + theft" };
    const bump = extra === "TPND" ? 0.6 : extra ? 0.3 : 0;
    if (l === "Tariff rate" || l === "Rate") return { name: "Tariff rate", desc: COVER_TEXT.flat, level: 2 };
    if (/ICC-?\s*'?A/i.test(l)) return { name: "All risks (ICC-A)", desc: COVER_TEXT.A, level: 3 };
    if (/ICC-?\s*'?B/i.test(l)) return { name: "Named accidents (ICC-B)" + (extra ? extraName[extra] : ""), desc: COVER_TEXT.B + (extra ? COVER_TEXT[extra] : ""), level: 2 + bump };
    if (/ICC-?\s*'?C/i.test(l)) return { name: "Major accidents (ICC-C)" + (extra ? extraName[extra] : ""), desc: COVER_TEXT.C + (extra ? COVER_TEXT[extra] : ""), level: 1 + bump };
    if (/all risk/i.test(l)) {
      const sub = l.match(/—\s*(.+)$/);
      // "All risks — raw jute" sits just below "— other goods" so most cargo defaults to the latter
      return { name: "All risks" + (sub ? ` (${sub[1].toLowerCase()})` : ""), desc: COVER_TEXT.allRisks, level: sub && /jute/i.test(sub[1]) ? 2.9 : 3 };
    }
    if (/air risk/i.test(l)) return { name: "Air accidents only" + (extra ? extraName[extra] : ""), desc: COVER_TEXT.airRisk + (extra ? COVER_TEXT[extra] : ""), level: 1 + bump };
    if (/risk only|risk\b/i.test(l)) return { name: "Accidents only", desc: COVER_TEXT.landRisk, level: 1 };
    if (/^TPND$/i.test(l)) return { name: "Theft & non-delivery add-on", desc: COVER_TEXT.TPND.trim(), level: 0.5 };
    if (/^ND$/i.test(l)) return { name: "Non-delivery add-on", desc: COVER_TEXT.ND.trim(), level: 0.4 };
    return { name: l, desc: "", level: 1.5 };
  }

  // Index of the cover to preselect: the same tariff clause as before if the goods offer it,
  // else the same kind of cover, else the widest.
  function pickCover(covers, previousLabel) {
    if (!covers.length) return -1;
    if (previousLabel) {
      const same = covers.findIndex((c) => c.label === previousLabel);
      if (same >= 0) return same;
      const want = coverInfo(previousLabel).level;
      const sameLevel = covers.findIndex((c) => coverInfo(c.label).level === want);
      if (sameLevel >= 0) return sameLevel;
    }
    let best = 0;
    covers.forEach((c, i) => { if (coverInfo(c.label).level > coverInfo(covers[best].label).level) best = i; });
    return best;
  }

  // ---------------------------------------------------------------------
  // CARGO PREMIUM
  // input: { si, item, cover, onDeck, onDeckMultiplier, vesselBand, extension: { rule, blocks },
  //          warRate, minPremium }
  // ---------------------------------------------------------------------
  function extensionRate(rule, blocks, baseRate) {
    if (!rule || !(blocks > 0)) return 0;
    if (rule.extraPremiumPctFlat !== undefined) return rule.extraPremiumPctFlat * blocks;
    if (rule.extraPremiumPctOfTariff !== undefined) return baseRate * rule.extraPremiumPctOfTariff / 100 * blocks;
    return 0;
  }

  function cargoQuote(input) {
    const si = Number(input.si) || 0;
    const base = input.cover.rate;
    const lines = [];
    const warnings = [];
    const prem = (rate) => si * rate / 100;

    const cname = coverInfo(input.cover.label).name;
    lines.push({ section: "Marine cover", key: "base", peril: input.item.name, basis: si, rate: base, premium: prem(base),
      detail: `${cname}${cname.includes(input.cover.label) ? "" : ` · ${input.cover.label}`} · ${input.item.group}${input.cover.note && /Schedule 1A/.test(input.cover.note) ? ` · ${input.cover.note}` : ""}` });

    let marineRate = base;
    if (input.onDeck) {
      const mult = input.onDeckMultiplier || 2;
      const add = base * (mult - 1);
      marineRate += add;
      lines.push({ section: "Marine cover", key: "onDeck", peril: "Carried on deck", basis: si, rate: add, premium: prem(add), detail: `Tariff rate × ${mult} for non-containerised cargo on deck` });
    }
    if (input.vesselBand && input.vesselBand.surchargePct) {
      const add = input.vesselBand.surchargePct;
      marineRate += add;
      lines.push({ section: "Marine cover", key: "vessel", peril: "Older vessel loading", basis: si, rate: add, premium: prem(add), detail: `Vessel ${input.vesselBand.band.toLowerCase()} (Institute Classification Clause)` });
    } else if (input.vesselBand && input.vesselBand.surchargePct === null) {
      warnings.push("Vessel over 30 years old: the loading is at the underwriter's discretion. Refer to the Central Rating Committee (IDRA); no loading is included in this price.");
    }
    if (input.extension && input.extension.blocks > 0) {
      const r = input.extension.rule;
      const add = extensionRate(r, input.extension.blocks, base);
      marineRate += add;
      lines.push({ section: "Marine cover", key: "extension", peril: `Extra ${input.extension.blocks * r.extensionBlockDays} days of cover`, basis: si, rate: add, premium: prem(add), detail: r.note });
    }
    if (input.warRate > 0) {
      lines.push({ section: "War & strikes", key: "war", peril: "War, strikes, riot & civil commotion (SRCC)", basis: si, rate: input.warRate, premium: prem(input.warRate), detail: "Placeholder rate; confirm the scheduled rate for the route" });
    }

    let netPremium = lines.reduce((s, l) => s + l.premium, 0);
    const min = input.minPremium || 0;
    let minApplied = false;
    if (netPremium < min) {
      lines.push({ section: "Adjustment", key: "min", peril: "Minimum premium adjustment", basis: null, rate: null, premium: min - netPremium, detail: `The tariff does not allow a marine policy premium below Tk ${formatBDT(min)}` });
      netPremium = min;
      minApplied = true;
    }
    return { lines, netPremium, marineRate: round4(marineRate), minApplied, warnings };
  }

  // ---------------------------------------------------------------------
  // INLAND HULL PREMIUM (Inland Hull Tariff)
  // input: { si, constr: "steel"|"wood", steelCat, age: index|"over30"|"over45", exactAge,
  //          cover: "TLO"|"TC", woodCat, woodAge: index|"over", woodValue: index,
  //          claimRatio, trading, periodMonths, fleetCount }
  // ---------------------------------------------------------------------
  function claimRatioLoadingPct(H, ratio) {
    const t = H.steelVessels.claimRatioLoading; // up to 25 / 25-50 / 50-75 / 75-100 / >100
    if (ratio > 100) return t[4].loadingPct;
    if (ratio > 75) return t[3].loadingPct;
    if (ratio > 50) return t[2].loadingPct;
    if (ratio > 25) return t[1].loadingPct;
    return 0;
  }
  function fleetTier(H, count) {
    return H.fleetDiscount.slice().reverse().find((f) => count >= parseInt(f.vesselCount, 10)) || null;
  }

  function hullQuote(H, input) {
    const si = Number(input.si) || 0;
    const warnings = [];
    let rate = null, label = "", detail = "";

    if (input.constr === "steel") {
      const cat = H.steelVessels[input.steelCat];
      label = cat.label;
      const tc = input.cover === "TC";
      if (input.age === "over45") return { error: "Vessels over 45 years old have no tariff rate. Refer to the Central Rating Committee (IDRA)." };
      if (input.age === "over30") {
        const age = Number(input.exactAge);
        if (!(age > 30 && age <= 45)) return { error: "Enter the vessel's exact age (31 to 45 years)." };
        if (tc && age > H.maxAgeForTimeClauseCover) return { error: `TC Hull cover is not available for vessels over ${H.maxAgeForTimeClauseCover} years. Choose total loss only (TLO).` };
        const band30 = cat.rows[cat.rows.length - 1];
        rate = round4((tc ? band30.TCHull : band30.TLO_SueLabourSalvage) + 0.25 * Math.ceil(age - 30));
        detail = `${age} years: 26–30 year rate + 0.25% for each year over 30`;
      } else {
        const row = cat.rows[Number(input.age)];
        rate = tc ? row.TCHull : row.TLO_SueLabourSalvage;
        detail = row.ageBand;
      }
      detail += tc ? " · TC Hull" : " · Total loss only, with sue, labour & salvage";
    } else {
      const cat = H.woodenVessels[input.woodCat];
      label = cat.label;
      if (input.woodAge === "over") return { error: (cat.over15YearsRule || cat.over10YearsRule || "Refer to the Central Rating Committee (IDRA).") };
      const row = cat.rows ? cat.rows[Number(input.woodAge)] : null;
      if (row && row.ratesByValueBand) {
        rate = row.ratesByValueBand[Number(input.woodValue)];
        detail = `${row.ageBand} · ${cat.valueBands[Number(input.woodValue)]} · Total loss only`;
      } else {
        rate = round4((cat.approxRangePct[0] + cat.approxRangePct[1]) / 2);
        detail = "Approximate mid-range rate · Total loss only";
        warnings.push(cat.note);
      }
      warnings.push(H.woodenVesselsNote);
    }

    if (!(si > 0)) return { error: "missing-si" };

    const lines = [];
    const prem = (r) => si * r / 100;
    lines.push({ section: "Hull cover", key: "base", peril: label, basis: si, rate, premium: prem(rate), detail });
    let r = rate;

    if (input.constr === "steel") {
      const cr = Number(input.claimRatio) || 0;
      const lp = claimRatioLoadingPct(H, cr);
      if (lp > 0) {
        const add = r * lp / 100;
        r += add;
        lines.push({ section: "Hull cover", key: "claims", peril: `Claims loading (+${lp}%)`, basis: si, rate: add, premium: prem(add), detail: `Last year's claims were ${cr}% of premium` });
      }
    }
    if (input.trading) {
      const add = r * H.tradingLimitSurcharge.surchargePctOfOriginal / 100;
      r += add;
      lines.push({ section: "Hull cover", key: "trading", peril: `Voyages to India (+${H.tradingLimitSurcharge.surchargePctOfOriginal}%)`, basis: si, rate: add, premium: prem(add), detail: H.tradingLimitSurcharge.appliesTo });
    }
    const months = Number(input.periodMonths) || 12;
    if (months < 12) {
      const sc = H.shortPeriodScale.find((s) => s.upToMonths >= months);
      const add = r * (sc.pctOfAnnual / 100 - 1);
      r += add;
      lines.push({ section: "Hull cover", key: "period", peril: `Short period: ${months} month${months > 1 ? "s" : ""}`, basis: si, rate: add, premium: prem(add), detail: `${sc.pctOfAnnual}% of the annual rate` });
    }
    if (input.constr === "steel") {
      const tier = fleetTier(H, Number(input.fleetCount) || 0);
      if (tier) {
        const sub = lines.reduce((s, l) => s + l.premium, 0);
        lines.push({ section: "Hull cover", key: "fleet", peril: `Fleet discount (−${tier.discountPct}%)`, basis: null, rate: null, premium: -sub * tier.discountPct / 100, detail: `Group ${tier.group}: ${tier.vesselCount} vessels` });
      }
    }
    warnings.unshift(`Compulsory deductible: ${H.compulsoryDeductible.pct}% of the sum insured, minimum Tk ${formatBDT(H.compulsoryDeductible.minAmount)}, on each claim other than total loss. It reduces claim payments, not this premium.`);
    const netPremium = lines.reduce((s, l) => s + l.premium, 0);
    return { lines, netPremium, rate: round4(r), label, warnings };
  }

  // ---------------------------------------------------------------------
  // SHUT-OUT CARGO (extension of an inland transit policy)
  // ---------------------------------------------------------------------
  function shutOutQuote(rule, input) {
    const si = Number(input.si) || 0, orig = Number(input.origRate) || 0;
    if (!(orig > 0)) return { error: "Enter the rate of the original policy." };
    if (!(si > 0)) return { error: "missing-si" };
    const periods = rule.key === "storage" ? Math.max(1, Math.floor(Number(input.periods) || 1)) : 1;
    const rate = round4(orig * rule.ratePctOfOriginal / 100 * periods);
    const lines = [{ section: "Shut-out cargo", key: "base", peril: rule.item, basis: si, rate, premium: si * rate / 100,
      detail: `${rule.ratePctOfOriginal}% of the original ${orig}% rate${periods > 1 ? ` × ${periods} two-week periods` : ""}` }];
    return { lines, netPremium: lines[0].premium, rate, warnings: [rule.note].filter(Boolean) };
  }

  return {
    STAMP_DUTY, marineStampDuty, totalPayable, formatBDT, stampFootnote, sumInsuredFromInvoice,
    buildItems, findItem, coverInfo, pickCover, extensionRate, cargoQuote, hullQuote, shutOutQuote,
    claimRatioLoadingPct, fleetTier
  };
});
