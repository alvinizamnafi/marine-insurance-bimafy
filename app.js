/* Bimafy Marine Insurance Premium Calculator — UI
   Reads TARIFF_DATA (data/tariff-data.js) and MARINE_SIMPLE (data/simple-mode-data.js),
   prices with MarineCore (lib/marine-core.js) and drives index.html.

   How it fits together: four plain questions (journey, goods, value, cover) pick a tariff
   row and a cover clause. All the rating maths is in lib/marine-core.js so it can be tested
   without a browser; this file only collects answers and draws the results. */

(function () {
  "use strict";

  const D = TARIFF_DATA;
  const S = window.MARINE_SIMPLE;
  const C = window.MarineCore;
  const $ = (id) => document.getElementById(id);

  // ---------------------------------------------------------------------
  // BIMAFY LOGO — same mark as the Fire calculator
  // ---------------------------------------------------------------------
  function logoMarkSVG(navyColor, tealColor, sizePx) {
    const s = sizePx || 36;
    return `<svg width="${s}" height="${s}" viewBox="0 0 44 44" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
      <rect x="4" y="6" width="16" height="16" rx="2" fill="${navyColor}"/>
      <rect x="24" y="0" width="9" height="9" rx="1.5" fill="${tealColor}"/>
      <rect x="0" y="26" width="9" height="9" rx="1.5" fill="${tealColor}"/>
      <rect x="13" y="20" width="20" height="20" rx="2" fill="${navyColor}"/>
    </svg>`;
  }
  function brandLockupHTML(navyColor, tealColor, wordmarkNavy, wordmarkTeal, sizePx) {
    return `${logoMarkSVG(navyColor, tealColor, sizePx)}<span class="brand-wordmark"><span style="color:${wordmarkTeal}">bima</span><span style="color:${wordmarkNavy}">fy</span></span>`;
  }

  // ---------------------------------------------------------------------
  // STATE
  // ---------------------------------------------------------------------
  let state = {
    journey: "importSea",
    chip: null,                 // active quick-pick index
    itemId: null, custom: false, // chosen tariff row, or a manual rate
    coverIdx: null, coverLabel: null,
    hullConstr: "steel", hullCover: "TLO",
    shutOut: "returnJourney",
    upliftTouched: false
  };
  let lastResult = null;
  const itemCache = {};

  // ---------------------------------------------------------------------
  // HELPERS
  // ---------------------------------------------------------------------
  function fmtMoney(n) {
    if (n === null || n === undefined || isNaN(n)) return "—";
    return "Tk. " + n.toLocaleString("en-IN", { maximumFractionDigits: 2, minimumFractionDigits: 2 });
  }
  function fmtMoney0(n) { return "Tk. " + Math.round(n).toLocaleString("en-IN"); }
  function fmtRate(n) {
    if (n === null || n === undefined || isNaN(n)) return "—";
    return parseFloat(n.toFixed(4)) + "%";
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function parseAmount(v) { const n = parseFloat(String(v).replace(/,/g, "")); return isNaN(n) || n < 0 ? 0 : n; }
  function num(id) { return parseAmount($(id).value); }
  function currency() { return $("currencySelect").value; }
  function groupLocale() { return currency() === "BDT" ? "en-IN" : "en-US"; }

  // Amount box: digit grouping as you type (lakh/crore for Tk, thousands for other currencies),
  // up to 2 decimals, cursor kept in place.
  function formatMoneyInput(e) {
    const el = e.target || e;
    const caret = el.selectionStart === null || el.selectionStart === undefined ? el.value.length : el.selectionStart;
    const sigBefore = el.value.slice(0, caret).replace(/[^\d.]/g, "").length;
    let raw = el.value.replace(/[^\d.]/g, "");
    const dot = raw.indexOf(".");
    if (dot >= 0) raw = raw.slice(0, dot + 1) + raw.slice(dot + 1).replace(/\./g, "").slice(0, 2);
    let [intPart, dec] = raw.split(".");
    intPart = (intPart || "").replace(/^0+(?=\d)/, "");
    let out = intPart ? Number(intPart).toLocaleString(groupLocale()) : (dec !== undefined ? "0" : "");
    if (dec !== undefined) out += "." + dec;
    el.value = out;
    let pos = 0, seen = 0;
    while (pos < el.value.length && seen < sigBefore) { if (/[\d.]/.test(el.value[pos])) seen++; pos++; }
    try { el.setSelectionRange(pos, pos); } catch (err) { /* not focused */ }
  }
  // 12345678 → "1 crore 23 lakh 45 thousand 678 taka"
  function amountInWords(n) {
    n = Math.round(n);
    if (n <= 0) return "";
    const parts = [];
    const crore = Math.floor(n / 1e7); n %= 1e7;
    const lakh = Math.floor(n / 1e5); n %= 1e5;
    const thousand = Math.floor(n / 1e3); n %= 1e3;
    if (crore) parts.push(crore.toLocaleString("en-IN") + " crore");
    if (lakh) parts.push(lakh + " lakh");
    if (thousand) parts.push(thousand + " thousand");
    if (n) parts.push(String(n));
    return parts.join(" ") + " taka";
  }

  // (i) info tips: hover on desktop, tap on phones
  let tipOwner = null;
  function showTip(el) {
    const tip = $("infoTip");
    tip.textContent = el.dataset.tip;
    tip.classList.remove("hidden");
    const r = el.getBoundingClientRect();
    const w = Math.min(300, window.innerWidth - 24);
    tip.style.width = w + "px";
    tip.style.left = Math.max(12, Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - 12)) + "px";
    const below = r.bottom + 8;
    tip.style.top = (below + tip.offsetHeight > window.innerHeight - 8 ? Math.max(8, r.top - tip.offsetHeight - 8) : below) + "px";
    tipOwner = el;
  }
  function hideTip() { $("infoTip").classList.add("hidden"); tipOwner = null; }
  function wireInfo(el, text) {
    el.textContent = "i";
    el.dataset.tip = text;
    el.setAttribute("role", "button");
    el.setAttribute("tabindex", "0");
    el.setAttribute("aria-label", "More information: " + text);
    el.addEventListener("mouseenter", () => { if (window.matchMedia("(hover: hover)").matches) showTip(el); });
    el.addEventListener("mouseleave", () => { if (window.matchMedia("(hover: hover)").matches) hideTip(); });
    el.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); if (tipOwner === el) hideTip(); else showTip(el); });
    el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); tipOwner === el ? hideTip() : showTip(el); } });
  }
  function fillSelect(sel, options, selectedValue) {
    sel.innerHTML = "";
    options.forEach((o) => {
      const opt = document.createElement("option");
      opt.value = o.key; opt.textContent = o.label;
      if (String(o.key) === String(selectedValue)) opt.selected = true;
      sel.appendChild(opt);
    });
  }

  // Picture cards (journey, cover, hull, shut-out)
  function buildCards(wrap, list, selectedKey, onPick) {
    wrap.innerHTML = "";
    list.forEach((c) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "card"; b.dataset.key = c.key;
      b.setAttribute("role", "radio");
      b.innerHTML = `<span class="card-title">${esc(c.label)}${c.recommended ? ' <span class="badge badge-rec">Popular</span>' : ""}${c.info ? ' <span class="info"></span>' : ""}</span>${c.tag ? `<span class="card-tag">${esc(c.tag)}</span>` : ""}${c.desc ? `<span class="card-desc">${esc(c.desc)}</span>` : ""}`;
      if (c.info) wireInfo(b.querySelector(".info"), c.info);
      b.addEventListener("click", () => { markCards(wrap, c.key); onPick(c.key); });
      wrap.appendChild(b);
    });
    markCards(wrap, selectedKey);
  }
  function markCards(wrap, key) {
    wrap.querySelectorAll(".card").forEach((c) => {
      const on = c.dataset.key === String(key);
      c.classList.toggle("selected", on);
      c.setAttribute("aria-checked", on ? "true" : "false");
    });
  }

  function journeyByKey(k) { return S.JOURNEYS.find((j) => j.key === k); }
  function currentJourney() { return journeyByKey(state.journey); }
  function itemsFor(j) {
    if (!j.sources) return [];
    if (!itemCache[j.key]) itemCache[j.key] = C.buildItems(D, j.sources);
    return itemCache[j.key];
  }
  function currentItems() { return itemsFor(currentJourney()); }
  function customItem() {
    const rate = $("customRate").value === "" ? null : num("customRate");
    return { id: "custom", name: $("customName").value.trim() || "Other goods (manual rate)", group: "Manual rate",
      covers: rate === null ? [] : [{ label: "Manual rate", rate }], note: "", reconstructed: false, referral: false, custom: true };
  }
  function currentItem() {
    if (state.custom) return customItem();
    return state.itemId ? currentItems().find((it) => it.id === state.itemId) || null : null;
  }
  function hasGoods() { return state.custom || !!state.itemId; }

  // Sum insured in Tk from the value step
  function sumInsured() {
    const fx = currency() === "BDT" ? 1 : num("fxRate");
    const uplift = !$("upliftWrap").classList.contains("hidden") && $("chkUplift").checked ? 10 : 0;
    return C.sumInsuredFromInvoice(num("invoiceAmount"), fx, uplift);
  }
  function siBasisText() {
    const amt = num("invoiceAmount");
    if (!amt) return "";
    const cur = currency();
    const uplift = !$("upliftWrap").classList.contains("hidden") && $("chkUplift").checked;
    const base = cur === "BDT" ? fmtMoney0(amt) : `${cur} ${amt.toLocaleString("en-US", { maximumFractionDigits: 2 })} × Tk ${num("fxRate")}`;
    return base + (uplift ? " + 10%" : "");
  }

  // ---------------------------------------------------------------------
  // INIT
  // ---------------------------------------------------------------------
  function init() {
    $("brandMark").innerHTML = brandLockupHTML("#ffffff", "#17b8ad", "#ffffff", "#17b8ad", 30);
    $("tariffMeta").textContent = `Source: ${D.meta.title}, effective ${D.meta.effectiveDate.split("-").reverse().join(".")}, approved by IDRA. Rates in % of the sum insured.`;

    // Step 1: journeys
    const main = S.JOURNEYS.filter((j) => !j.other);
    buildCards($("journeyCards"), main.map((j) => ({ key: j.key, label: j.label, desc: j.desc })), state.journey, (k) => setJourney(k));
    S.JOURNEYS.filter((j) => j.other).forEach((j) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip"; b.dataset.key = j.key; b.textContent = j.label; b.setAttribute("aria-description", j.desc);
      b.addEventListener("click", () => { markCards($("journeyCards"), null); setJourney(j.key); });
      $("otherJourneys").appendChild(b);
    });

    // Step 2: hull + shut-out controls
    const H = D.sections.inlandHull;
    buildCards($("hullConstrCards"), [
      { key: "steel", label: "Steel or iron", desc: "Cargo vessels, coasters, tankers, trawlers" },
      { key: "wood", label: "Wooden or fibreglass", desc: "Engine boats, country boats, fishing boats" }
    ], state.hullConstr, (k) => { state.hullConstr = k; applyHullUI(); recompute(); });
    buildCards($("hullCoverCards"), [
      { key: "TLO", label: "Total loss only", desc: "Pays if the vessel is lost or not worth repairing, plus sue, labour & salvage costs", recommended: false },
      { key: "TC", label: "Total loss + damage", desc: "Inland Time Clauses (TC Hull): also pays for repairs after an accident" }
    ], state.hullCover, (k) => { state.hullCover = k; recompute(); });
    fillSelect($("hullSteelCat"), Object.keys(H.steelVessels).filter((k) => H.steelVessels[k].rows).map((k) => ({ key: k, label: H.steelVessels[k].label })), "poweredExclFishingTankers");
    fillSelect($("hullWoodCat"), Object.keys(H.woodenVessels).map((k) => ({ key: k, label: H.woodenVessels[k].label.split(" — ")[0] })), "poweredInclFishing");
    fillSelect($("hullPeriod"), H.shortPeriodScale.slice().reverse().map((s) => ({ key: s.upToMonths, label: s.upToMonths === 12 ? "1 year" : `${s.upToMonths} month${s.upToMonths > 1 ? "s" : ""} (${s.pctOfAnnual}% of the yearly rate)` })), 12);
    fillHullAges();
    buildCards($("shutOutCards"), D.sections.shutOutCargo.rules.map((r) => ({
      key: r.key,
      label: r.key === "storage" ? "Waiting in storage for another ship" : "Coming back by lighter or barge",
      desc: `${r.ratePctOfOriginal}% of the original rate, ${r.per}`
    })), state.shutOut, (k) => { state.shutOut = k; applyShutOutUI(); recompute(); });

    // Step 3: value
    fillSelect($("currencySelect"), S.CURRENCIES, "BDT");

    // Step 4 extras
    fillSelect($("vesselAge"), D.vesselAgeLoading.bands.map((b, i) => ({ key: i,
      label: b.band + (b.surchargePct ? ` (+${b.surchargePct}%)` : b.surchargePct === null ? " (refer to the insurer)" : " (no loading)") })), 0);
    $("warRate").value = D.warSrcc.defaultRatePct;
    $("vatPct").value = D.generalRules.vat.pct;

    // (i) icons
    document.querySelectorAll(".info[data-info]").forEach((el) => wireInfo(el, S.INFO[el.dataset.info]));
    document.addEventListener("click", (e) => { if (tipOwner && !e.target.closest(".info")) hideTip(); });
    window.addEventListener("scroll", hideTip, { passive: true });

    $("invoiceAmount").addEventListener("input", formatMoneyInput);
    $("currencySelect").addEventListener("change", () => { formatMoneyInput($("invoiceAmount")); applyCurrencyUI(); recompute(); });
    $("chkUplift").addEventListener("change", () => { state.upliftTouched = true; });
    $("hullSteelCat").addEventListener("change", () => { fillHullAges(); recompute(); });
    $("hullWoodCat").addEventListener("change", () => { fillHullAges(); recompute(); });
    $("hullSteelAge").addEventListener("change", applyHullUI);
    $("customRate").addEventListener("input", () => { renderCoverCards(); });

    wireCombo();

    // Any change in the inputs panel recomputes
    const inputs = document.querySelector(".inputs");
    inputs.addEventListener("input", (e) => { if (e.target.id !== "itemSearchInput") recompute(); });
    inputs.addEventListener("change", (e) => { if (e.target.id !== "itemSearchInput") recompute(); });

    $("resetBtn").addEventListener("click", () => window.location.reload());
    $("printQuoteBtn").addEventListener("click", printQuotation);
    $("downloadQuoteBtn").addEventListener("click", downloadQuotation);
    $("invoiceUpload").addEventListener("change", onInvoiceFileChosen);
    $("invoiceRemoveBtn").addEventListener("click", clearInvoicePreview);

    setJourney(state.journey);
  }

  // ---------------------------------------------------------------------
  // STEP 1 — JOURNEY
  // ---------------------------------------------------------------------
  function setJourney(key) {
    state.journey = key;
    state.chip = null; state.itemId = null; state.custom = false; state.coverIdx = null;
    const j = currentJourney();
    if (!j.other) markCards($("journeyCards"), key);
    document.querySelectorAll("#otherJourneys .chip").forEach((c) => c.classList.toggle("selected", c.dataset.key === key));
    hideFollowUp();
    $("customRateGroup").classList.add("hidden");
    $("itemSearchInput").value = ""; $("itemNote").textContent = "";
    buildQuickChips();
    updatePicked();
    applyJourneyUI();
    recompute();
  }

  function applyJourneyUI() {
    const j = currentJourney();
    const cargo = j.kind === "cargo";
    $("stepGoods").classList.toggle("hidden", !cargo);
    $("stepHull").classList.toggle("hidden", j.kind !== "hull");
    $("stepShutOut").classList.toggle("hidden", j.kind !== "shutOut");
    $("stepCover").classList.toggle("hidden", !cargo);
    $("policyTypeSection").classList.toggle("hidden", !cargo);

    $("valueTitle").textContent = j.kind === "hull" ? "How much is the vessel worth?" : j.kind === "shutOut" ? "How much is the shut-out cargo worth?" : "How much are the goods worth?";
    $("amountLabel").textContent = j.kind === "hull" ? "Vessel value" : j.kind === "shutOut" ? "Cargo value" : "Invoice value";
    $("itemSearchInput").placeholder = j.key === "specie" ? "Or type to search" : "Or type to search, e.g. cement, frozen fish, mobile phones…";

    // Add 10% only for traded cargo; preselected where banks usually ask for it, unless the user changed it
    $("upliftWrap").classList.toggle("hidden", !cargo || j.key === "specie");
    if (!state.upliftTouched) $("chkUplift").checked = !!j.uplift;

    // Extras
    $("warCard").classList.toggle("hidden", !j.war);
    if (!j.war) $("chkWar").checked = false;
    $("shipCard").classList.toggle("hidden", !j.sea);
    if (!j.sea) { $("chkOnDeck").checked = false; $("vesselAge").value = "0"; }
    $("extensionCard").classList.toggle("hidden", !j.extension);
    if (j.extension) {
      const r = D.generalRules.extensionOfCoverRules[j.extension];
      const max = r.maxExtensionDays ? Math.round(r.maxExtensionDays / r.extensionBlockDays) : r.maxExtensionWeeks;
      const opts = [{ key: 0, label: `None: standard period` }];
      for (let i = 1; i <= max; i++) {
        opts.push({ key: i, label: `${i * r.extensionBlockDays} more days (+${r.extraPremiumPctFlat !== undefined ? fmtRate(r.extraPremiumPctFlat * i) : (r.extraPremiumPctOfTariff * i) + "% of the tariff rate"})` });
      }
      fillSelect($("extensionSelect"), opts, 0);
    }
    $("periodNote").textContent = j.period ? "Cover period: " + j.period : "";
    applyCurrencyUI();
    applyHullUI();
    applyShutOutUI();
  }

  function applyCurrencyUI() {
    const cur = currency();
    $("fxRow").classList.toggle("hidden", cur === "BDT");
    $("fxLabel").textContent = `Exchange rate (Tk per 1 ${cur})`;
  }

  // ---------------------------------------------------------------------
  // STEP 2 — GOODS (quick picks + search across the journey's tariff schedules)
  // ---------------------------------------------------------------------
  function buildQuickChips() {
    const wrap = $("quickChips");
    wrap.innerHTML = "";
    (S.QUICK_PICKS[state.journey] || []).forEach((q, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip"; b.textContent = q.label;
      b.addEventListener("click", () => onChip(i));
      wrap.appendChild(b);
    });
  }
  function markChip(i) {
    state.chip = i;
    document.querySelectorAll("#quickChips .chip").forEach((c, j) => c.classList.toggle("selected", j === i));
  }
  function onChip(i) {
    const q = S.QUICK_PICKS[state.journey][i];
    markChip(i);
    if (q.item) { hideFollowUp(); selectRef(q.item, true); return; }
    const fu = $("followUp");
    fu.innerHTML = `<div class="field-label small">${esc(q.question.text)}</div>`;
    q.question.options.forEach((o) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "option-btn"; b.textContent = o.label;
      b.addEventListener("click", () => {
        fu.querySelectorAll(".option-btn").forEach((x) => x.classList.toggle("selected", x === b));
        selectRef(o.item, true);
      });
      fu.appendChild(b);
    });
    fu.classList.remove("hidden");
    state.itemId = null; setCustom(false, true);
    updatePicked(); recompute();
  }
  function hideFollowUp() { $("followUp").classList.add("hidden"); $("followUp").innerHTML = ""; }
  function selectRef(ref, fromChip) {
    const it = C.findItem(currentItems(), ref);
    if (!it) { console.warn("Quick pick not found in tariff data:", ref); return; }
    pickItem(it.id, fromChip);
  }
  function setCustom(on, silent) {
    $("customRateGroup").classList.toggle("hidden", !on);
    state.custom = on;
    if (on) { state.itemId = null; state.coverIdx = 0; $("itemSearchInput").value = ""; $("itemNote").textContent = ""; }
    if (!silent) { updatePicked(); recompute(); }
  }
  function pickItem(id, fromChip) {
    setCustom(false, true);
    state.itemId = id;
    const it = currentItem();
    state.coverIdx = C.pickCover(it.covers, state.coverLabel);
    $("itemSearchInput").value = fromChip ? "" : it.name;
    const notes = [];
    if (it.note) notes.push(it.note);
    if (it.reconstructed) notes.push("⚠ This rate comes from a damaged part of the source tariff. Confirm it before quoting.");
    $("itemNote").textContent = notes.join(" ");
    $("itemSearchDropdown").classList.add("hidden");
    updatePicked();
    recompute();
  }
  function updatePicked() {
    const pl = $("pickedLine");
    const it = state.custom ? null : currentItem();
    if (it) {
      const chipLabel = state.chip !== null ? S.QUICK_PICKS[state.journey][state.chip].label : null;
      pl.innerHTML = `<span class="picked-tick">✓</span> ${chipLabel ? `<strong>${esc(chipLabel)}</strong>. ` : ""}Tariff item: ${chipLabel ? esc(it.name) : `<strong>${esc(it.name)}</strong>`}<div class="combo-sub">${esc(it.group)}</div>`;
      pl.classList.remove("hidden");
    } else pl.classList.add("hidden");
  }

  function wireCombo() {
    const input = $("itemSearchInput");
    input.addEventListener("focus", () => renderDropdown(input.value));
    input.addEventListener("click", () => renderDropdown(input.value));
    input.addEventListener("input", () => renderDropdown(input.value));
    input.addEventListener("keydown", (e) => {
      const opts = Array.from($("itemSearchDropdown").querySelectorAll(".combo-option"));
      let i = opts.findIndex((o) => o.classList.contains("active"));
      if (e.key === "ArrowDown") { e.preventDefault(); i = Math.min(opts.length - 1, i + 1); highlight(opts, i); }
      else if (e.key === "ArrowUp") { e.preventDefault(); i = Math.max(0, i - 1); highlight(opts, i); }
      else if (e.key === "Enter") { e.preventDefault(); if (opts[i]) opts[i].dispatchEvent(new MouseEvent("mousedown")); }
      else if (e.key === "Escape") { closeDropdown(); }
    });
    document.addEventListener("click", (e) => { if (!e.target.closest(".combo-wrap")) closeDropdown(); });
  }
  function highlight(opts, i) {
    opts.forEach((o, j) => o.classList.toggle("active", j === i));
    if (opts[i]) opts[i].scrollIntoView({ block: "nearest" });
  }
  function termMatches(term, hay) {
    return [term].concat(S.SEARCH_SYNONYMS[term] || []).some((v) => hay.includes(v));
  }
  function renderDropdown(filter) {
    const dd = $("itemSearchDropdown");
    dd.innerHTML = "";
    const terms = filter.toLowerCase().split(/[\s,/]+/).filter(Boolean);
    let count = 0;
    currentItems().forEach((it) => {
      const hay = (it.name + " " + it.group).toLowerCase();
      if (!terms.every((t) => termMatches(t, hay))) return;
      const d = document.createElement("div");
      d.className = "combo-option";
      d.innerHTML = `${esc(it.name)}<div class="combo-sub">${esc(it.group)}${it.reconstructed ? " · ⚠ check rate" : ""}${it.referral ? " · no tariff rate" : ""}</div>`;
      d.addEventListener("mousedown", (e) => { e.preventDefault(); markChip(null); hideFollowUp(); pickItem(it.id); });
      dd.appendChild(d);
      count++;
    });
    if (!count) dd.insertAdjacentHTML("beforeend", `<div class="combo-empty">No match. Try another word, or enter a rate manually below.</div>`);
    const custom = document.createElement("div");
    custom.className = "combo-option combo-custom";
    custom.textContent = "Can't find it? Enter a rate manually";
    custom.addEventListener("mousedown", (e) => { e.preventDefault(); markChip(null); hideFollowUp(); setCustom(true); closeDropdown(); $("customRate").focus(); });
    dd.appendChild(custom);
    dd.classList.remove("hidden");
  }
  function closeDropdown() {
    $("itemSearchDropdown").classList.add("hidden");
    const it = state.custom ? null : currentItem();
    $("itemSearchInput").value = it && state.chip === null ? it.name : "";
  }

  // ---------------------------------------------------------------------
  // STEP 2 — HULL / SHUT-OUT
  // ---------------------------------------------------------------------
  function fillHullAges() {
    const H = D.sections.inlandHull;
    const steel = H.steelVessels[$("hullSteelCat").value];
    const prevSteel = $("hullSteelAge").value;
    fillSelect($("hullSteelAge"), steel.rows.map((r, i) => ({ key: i, label: r.ageBand }))
      .concat([{ key: "over30", label: "Over 30 up to 45 years" }, { key: "over45", label: "Over 45 years" }]), prevSteel || 0);
    const wood = H.woodenVessels[$("hullWoodCat").value];
    fillSelect($("hullWoodAge"), (wood.rows || [{ ageBand: "Up to 10 years" }]).map((r, i) => ({ key: i, label: r.ageBand }))
      .concat([{ key: "over", label: wood.rows ? "Over 15 years" : "Over 10 years" }]), 0);
    fillSelect($("hullWoodValue"), wood.valueBands.map((v, i) => ({ key: i, label: v })), 0);
  }
  function applyHullUI() {
    const steel = state.hullConstr === "steel";
    $("hullSteel").classList.toggle("hidden", !steel);
    $("hullWood").classList.toggle("hidden", steel);
    $("hullSteelExtras").classList.toggle("hidden", !steel);
    $("hullExactAgeWrap").classList.toggle("hidden", $("hullSteelAge").value !== "over30");
  }
  function applyShutOutUI() {
    $("shutOutPeriodsWrap").classList.toggle("hidden", state.shutOut !== "storage");
  }

  // ---------------------------------------------------------------------
  // STEP 4 — COVER CARDS (built from the chosen item's tariff covers)
  // ---------------------------------------------------------------------
  function renderCoverCards() {
    const wrap = $("coverCards");
    const it = currentItem();
    const covers = it ? it.covers : [];
    $("coverEmpty").classList.toggle("hidden", covers.length > 0);
    if (it && it.referral) $("coverEmpty").textContent = "The tariff has no fixed rate for this. Refer it to the Central Rating Committee (IDRA), or enter the rate manually.";
    else if (state.custom) $("coverEmpty").textContent = "Enter the rate in step 2.";
    else $("coverEmpty").textContent = "Choose the goods in step 2 to see the covers the tariff offers for them.";
    if (!covers.length) { wrap.innerHTML = ""; return; }
    if (state.coverIdx === null || state.coverIdx >= covers.length) state.coverIdx = C.pickCover(covers, state.coverLabel);
    const si = sumInsured();
    const best = C.pickCover(covers, null);
    const cards = covers.map((c, i) => {
      const info = C.coverInfo(c.label);
      return {
        key: String(i), label: info.name, recommended: covers.length > 1 && i === best,
        tag: (info.name.includes(c.label) ? "" : c.label + " · ") + fmtRate(c.rate),
        desc: (si > 0 ? `About ${fmtMoney0(si * c.rate / 100)} before VAT` : "") + (c.note && !/Schedule 1A/.test(c.note) ? (si > 0 ? ". " : "") + c.note : ""),
        info: info.desc || null
      };
    });
    buildCards(wrap, cards, String(state.coverIdx), (k) => {
      state.coverIdx = Number(k); state.coverLabel = covers[state.coverIdx].label; recompute();
    });
  }

  // ---------------------------------------------------------------------
  // CALCULATION
  // ---------------------------------------------------------------------
  function excessWarnings(itemName) {
    const out = [];
    const n = itemName.toLowerCase();
    D.generalRules.compulsoryExcess.forEach((ex) => {
      const t = ex.appliesTo.toLowerCase();
      if ((t.includes("vegetable oil") && n.includes("vegetable oil")) ||
          (t.includes("motor vehicle") && n.includes("motor vehicle")) ||
          (t.includes("yarn") && (n.includes("yarn") || n.includes("silk")))) {
        out.push(`Compulsory excess: ${ex.appliesTo}, ${ex.excessPct ? ex.excessPct + "% of the " + ex.basis : "Tk " + C.formatBDT(ex.excessAmount) + " " + ex.basis}.`);
      }
    });
    return out;
  }

  function docKeys(j, it, extras) {
    const keys = ["common"].concat(j.docs || []);
    const text = it ? (it.name + " " + it.group) : "";
    if (/BGMEA|BKMEA|BTMA|SME|export.oriented|EPZ|BOI/i.test(text)) keys.push("exportOrientedIndustry");
    if (/motor vehicle|motor cycle|by-cycle|bi-cycle/i.test(text)) keys.push("motorVehicle");
    if (/tea tariff/i.test(text)) keys.push("tea");
    if (/jute & jute goods/i.test(text)) keys.push("juteExport");
    if (extras.onDeck || extras.vesselIdx > 0) keys.push("onDeckOrVesselAge");
    if (extras.war) keys.push("warSrccOptIn");
    const seen = new Set();
    return keys.flatMap((k) => D.documentRequirements[k] || []).filter((d) => !seen.has(d) && seen.add(d));
  }

  function compute() {
    const j = currentJourney();
    const si = sumInsured();
    const warnings = [];
    let q, itemName, group, coverName = "", coverClause = "", extras = { onDeck: false, vesselIdx: 0, war: false }, it = null;

    if (j.kind === "cargo") {
      it = currentItem();
      if (!it) return null;
      if (state.custom && !it.covers.length) return { error: "Enter the marine rate for these goods in step 2." };
      if (it.referral) return { error: `The tariff has no fixed rate for "${it.name}". ${it.note || "Refer it to the Central Rating Committee (IDRA)."} You can enter a rate with "Can't find it? Enter a rate manually".` };
      if (si <= 0) return { error: "missing-si" };
      const cover = it.covers[state.coverIdx] || it.covers[0];
      itemName = it.name; group = it.group;
      coverName = C.coverInfo(cover.label).name; coverClause = coverName.includes(cover.label) ? "" : cover.label;

      let onDeck = j.sea && $("chkOnDeck").checked;
      if (onDeck && /motor vehicle/i.test(it.name)) {
        onDeck = false;
        warnings.push("Cars have their own on-deck rate in the tariff (Schedule 1C), so the double rate is not added. Pick \"On deck\" under Cars (CBU) instead.");
      }
      const vesselIdx = j.sea ? Number($("vesselAge").value) || 0 : 0;
      const war = j.war && $("chkWar").checked;
      const blocks = j.extension ? Number($("extensionSelect").value) || 0 : 0;
      extras = { onDeck, vesselIdx, war };
      q = C.cargoQuote({
        si, item: it, cover, onDeck, onDeckMultiplier: D.generalRules.onDeckMultiplier,
        vesselBand: vesselIdx > 0 ? D.vesselAgeLoading.bands[vesselIdx] : null,
        extension: blocks ? { rule: D.generalRules.extensionOfCoverRules[j.extension], blocks } : null,
        warRate: war ? num("warRate") : 0,
        minPremium: $("policyType").value === "declaration" ? D.generalRules.minimumPremiumDeclarationUnderOpenPolicy : D.generalRules.minimumPremiumSpecificPolicy
      });

      if (it.note) warnings.push(it.note);
      if (cover.note && !/Schedule 1A/.test(cover.note)) warnings.push(`${coverName}: ${cover.note}.`);
      if (it.reconstructed) warnings.push("This rate comes from a part of the source tariff that was damaged in the scan. Confirm it against the printed tariff before quoting.");
      if (/^import/.test(j.key)) excessWarnings(it.name).forEach((w) => warnings.push(w));
      if (it.id.startsWith("importWaterborne.bulkShipment")) {
        warnings.push(D.sections.importWaterborne.schedules.bulkShipment.note);
        if (/Rice & Wheat/.test(it.name)) warnings.push(D.sections.importWaterborne.schedules.bulkShipment.conditionsForItem12);
      }
      if (it.id.startsWith("importWaterborne.exportOrientedIndustries")) warnings.push(D.sections.importWaterborne.schedules.exportOrientedIndustries.termsNote);
      if (j.key === "importLand") warnings.push(D.sections.importLandborne.note);
      if (j.key === "inlandRoad" && it.id.startsWith("inlandTariff")) warnings.push(D.sections.inlandTariff.note);
      if (/jute & jute goods/i.test(it.group)) warnings.push(D.sections.juteExport.note);
      if (j.key === "specie") D.sections.specie.rules.slice(1).forEach((r) => warnings.push(r));
      if (war) warnings.push(D.warSrcc.note);
      if (!war && j.war && /^(import|export)/.test(j.key)) warnings.push("War & strikes cover is not included. Banks usually ask for it on L/C shipments: add it under step 4.");
      warnings.push("The tariff rates are fixed: no discount is allowed on them.");
    } else if (j.kind === "hull") {
      itemName = "Inland vessel hull"; group = D.sections.inlandHull.label;
      q = C.hullQuote(D.sections.inlandHull, {
        si, constr: state.hullConstr, steelCat: $("hullSteelCat").value, age: $("hullSteelAge").value, exactAge: $("hullExactAge").value,
        cover: state.hullCover, woodCat: $("hullWoodCat").value, woodAge: $("hullWoodAge").value, woodValue: $("hullWoodValue").value,
        claimRatio: num("hullClaimRatio"), trading: $("hullTrading").checked, periodMonths: Number($("hullPeriod").value), fleetCount: num("hullFleet")
      });
      if (q.error) return q.error === "missing-si" ? { error: "missing-si" } : { error: q.error };
      itemName = q.label;
      coverName = state.hullConstr === "wood" || state.hullCover === "TLO" ? "Total loss only (with sue, labour & salvage)" : "Total loss + damage (TC Hull)";
      q.warnings.push(D.sections.inlandHull.installments);
    } else {
      const rule = D.sections.shutOutCargo.rules.find((r) => r.key === state.shutOut);
      itemName = rule.item; group = D.sections.shutOutCargo.label;
      q = C.shutOutQuote(rule, { si, origRate: num("shutOutOrigRate"), periods: num("shutOutPeriods") });
      if (q.error) return { error: q.error };
      coverName = "Extension of the inland transit policy";
      warnings.push(D.sections.shutOutCargo.note);
    }

    (q.warnings || []).forEach((w) => warnings.push(w));
    const vatPct = num("vatPct");
    const stamp = C.marineStampDuty(si);
    const { vat, total } = C.totalPayable(q.netPremium, vatPct, stamp);
    return {
      kind: j.kind, journey: j.label, itemName, group, coverName, coverClause,
      si, siBasis: siBasisText(), lines: q.lines, netPremium: q.netPremium, minApplied: !!q.minApplied,
      vatPct, vat, total, stamp, stampLabel: C.stampLabel(),
      warnings: warnings.filter(Boolean), docs: docKeys(j, it, extras),
      policyType: j.kind === "cargo" ? $("policyType").selectedOptions[0].textContent.split(":")[0] : (j.kind === "hull" ? $("hullPeriod").selectedOptions[0].textContent.split(" (")[0] : "Extension")
    };
  }

  // ---------------------------------------------------------------------
  // RENDER
  // ---------------------------------------------------------------------
  function recompute() {
    const j = currentJourney();
    $("warOpts").classList.toggle("hidden", !$("chkWar").checked);

    const si = sumInsured();
    $("siTotalAmount").textContent = fmtMoney0(si);
    $("siTotalWords").textContent = si > 0 ? (currency() !== "BDT" || $("chkUplift").checked && !$("upliftWrap").classList.contains("hidden") ? siBasisText() + " = " : "") + amountInWords(si) : "";
    $("siTotalBox").classList.toggle("empty", si <= 0);
    if (j.kind === "cargo") renderCoverCards();

    const ready = j.kind !== "cargo" || hasGoods();
    const res = ready ? compute() : null;
    lastResult = res && !res.error ? res : null;

    $("mobileTotalBar").classList.toggle("hidden", !lastResult);
    if (lastResult) $("mobileTotal").textContent = fmtMoney0(lastResult.total);

    if (!res || res.error) {
      $("resultsEmpty").classList.remove("hidden");
      $("resultsContent").classList.add("hidden");
      if (res && res.error && res.error !== "missing-si") {
        $("resultsEmpty").innerHTML = `<p>${esc(res.error)}</p>`;
      } else {
        const fxMissing = currency() !== "BDT" && num("invoiceAmount") > 0 && !(num("fxRate") > 0);
        const todo = j.kind === "cargo"
          ? [[hasGoods(), "Choose what you are shipping (step 2)"], [si > 0, fxMissing ? "Enter the exchange rate (step 3)" : "Enter what the goods are worth (step 3)"]]
          : j.kind === "hull" ? [[true, "Describe the vessel (step 2)"], [si > 0, "Enter what the vessel is worth (step 3)"]]
          : [[num("shutOutOrigRate") > 0, "Enter the original policy rate (step 2)"], [si > 0, "Enter what the cargo is worth (step 3)"]];
        $("resultsEmpty").innerHTML = `<p class="empty-lead">Your price will appear here.</p><ul class="todo-list">${todo.map(([done, t]) => `<li class="${done ? "done" : ""}">${done ? "✓" : "○"} ${esc(t)}</li>`).join("")}</ul><p class="muted">${j.kind === "cargo" ? "Step 4 picks the widest cover the tariff offers for your goods. Change it if you want something cheaper." : "Everything else starts on the most common answer."}</p>`;
      }
      return;
    }
    $("resultsEmpty").classList.add("hidden");
    $("resultsContent").classList.remove("hidden");
    $("breakdownTable").innerHTML = breakdownRowsHTML(res);
    $("totalPayable").textContent = fmtMoney(res.total);
    $("totalSub").textContent = (res.kind === "hull" ? res.policyType : "For this shipment") + " · incl. VAT & stamp duty";
    const what = res.kind === "cargo" && state.chip !== null && !state.custom ? S.QUICK_PICKS[state.journey][state.chip].label : res.itemName;
    $("assumptionLine").innerHTML = `Based on: <strong>${esc(what)}</strong>, ${esc(res.journey.toLowerCase())}, ${esc(res.coverName.replace(/^\w/, (c) => c.toLowerCase()))}, sum insured ${esc(fmtMoney0(res.si))}.`;

    const wb = $("warningsBox");
    if (res.warnings.length) {
      wb.innerHTML = `<strong>Good to know: conditions from the tariff</strong><ul>${res.warnings.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>`;
      wb.classList.remove("hidden");
    } else wb.classList.add("hidden");
    $("docsList").innerHTML = res.docs.map((d) => `<li>${esc(d)}</li>`).join("");
  }

  function breakdownRowsHTML(res) {
    let h = `<tr><th>Cover</th><th class="amount">Sum insured</th><th class="amount">Rate</th><th class="amount">Premium</th></tr>`;
    let lastSection = null;
    res.lines.forEach((l) => {
      if (l.section !== lastSection) {
        h += `<tr class="section-head"><td colspan="4">${esc(l.section)}</td></tr>`;
        lastSection = l.section;
      }
      h += `<tr><td>${esc(l.peril)}${l.detail ? `<div class="muted" style="font-size:11.5px;color:var(--muted);">${esc(l.detail)}</div>` : ""}</td>
        <td class="amount">${l.basis !== null ? fmtMoney0(l.basis) : ""}</td>
        <td class="amount">${l.rate !== null ? fmtRate(l.rate) : ""}</td>
        <td class="amount">${l.premium < 0 ? "−" + fmtMoney(-l.premium) : fmtMoney(l.premium)}</td></tr>`;
    });
    h += `<tr class="subtotal"><td colspan="3">Net premium</td><td class="amount">${fmtMoney(res.netPremium)}</td></tr>`;
    h += `<tr><td colspan="3">VAT @ ${res.vatPct}% on net premium</td><td class="amount">${fmtMoney(res.vat)}</td></tr>`;
    h += `<tr id="stampRow"><td colspan="3">${esc(res.stampLabel)}<div class="muted" style="font-size:11.5px;color:var(--muted);">Tk 20 up to Tk 1,00,000 sum insured, + Tk 10 per further Tk 1,00,000 or part. No VAT.</div></td><td class="amount">${fmtMoney(res.stamp)}</td></tr>`;
    return h;
  }

  // ---------------------------------------------------------------------
  // QUOTATION (print / download) — same approach as the Fire calculator
  // ---------------------------------------------------------------------
  function genQuoteRef() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `BMF-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  function quotationHTML(res) {
    const ref = genQuoteRef();
    const insured = $("quoteInsuredName").value.trim();
    const cargoDesc = $("quoteCargoDesc").value.trim();
    const voyage = $("quoteVoyage").value.trim();
    const preparedBy = $("quotePreparedBy").value.trim();
    const fmtD = (d) => d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
    const today = new Date();
    const validUntil = new Date(today.getTime() + 15 * 24 * 60 * 60 * 1000);

    return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Bimafy Marine Quotation ${ref}</title>
<style>
  body{font-family:-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#1c2a3a;margin:32px;font-size:13px;line-height:1.45}
  .head{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #17b8ad;padding-bottom:12px;margin-bottom:18px}
  .brand{display:flex;align-items:center;gap:10px}.brand-wordmark{font-weight:800;font-size:24px;letter-spacing:-.5px}
  h1{font-size:18px;color:#1c2f5e;margin:0}.meta{text-align:right;font-size:12px;color:#64748b}
  h2{font-size:13px;color:#1c2f5e;text-transform:uppercase;letter-spacing:.04em;margin:20px 0 6px;border-bottom:1px solid #dde3ea;padding-bottom:4px}
  table{width:100%;border-collapse:collapse}td,th{padding:6px 4px;border-bottom:1px solid #eef1f5;vertical-align:top}
  th{text-align:left;font-size:11px;color:#64748b;text-transform:uppercase}.r{text-align:right;white-space:nowrap}
  .sub{color:#64748b;font-size:11px}.tot td{font-weight:700;border-top:2px solid #1c2f5e;font-size:15px}
  .kv td:first-child{color:#64748b;width:32%}ul{padding-left:18px}li{margin-bottom:4px;font-size:12px}
  .sign-row{display:flex;justify-content:space-between;margin-top:48px;font-size:12px}
  .sign-line{border-top:1px solid #333;width:220px;padding-top:6px;text-align:center;color:#64748b}
  .disc{font-size:11px;color:#64748b;margin-top:24px;border-top:1px solid #dde3ea;padding-top:8px}
  @media print{body{margin:14mm}}
</style></head><body>
<div class="head"><div class="brand">${brandLockupHTML("#1c2f5e", "#17b8ad", "#1c2f5e", "#17b8ad", 34)}</div>
<div class="meta"><h1>Marine Insurance Quotation</h1>Ref: ${ref}<br>Date: ${fmtD(today)} · Valid until: ${fmtD(validUntil)}</div></div>
<h2>Risk details</h2>
<table class="kv">
${insured ? `<tr><td>Insured</td><td>${esc(insured)}</td></tr>` : ""}
<tr><td>Journey</td><td>${esc(res.journey)}</td></tr>
${voyage ? `<tr><td>Voyage / route</td><td>${esc(voyage)}</td></tr>` : ""}
<tr><td>${res.kind === "hull" ? "Vessel" : "Goods"}</td><td>${esc(res.itemName)}${res.group ? `<div class="sub">${esc(res.group)}</div>` : ""}</td></tr>
${cargoDesc ? `<tr><td>Shipment</td><td>${esc(cargoDesc)}</td></tr>` : ""}
<tr><td>Cover</td><td>${esc(res.coverName)}${res.coverClause ? `<div class="sub">${esc(res.coverClause)}</div>` : ""}</td></tr>
<tr><td>Policy</td><td>${esc(res.policyType)}</td></tr>
<tr><td>Sum insured</td><td><strong>${fmtMoney0(res.si)}</strong>${res.siBasis && /×|\+/.test(res.siBasis) ? `<div class="sub">${esc(res.siBasis)}</div>` : ""}</td></tr>
</table>
<h2>Premium</h2>
<table>${breakdownRowsHTML(res).replace(/class="section-head"/g, 'style="background:#f4f6f9;font-weight:600"')}
<tr class="tot"><td colspan="3">Total payable</td><td class="r">${fmtMoney(res.total)}</td></tr></table>
${res.warnings.length ? `<h2>Conditions &amp; notes</h2><ul>${res.warnings.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>` : ""}
<h2>Documents required</h2><ul>${res.docs.map((d) => `<li>${esc(d)}</li>`).join("")}</ul>
<div class="sign-row"><div class="sign-line">Authorized signature</div><div class="sign-line">Company seal</div></div>
<p class="disc">This quotation is indicative and based on the rates of the Bangladesh Marine Tariff (effective 13.01.2020, IDRA). It is subject to underwriting acceptance, the declared shipment details, and all tariff warranties, excesses, conditions and exclusions. Valid for 15 days, or until the tariff is revised, whichever is earlier.${preparedBy ? ` Prepared by ${esc(preparedBy)}.` : ""}</p>
</body></html>`.replace(/class="amount"/g, 'class="r"').replace(/<div class="muted"[^>]*>/g, '<div class="sub">');
  }

  function printQuotation() {
    if (!lastResult) return;
    let iframe = document.getElementById("quotePrintFrame");
    if (!iframe) {
      iframe = document.createElement("iframe");
      iframe.id = "quotePrintFrame";
      iframe.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
      document.body.appendChild(iframe);
    }
    const doc = iframe.contentWindow.document;
    doc.open(); doc.write(quotationHTML(lastResult)); doc.close();
    setTimeout(() => { iframe.contentWindow.focus(); iframe.contentWindow.print(); }, 250);
  }

  function downloadQuotation() {
    if (!lastResult) return;
    const blob = new Blob([quotationHTML(lastResult)], { type: "text/html" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `Bimafy-Marine-Quotation-${genQuoteRef()}.html`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // ---------------------------------------------------------------------
  // PROFORMA INVOICE — local preview only, nothing is sent anywhere
  // ---------------------------------------------------------------------
  let invoiceObjectUrl = null;
  function onInvoiceFileChosen() {
    const file = $("invoiceUpload").files[0];
    if (!file) return;
    if (invoiceObjectUrl) URL.revokeObjectURL(invoiceObjectUrl);
    invoiceObjectUrl = URL.createObjectURL(file);
    $("invoiceFileName").textContent = file.name;
    const body = $("invoicePreviewBody");
    body.innerHTML = "";
    const el = document.createElement(file.type === "application/pdf" ? "iframe" : "img");
    el.src = invoiceObjectUrl;
    if (el.tagName === "IMG") el.alt = file.name;
    body.appendChild(el);
    $("invoicePreviewWrap").classList.remove("hidden");
  }
  function clearInvoicePreview() {
    $("invoiceUpload").value = "";
    if (invoiceObjectUrl) { URL.revokeObjectURL(invoiceObjectUrl); invoiceObjectUrl = null; }
    $("invoicePreviewBody").innerHTML = "";
    $("invoicePreviewWrap").classList.add("hidden");
  }

  // Exposed for testing in the console and tests/browser-tests.html
  window.__marineCalc = { compute, quotationHTML, breakdownRowsHTML, sumInsured, state: () => state, setJourney, pickItem, items: currentItems };

  document.addEventListener("DOMContentLoaded", init);
})();
