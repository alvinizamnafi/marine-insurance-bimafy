/* Bimafy Marine Insurance Premium Calculator — engine + UI
   Reads TARIFF_DATA (data/tariff-data.js) and drives index.html. */

(function () {
  "use strict";

  const D = TARIFF_DATA;
  const $ = (id) => document.getElementById(id);

  // ---------------------------------------------------------------------
  // BIMAFY LOGO — small geometric mark, recreated to match brand colors
  // (navy + teal). Used both in the app header and the downloadable quotation.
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
  // BUSINESS TYPE REGISTRY
  // ---------------------------------------------------------------------
  const BUSINESS_TYPES = [
    {
      key: "import", label: "Import Cargo",
      scope: "Goods entering Bangladesh from abroad.",
      modes: [
        { value: "waterborne", label: "Waterborne (by Steamer/Powered Vessel)", sectionKey: "importWaterborne", kind: "importWaterborneComposite" },
        { value: "landborne", label: "Landborne (Rail/Lorry/Truck — India, Nepal, Bhutan)", sectionKey: "importLandborne", kind: "scheduleRows" },
        { value: "airborne", label: "Airborne (Air Cargo)", sectionKey: "importAirborne", kind: "scheduleRows" }
      ],
      modifiers: { onDeckByMode: { waterborne: true }, vesselAgeByMode: { waterborne: true }, warSrcc: true, extensionKeyByMode: { waterborne: "importWaterborne", landborne: "importLandborneAirborne", airborne: "importLandborneAirborne" } },
      docs: ["importGeneral"]
    },
    {
      key: "export", label: "Export Cargo (other than Jute/Jute Goods & Tea)",
      scope: "Goods leaving Bangladesh (excl. Jute/Jute Goods and Tea, which have their own tariffs).",
      modes: [
        { value: "byShip", label: "By Ship", sectionKey: "exportTariff", kind: "rowsDirect", scheduleKey: "byShip" },
        { value: "byAir", label: "By Air", sectionKey: "exportTariff", kind: "rowsDirect", scheduleKey: "byAir" },
        { value: "byLand", label: "By Land (India, Nepal, Bhutan)", sectionKey: "exportTariff", kind: "rowsDirect", scheduleKey: "byLand" }
      ],
      modifiers: { onDeckByMode: {}, vesselAgeByMode: { byShip: true }, warSrcc: true, extensionKeyByMode: {} },
      docs: ["exportGeneral"]
    },
    { key: "jute", label: "Jute & Jute Goods (Export)", sectionKey: "juteExport", kind: "rowsOnly",
      modifiers: { onDeckByMode: {}, vesselAgeByMode: { _default: true }, warSrcc: true, extensionKeyByMode: {} },
      docs: ["exportGeneral", "juteExport"] },
    { key: "tea", label: "Tea", sectionKey: "tea", kind: "rowsOnly",
      modifiers: { onDeckByMode: {}, vesselAgeByMode: {}, warSrcc: true, extensionKeyByMode: {} },
      docs: ["exportGeneral", "tea"] },
    { key: "inlandTariff", label: "Domestic Inland Transit (Rail/Road)", sectionKey: "inlandTariff", kind: "scheduleRows",
      modifiers: { onDeckByMode: {}, vesselAgeByMode: {}, warSrcc: false, extensionKeyByMode: { _default: "inlandTariff" } },
      docs: ["inlandGeneral"] },
    { key: "inlandWaterborne", label: "Domestic Inland Cargo (Waterborne)", sectionKey: "inlandWaterborne", kind: "scheduleRows",
      modifiers: { onDeckByMode: {}, vesselAgeByMode: {}, warSrcc: false, extensionKeyByMode: { _default: "inlandWaterborne" } },
      docs: ["inlandGeneral"] },
    { key: "specie", label: "Bullion / Specie / Securities / Jewellery", sectionKey: "specie", kind: "rowsOnly",
      modifiers: { onDeckByMode: {}, vesselAgeByMode: {}, warSrcc: true, extensionKeyByMode: {} },
      docs: ["specie"] },
    { key: "shutOut", label: "Shut-Out Cargo (extension of cover)", sectionKey: "shutOutCargo", kind: "shutOut",
      docs: ["shutOutCargo"] },
    { key: "hull", label: "Inland Vessel Hull (insuring the vessel itself)", sectionKey: "inlandHull", kind: "hull",
      docs: ["inlandHull"] }
  ];

  // ---------------------------------------------------------------------
  // STATE
  // ---------------------------------------------------------------------
  let state = {
    businessKey: null,
    mode: null,
    scheduleKey: null,
    itemIndex: null,
    coverIndex: null,
    coverType: null, // ICC-A / ICC-B / ICC-C, for importWaterborne 'standard' only
    iwItemIndex: null // schedule1A item index, when coverType === 'ICC-A'
  };
  let lastResult = null; // most recent computed result, used by the quotation download

  // ---------------------------------------------------------------------
  // HELPERS
  // ---------------------------------------------------------------------
  function rowName(row) { return row.item || row.leg || row.ageBand || "Item"; }
  function fmtMoney(n) {
    if (n === null || n === undefined || isNaN(n)) return "—";
    return "Tk. " + n.toLocaleString("en-BD", { maximumFractionDigits: 2, minimumFractionDigits: 2 });
  }
  function fmtPct(n) { return (Math.round(n * 1000) / 1000) + "%"; }
  function showValueInputs(show) {
    $("sumInsuredGroup").classList.toggle("hidden", !show);
    $("modifiersGroup").classList.toggle("hidden", !show);
    $("invoiceGroup").classList.toggle("hidden", !show);
  }
  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }
  function currentBusinessType() { return BUSINESS_TYPES.find((b) => b.key === state.businessKey); }
  function currentMode() {
    const bt = currentBusinessType();
    if (!bt || !bt.modes) return null;
    return bt.modes.find((m) => m.value === state.mode) || null;
  }
  function currentSection() {
    const bt = currentBusinessType();
    if (!bt) return null;
    if (bt.modes) { const m = currentMode(); return m ? D.sections[m.sectionKey] : null; }
    return D.sections[bt.sectionKey];
  }
  function currentKind() {
    const bt = currentBusinessType();
    if (!bt) return null;
    if (bt.modes) { const m = currentMode(); return m ? m.kind : null; }
    return bt.kind;
  }

  // ---------------------------------------------------------------------
  // INIT
  // ---------------------------------------------------------------------
  function init() {
    const sel = $("businessType");
    const placeholder = el("option", null, "— choose —");
    placeholder.value = "";
    sel.appendChild(placeholder);
    BUSINESS_TYPES.forEach((bt) => {
      const o = el("option", null, bt.label);
      o.value = bt.key;
      sel.appendChild(o);
    });
    sel.addEventListener("change", onBusinessTypeChange);
    $("modeSelect").addEventListener("change", onModeChange);
    $("scheduleSelect").addEventListener("change", onScheduleChange);
    $("itemSelect").addEventListener("change", onItemChange);
    $("resetBtn").addEventListener("click", () => location.reload());

    [$("sumInsured"), $("onDeckCheck"), $("vesselAgeCheck"), $("vesselAgeBand"),
     $("warSrccCheck"), $("warSrccRate"), $("extensionCheck"), $("extensionPeriods"),
     $("stampDutyPct"), $("vatPct")].forEach((elx) => {
      elx.addEventListener("input", recompute);
      elx.addEventListener("change", recompute);
    });

    $("onDeckCheck").addEventListener("change", () => { recompute(); });
    $("vesselAgeCheck").addEventListener("change", () => { $("vesselAgeBand").classList.toggle("hidden", !$("vesselAgeCheck").checked); recompute(); });
    $("warSrccCheck").addEventListener("change", () => { $("warSrccRateRow").classList.toggle("hidden", !$("warSrccCheck").checked); recompute(); });
    $("extensionCheck").addEventListener("change", () => { $("extensionPeriods").classList.toggle("hidden", !$("extensionCheck").checked); recompute(); });

    $("stampDutyPct").value = D.generalRules.stampDuty.pct;
    $("vatPct").value = D.generalRules.vat.pct;
    $("warSrccRate").value = D.warSrcc.defaultRatePct;

    // Vessel age band select
    const vab = $("vesselAgeBand");
    D.vesselAgeLoading.bands.forEach((b, i) => {
      const o = el("option", null, b.band + (b.surchargePct != null ? ` (+${b.surchargePct}%)` : " (refer to underwriter)"));
      o.value = i;
      vab.appendChild(o);
    });

    $("tariffMeta").textContent = `${D.meta.title} — effective ${D.meta.effectiveDate} — issued by IDRA. Digitized for internal Bimafy use; verify reconstructed figures before binding.`;
    $("disclaimerText").textContent = D.meta.disclaimer;

    // Header brand lockup (teal + light navy, readable on the dark header bar)
    $("brandMark").innerHTML = brandLockupHTML("#2a447f", "#22d1c3", "#eaf3ff", "#22d1c3", 30);

    $("downloadQuotePdfBtn").addEventListener("click", () => openQuotationForPrint());
    $("downloadQuoteHtmlBtn").addEventListener("click", () => downloadQuotationHtml());

    // Searchable commodity combobox (see syncItemCombo / renderItemDropdown)
    const searchInput = $("itemSearchInput");
    searchInput.addEventListener("focus", () => renderItemDropdown(searchInput.value));
    searchInput.addEventListener("input", () => renderItemDropdown(searchInput.value));
    searchInput.addEventListener("keydown", (e) => {
      const options = [...$("itemSearchDropdown").querySelectorAll(".combo-option")];
      if (e.key === "ArrowDown") { e.preventDefault(); if (!options.length) return; comboActiveIndex = Math.min(comboActiveIndex + 1, options.length - 1); highlightCombo(options); }
      else if (e.key === "ArrowUp") { e.preventDefault(); if (!options.length) return; comboActiveIndex = Math.max(comboActiveIndex - 1, 0); highlightCombo(options); }
      else if (e.key === "Enter") { e.preventDefault(); if (comboActiveIndex >= 0 && options[comboActiveIndex]) options[comboActiveIndex].dispatchEvent(new Event("mousedown")); }
      else if (e.key === "Escape") { closeItemDropdown(); searchInput.blur(); }
    });
    searchInput.addEventListener("blur", () => { setTimeout(closeItemDropdown, 150); });

    // Stamp Duty basis toggle (Stamp Act 1899 slab vs custom flat %)
    $("stampModeSlab").addEventListener("change", updateStampModeUI);
    $("stampModeFlat").addEventListener("change", updateStampModeUI);
    updateStampModeUI();

    // Proforma invoice upload — local preview only, nothing is sent anywhere
    $("invoiceUpload").addEventListener("change", onInvoiceFileChosen);
    $("invoiceRemoveBtn").addEventListener("click", clearInvoicePreview);
  }

  function updateStampModeUI() {
    const isFlat = $("stampModeFlat").checked;
    $("stampFlatPctWrap").classList.toggle("hidden", !isFlat);
    recompute();
  }

  let invoiceObjectUrl = null;
  function onInvoiceFileChosen() {
    const file = $("invoiceUpload").files[0];
    if (!file) return;
    if (invoiceObjectUrl) URL.revokeObjectURL(invoiceObjectUrl);
    invoiceObjectUrl = URL.createObjectURL(file);
    $("invoiceFileName").textContent = file.name;
    const body = $("invoicePreviewBody");
    clear(body);
    if (file.type === "application/pdf") {
      body.appendChild(el("iframe", null)).src = invoiceObjectUrl;
    } else {
      const img = el("img"); img.src = invoiceObjectUrl; img.alt = file.name;
      body.appendChild(img);
    }
    $("invoicePreviewWrap").classList.remove("hidden");
  }
  function clearInvoicePreview() {
    $("invoiceUpload").value = "";
    if (invoiceObjectUrl) { URL.revokeObjectURL(invoiceObjectUrl); invoiceObjectUrl = null; }
    clear($("invoicePreviewBody"));
    $("invoicePreviewWrap").classList.add("hidden");
  }

  // ---------------------------------------------------------------------
  // LEVEL 1: BUSINESS TYPE
  // ---------------------------------------------------------------------
  function resetModifiers() {
    $("sumInsured").value = "";
    $("onDeckCheck").checked = false;
    $("vesselAgeCheck").checked = false; $("vesselAgeBand").classList.add("hidden");
    $("warSrccCheck").checked = false; $("warSrccRateRow").classList.add("hidden");
    $("extensionCheck").checked = false; $("extensionPeriods").classList.add("hidden");
  }

  function onBusinessTypeChange() {
    state.businessKey = $("businessType").value || null;
    state.mode = null; state.scheduleKey = null; state.itemIndex = null; state.coverIndex = null; state.coverType = null; state.iwItemIndex = null;
    resetModifiers();

    const bt = currentBusinessType();
    $("businessTypeScope").textContent = bt ? (bt.scope || "") : "";

    if (!bt) { hideDownstream(0); return; }

    if (bt.modes) {
      const modeSel = $("modeSelect");
      clear(modeSel);
      const ph = el("option", null, "— choose —"); ph.value = ""; modeSel.appendChild(ph);
      bt.modes.forEach((m) => { const o = el("option", null, m.label); o.value = m.value; modeSel.appendChild(o); });
      hideDownstream(2);
      $("modeGroup").classList.remove("hidden");
    } else {
      $("modeGroup").classList.add("hidden");
      proceedAfterModeKnown();
    }
  }

  function onModeChange() {
    state.mode = $("modeSelect").value || null;
    state.scheduleKey = null; state.itemIndex = null; state.coverIndex = null; state.coverType = null; state.iwItemIndex = null;
    resetModifiers();
    hideDownstream(2);
    if (!state.mode) { return; }
    proceedAfterModeKnown();
  }

  function proceedAfterModeKnown() {
    const kind = currentKind();
    hideDownstream(2);
    if (!kind) return;

    if (kind === "importWaterborneComposite") {
      renderScheduleSelect(currentSection().schedules);
      $("scheduleGroup").classList.remove("hidden");
    } else if (kind === "scheduleRows") {
      renderScheduleSelect(currentSection().schedules);
      $("scheduleGroup").classList.remove("hidden");
    } else if (kind === "rowsDirect") {
      const m = currentMode();
      const rows = currentSection().schedules[m.scheduleKey].rows;
      renderItemSelect(rows);
      $("itemGroup").classList.remove("hidden");
    } else if (kind === "rowsOnly") {
      const rows = currentSection().schedules.rows;
      renderItemSelect(rows);
      $("itemGroup").classList.remove("hidden");
    } else if (kind === "shutOut") {
      renderShutOutUI();
    } else if (kind === "hull") {
      renderHullUI();
    }
    renderModifiersVisibility();
    renderTaxGroup();
  }

  // ---------------------------------------------------------------------
  // LEVEL 3: SCHEDULE (importWaterborneComposite / scheduleRows kinds)
  // ---------------------------------------------------------------------
  function renderScheduleSelect(schedulesObj) {
    const sel = $("scheduleSelect");
    clear(sel);
    const ph = el("option", null, "— choose —"); ph.value = ""; sel.appendChild(ph);
    Object.keys(schedulesObj).forEach((k) => {
      const s = schedulesObj[k];
      const o = el("option", null, s.label + (s.confidence === "reconstructed" ? " ⚠" : ""));
      o.value = k;
      sel.appendChild(o);
    });
    $("scheduleLabel").textContent = "3. Rate schedule / category";
  }

  function onScheduleChange() {
    state.scheduleKey = $("scheduleSelect").value || null;
    state.itemIndex = null; state.coverIndex = null; state.coverType = null; state.iwItemIndex = null;
    hideDownstream(3);
    if (!state.scheduleKey) return;

    const kind = currentKind();
    if (kind === "importWaterborneComposite" && state.scheduleKey === "standard") {
      renderImportWaterborneStandardCoverType();
      return;
    }

    const section = currentSection();
    const schedule = section.schedules[state.scheduleKey];
    const rows = schedule.rows;
    renderItemSelect(rows);
    $("itemGroup").classList.remove("hidden");
  }

  // ---------------------------------------------------------------------
  // SPECIAL: IMPORT WATERBORNE "STANDARD" (Schedule 1 + 1A composite)
  // ---------------------------------------------------------------------
  function renderImportWaterborneStandardCoverType() {
    const wrap = $("coverTypeRadios");
    clear(wrap);
    const base = D.sections.importWaterborne.schedules.standard.base;
    const options = [
      { value: "ICC-A", label: `ICC-'A' (Wider Cover) — ${base.ICC_A_base}% + commodity-specific loadings (Schedule 1A)` },
      { value: "ICC-B", label: `ICC-'B' — flat ${base.ICC_B}%` },
      { value: "ICC-C", label: `ICC-'C' — flat ${base.ICC_C}%` }
    ];
    options.forEach((opt) => {
      const chip = el("label", "radio-chip");
      chip.innerHTML = `<input type="radio" name="iwCoverType" value="${opt.value}"><span>${opt.label}</span>`;
      chip.querySelector("input").addEventListener("change", () => {
        state.coverType = opt.value;
        state.iwItemIndex = null;
        [...wrap.querySelectorAll(".radio-chip")].forEach((c) => c.classList.remove("selected"));
        chip.classList.add("selected");
        onImportWaterborneCoverTypeChange();
      });
      wrap.appendChild(chip);
    });
    $("coverTypeGroup").classList.remove("hidden");
    hideDownstream(4);
  }

  function onImportWaterborneCoverTypeChange() {
    hideDownstream(4);
    showValueInputs(true);
    if (state.coverType === "ICC-A") {
      const rows = D.sections.importWaterborne.schedules.standard.schedule1A;
      const sel = $("itemSelect");
      clear(sel);
      const ph = el("option", null, "— choose commodity —"); ph.value = ""; sel.appendChild(ph);
      rows.forEach((row, idx) => {
        const o = el("option", null, `#${row.no} ${row.item}`);
        o.value = idx;
        sel.appendChild(o);
      });
      $("itemLabel").textContent = "5. Commodity (Schedule 1A — determines the ICC-'A' loading)";
      $("itemNote").textContent = "";
      $("itemGroup").classList.remove("hidden");
      sel.onchange = () => {
        state.iwItemIndex = sel.value === "" ? null : Number(sel.value);
        recompute();
      };
      syncItemCombo();
    } else {
      // flat ICC-B / ICC-C — no commodity dependency for rating
      $("itemGroup").classList.add("hidden");
      recompute();
    }
  }

  // ---------------------------------------------------------------------
  // GENERIC ITEM + COVER SELECTION
  // ---------------------------------------------------------------------
  function renderItemSelect(rows) {
    const sel = $("itemSelect");
    clear(sel);
    const ph = el("option", null, "— choose —"); ph.value = ""; sel.appendChild(ph);
    rows.forEach((row, idx) => {
      const label = (row.no !== undefined ? `#${row.no} ` : "") + rowName(row);
      const o = el("option", null, label + (row.confidence === "reconstructed" ? " ⚠" : ""));
      o.value = idx;
      sel.appendChild(o);
    });
    $("itemLabel").textContent = "5. Commodity / item";
    $("itemGroup").classList.remove("hidden");
    sel.value = "";
    syncItemCombo();
  }

  // ---------------------------------------------------------------------
  // SEARCHABLE COMMODITY COMBOBOX — a visible search-as-you-type layer over
  // the underlying (hidden) #itemSelect, so long commodity lists (60-70+
  // rows) can be typed to filter rather than scrolled blindly. Selecting an
  // option sets #itemSelect's value and dispatches a real 'change' event, so
  // all the existing onItemChange logic keeps working untouched.
  // ---------------------------------------------------------------------
  let comboOptions = [];
  let comboActiveIndex = -1;

  function syncItemCombo() {
    const sel = $("itemSelect");
    comboOptions = [...sel.options].filter((o) => o.value !== "").map((o) => ({ value: o.value, label: o.textContent }));
    $("itemSearchInput").value = "";
    closeItemDropdown();
  }

  function renderItemDropdown(filterText) {
    const dd = $("itemSearchDropdown");
    clear(dd);
    const q = (filterText || "").trim().toLowerCase();
    const matches = q ? comboOptions.filter((o) => o.label.toLowerCase().includes(q)) : comboOptions;
    comboActiveIndex = -1;
    if (!matches.length) {
      dd.appendChild(el("div", "combo-empty", comboOptions.length ? "No matching items" : "No options available"));
    } else {
      matches.forEach((opt) => {
        const row = el("div", "combo-option", escapeHtml(opt.label));
        row.addEventListener("mousedown", (e) => { e.preventDefault(); selectItemCombo(opt); });
        dd.appendChild(row);
      });
    }
    dd.classList.remove("hidden");
  }

  function closeItemDropdown() { $("itemSearchDropdown").classList.add("hidden"); }

  function highlightCombo(options) {
    options.forEach((o, i) => o.classList.toggle("active", i === comboActiveIndex));
    if (options[comboActiveIndex]) options[comboActiveIndex].scrollIntoView({ block: "nearest" });
  }

  function selectItemCombo(opt) {
    $("itemSearchInput").value = opt.label;
    const sel = $("itemSelect");
    sel.value = opt.value;
    sel.dispatchEvent(new Event("change", { bubbles: true }));
    closeItemDropdown();
  }

  function getCurrentRows() {
    const kind = currentKind();
    if (kind === "scheduleRows" || (kind === "importWaterborneComposite" && state.scheduleKey && state.scheduleKey !== "standard")) {
      return currentSection().schedules[state.scheduleKey].rows;
    }
    if (kind === "rowsDirect") return currentSection().schedules[currentMode().scheduleKey].rows;
    if (kind === "rowsOnly") return currentSection().schedules.rows;
    return null;
  }

  function onItemChange() {
    // The Import-Waterborne "standard" schedule's ICC-A commodity picker has its own
    // dedicated handler (sel.onchange, set in onImportWaterborneCoverTypeChange) since
    // it drives the Schedule 1A composite-rate calc rather than a plain cover-option list.
    // Both listeners fire on the same <select>'s 'change' event, so bail out here to avoid
    // this generic handler running (and erroring) against schedule1A's row shape.
    if (currentKind() === "importWaterborneComposite" && state.scheduleKey === "standard") return;
    const idx = $("itemSelect").value;
    state.itemIndex = idx === "" ? null : Number(idx);
    state.coverIndex = null;
    hideDownstream(5);
    if (state.itemIndex === null) return;

    const rows = getCurrentRows();
    const row = rows[state.itemIndex];

    let noteBits = [];
    if (row.note) noteBits.push(row.note);
    if (row.confidence === "reconstructed") noteBits.push("⚠ This figure was reconstructed from a partially damaged source table — confirm before quoting.");
    $("itemNote").textContent = noteBits.join(" ");

    if (row.cover && row.cover.length) {
      const wrap = $("coverRadios");
      clear(wrap);
      row.cover.forEach((opt, i) => {
        const chip = el("label", "radio-chip");
        chip.innerHTML = `<input type="radio" name="coverOpt" value="${i}"><span>${opt.label}: ${opt.value}%${opt.note ? ` <span class="opt-note">(${opt.note})</span>` : ""}</span>`;
        chip.querySelector("input").addEventListener("change", () => {
          state.coverIndex = i;
          [...wrap.querySelectorAll(".radio-chip")].forEach((c) => c.classList.remove("selected"));
          chip.classList.add("selected");
          showValueInputs(true);
          recompute();
        });
        wrap.appendChild(chip);
      });
      $("coverLabel").textContent = "6. Cover option";
      $("coverGroup").classList.remove("hidden");
    } else if (row.flatRatePct !== undefined) {
      $("coverGroup").classList.add("hidden");
      state.coverIndex = "flat";
      showValueInputs(true);
      recompute();
    } else {
      // no rate available (e.g. Specie by Road)
      $("coverGroup").classList.add("hidden");
      showValueInputs(false);
      showEmptyResultsWithMessage("No fixed tariff rate for this option — this risk must be referred to the Central Rating Committee (IDRA) for terms.");
    }
  }

  // ---------------------------------------------------------------------
  // MODIFIER VISIBILITY
  // ---------------------------------------------------------------------
  function renderModifiersVisibility() {
    const bt = currentBusinessType();
    if (!bt || !bt.modifiers) {
      $("onDeckRow").classList.add("hidden");
      $("vesselAgeRow").classList.add("hidden"); $("vesselAgeBand").classList.add("hidden");
      $("warSrccRow").classList.add("hidden"); $("warSrccRateRow").classList.add("hidden");
      $("extensionRow").classList.add("hidden"); $("extensionPeriods").classList.add("hidden");
      return;
    }
    const mods = bt.modifiers;
    const modeKey = state.mode || "_default";
    const showOnDeck = !!(mods.onDeckByMode && (mods.onDeckByMode[modeKey] || mods.onDeckByMode._default));
    const showVesselAge = !!(mods.vesselAgeByMode && (mods.vesselAgeByMode[modeKey] || mods.vesselAgeByMode._default));
    const showWarSrcc = !!mods.warSrcc;
    const extKey = mods.extensionKeyByMode ? (mods.extensionKeyByMode[modeKey] || mods.extensionKeyByMode._default) : null;

    $("onDeckRow").classList.toggle("hidden", !showOnDeck);
    $("vesselAgeRow").classList.toggle("hidden", !showVesselAge);
    if (!showVesselAge) $("vesselAgeBand").classList.add("hidden");
    $("warSrccRow").classList.toggle("hidden", !showWarSrcc);
    if (!showWarSrcc) $("warSrccRateRow").classList.add("hidden");

    $("extensionRow").classList.toggle("hidden", !extKey);
    if (extKey) {
      const rule = D.generalRules.extensionOfCoverRules[extKey];
      $("extensionLabel").textContent = `Extend cover beyond the standard period (${rule.note})`;
      const sel = $("extensionPeriods");
      clear(sel);
      const maxBlocks = extKey === "importWaterborne" || extKey === "importLandborneAirborne" ? Math.round(rule.maxExtensionDays / rule.extensionBlockDays) : rule.maxExtensionWeeks;
      for (let i = 1; i <= maxBlocks; i++) {
        const o = el("option", null, `${i} block${i > 1 ? "s" : ""} of ${rule.extensionBlockDays} days`);
        o.value = i;
        sel.appendChild(o);
      }
    } else {
      $("extensionPeriods").classList.add("hidden");
    }
  }

  function renderTaxGroup() { $("taxGroup").classList.remove("hidden"); }

  // ---------------------------------------------------------------------
  // HIDE DOWNSTREAM UI on change
  // ---------------------------------------------------------------------
  function hideDownstream(fromLevel) {
    // levels: 1 mode, 2 schedule, 3 coverType/item, 4 item(for iw)/cover, 5 cover
    if (fromLevel <= 1) { $("modeGroup").classList.add("hidden"); }
    if (fromLevel <= 2) { $("scheduleGroup").classList.add("hidden"); $("coverTypeGroup").classList.add("hidden"); }
    if (fromLevel <= 3) { $("itemGroup").classList.add("hidden"); }
    if (fromLevel <= 4) { $("coverGroup").classList.add("hidden"); }
    if (fromLevel <= 5) { showValueInputs(false); }
    $("hullGroup").classList.add("hidden");
    $("shutOutGroup").classList.add("hidden");
    $("taxGroup").classList.add("hidden");
    showEmptyResults();
  }

  // =======================================================================
  // COMPUTE — dispatch by kind
  // =======================================================================
  function recompute() {
    const kind = currentKind();
    if (!kind) return;
    if (kind === "hull") { computeHull(); return; }
    if (kind === "shutOut") { computeShutOut(); return; }
    computeStandardCargo(kind);
  }

  function getSumInsured() {
    const v = parseFloat($("sumInsured").value);
    return isFinite(v) && v > 0 ? v : null;
  }

  // Stamp Act 1899 (Schedule I, Policy of Insurance — sea insurance clause): Tk.20 up to
  // a policy value of Tk.1,00,000, plus Tk.10 for every additional Tk.1,00,000 or part
  // thereof of the remaining policy value. "Policy value" = Sum Insured. Independently
  // corroborated against the current official Schedule I (as last amended by the Finance
  // Act 2022) — see README for sourcing notes. Toggle to a flat % of Gross Premium instead
  // if you have a different applicable basis.
  function stampActSlabDuty(policyValue) {
    const pv = policyValue || 0;
    if (pv <= 100000) return 20;
    return 20 + 10 * Math.ceil((pv - 100000) / 100000);
  }
  function computeStampDuty(policyValue, grossPremium) {
    if ($("stampModeSlab").checked) {
      return { amount: stampActSlabDuty(policyValue), label: "Stamp Duty (Stamp Act 1899 slab, on Sum Insured)" };
    }
    const pct = parseFloat($("stampDutyPct").value) || 0;
    return { amount: grossPremium * pct / 100, label: `Stamp Duty (${pct}%)` };
  }

  function computeStandardCargo(kind) {
    let baseRatePct = null;
    let itemLabel = "";
    let scheduleLabel = "";
    let commodityConfidenceWarning = null;

    if (kind === "importWaterborneComposite" && state.scheduleKey === "standard") {
      const base = D.sections.importWaterborne.schedules.standard.base;
      if (state.coverType === "ICC-A") {
        if (state.iwItemIndex === null || state.iwItemIndex === undefined) return showEmptyResultsWithMessage("Select a commodity to compute the ICC-'A' loading.");
        const row = D.sections.importWaterborne.schedules.standard.schedule1A[state.iwItemIndex];
        const addOnSum = Object.values(row.addOns).reduce((a, b) => a + b, 0);
        baseRatePct = base.ICC_A_base + addOnSum;
        itemLabel = `#${row.no} ${row.item}`;
      } else if (state.coverType === "ICC-B") { baseRatePct = base.ICC_B; itemLabel = "General cargo (ICC-B, flat rate)"; }
      else if (state.coverType === "ICC-C") { baseRatePct = base.ICC_C; itemLabel = "General cargo (ICC-C, flat rate)"; }
      else return showEmptyResultsWithMessage("Select a cover type.");
      scheduleLabel = D.sections.importWaterborne.schedules.standard.label;
    } else {
      if (state.itemIndex === null || state.itemIndex === undefined) return;
      const rows = getCurrentRows();
      const row = rows[state.itemIndex];
      itemLabel = (row.no !== undefined ? `#${row.no} ` : "") + rowName(row);
      if (row.confidence === "reconstructed") commodityConfidenceWarning = "The rate for this specific commodity/leg was reconstructed from a damaged source table.";

      if (row.flatRatePct !== undefined) {
        baseRatePct = row.flatRatePct;
      } else if (row.cover && row.cover.length) {
        if (state.coverIndex === null || state.coverIndex === undefined) return;
        const opt = row.cover[state.coverIndex];
        baseRatePct = opt.value;
        itemLabel += ` — ${opt.label}`;
      } else return;

      const kindKey = currentKind();
      const section = currentSection();
      if (kindKey === "scheduleRows" || (kindKey === "importWaterborneComposite" && state.scheduleKey && state.scheduleKey !== "standard")) scheduleLabel = section.schedules[state.scheduleKey].label;
      else if (kindKey === "rowsDirect") scheduleLabel = section.schedules[currentMode().scheduleKey].label;
      else scheduleLabel = section.label;
    }

    const sumInsured = getSumInsured();
    if (sumInsured === null) return showEmptyResultsWithMessage("Enter the Sum Insured to see the premium.");

    const lines = [];
    let ratePct = baseRatePct;
    lines.push({ label: `Base tariff rate — ${itemLabel}`, sub: scheduleLabel, pct: baseRatePct });

    // On-deck
    if (!$("onDeckRow").classList.contains("hidden") && $("onDeckCheck").checked) {
      const before = ratePct;
      ratePct = ratePct * D.generalRules.onDeckMultiplier;
      lines.push({ label: "On-deck cargo — rate doubled", pct: ratePct - before, isAdd: true });
    }

    // Vessel age
    if (!$("vesselAgeRow").classList.contains("hidden") && $("vesselAgeCheck").checked) {
      const band = D.vesselAgeLoading.bands[Number($("vesselAgeBand").value)];
      if (band && band.surchargePct != null) {
        ratePct += band.surchargePct;
        lines.push({ label: `Vessel age surcharge — ${band.band}`, pct: band.surchargePct, isAdd: true, warn: true });
      } else {
        lines.push({ label: "Vessel age > 30 years — refer to Central Rating Committee / IDRA for rate", pct: 0, warn: true });
      }
    }

    // Extension of cover (added on top of marine rate, using appropriate mechanic)
    let extensionPct = 0;
    if (!$("extensionRow").classList.contains("hidden") && $("extensionCheck").checked) {
      const bt = currentBusinessType();
      const modeKey = state.mode || "_default";
      const extKey = bt.modifiers.extensionKeyByMode[modeKey] || bt.modifiers.extensionKeyByMode._default;
      const rule = D.generalRules.extensionOfCoverRules[extKey];
      const blocks = Number($("extensionPeriods").value || 1);
      if (rule.extraPremiumPctFlat !== undefined) {
        extensionPct = rule.extraPremiumPctFlat * blocks;
        lines.push({ label: `Extension of cover — ${blocks} × ${rule.extensionBlockDays}-day block(s)`, pct: extensionPct, isAdd: true });
      } else if (rule.extraPremiumPctOfTariff !== undefined) {
        extensionPct = baseRatePct * (rule.extraPremiumPctOfTariff / 100) * blocks;
        lines.push({ label: `Extension of cover — ${blocks} × ${rule.extensionBlockDays}-day block(s) (@ ${rule.extraPremiumPctOfTariff}% of tariff rate each)`, pct: extensionPct, isAdd: true });
      }
      ratePct += extensionPct;
    }

    let marinePremium = sumInsured * ratePct / 100;
    const minPremium = D.generalRules.minimumPremiumSpecificPolicy;
    let minApplied = false;
    if (marinePremium < minPremium) { minApplied = true; marinePremium = minPremium; }

    // War / SRCC
    let warPremium = 0, warRatePct = 0;
    if (!$("warSrccRow").classList.contains("hidden") && $("warSrccCheck").checked) {
      warRatePct = parseFloat($("warSrccRate").value) || 0;
      warPremium = sumInsured * warRatePct / 100;
    }

    const grossPremium = marinePremium + warPremium;
    const stampDutyInfo = computeStampDuty(sumInsured, grossPremium);
    const stampDuty = stampDutyInfo.amount;
    const vatPct = parseFloat($("vatPct").value) || 0;
    const vat = grossPremium * vatPct / 100;
    const total = grossPremium + stampDuty + vat;

    const warnings = [];
    if (commodityConfidenceWarning) warnings.push(commodityConfidenceWarning);
    if (D.warSrcc.note && $("warSrccCheck").checked) warnings.push(D.warSrcc.note);
    const excessNotes = getRelevantCompulsoryExcess(itemLabel);
    excessNotes.forEach((n) => warnings.push(n));

    const bt = currentBusinessType();
    const md = currentMode();
    const selectionSummary = [bt.label, md ? md.label : null, scheduleLabel, itemLabel].filter(Boolean).join(" — ");

    renderResults({
      lines,
      effectiveRatePct: ratePct,
      marinePremium, minApplied, minPremium,
      warPremium, warRatePct,
      grossPremium, stampDutyLabel: stampDutyInfo.label, stampDuty, vatPct, vat, total,
      warnings,
      docKeys: computeDocKeys(itemLabel),
      selectionSummary
    });
  }

  function getRelevantCompulsoryExcess(itemLabel) {
    const out = [];
    D.generalRules.compulsoryExcess.forEach((ex) => {
      const term = ex.appliesTo.toLowerCase();
      const lbl = itemLabel.toLowerCase();
      if ((term.includes("vegetable oil") && lbl.includes("vegetable oil")) ||
          (term.includes("motor vehicle") && lbl.includes("motor vehicle")) ||
          (term.includes("tea") && (state.businessKey === "tea")) ||
          (term.includes("yarn") && (lbl.includes("yarn") || lbl.includes("silk")))) {
        out.push(`Compulsory excess applies: ${ex.appliesTo} — ${ex.excessPct ? ex.excessPct + "% of " + ex.basis : fmtMoneyFlat(ex.excessAmount) + " (" + ex.basis + ")"}.`);
      }
    });
    return out;
  }
  function fmtMoneyFlat(n) { return "Tk. " + n.toLocaleString("en-BD"); }

  function computeDocKeys(itemLabel) {
    const bt = currentBusinessType();
    const keys = new Set(["common"]);
    (bt.docs || []).forEach((k) => keys.add(k));
    const lbl = (itemLabel || "").toLowerCase();
    const eoiSchedules = ["exportOrientedIndustries", "exportOrientedMembership", "exportOrientedEpz", "exportOriented"];
    if (eoiSchedules.includes(state.scheduleKey) || lbl.includes("export oriented") || lbl.includes("bgmea") || lbl.includes("bkmea") || lbl.includes("btma") || lbl.includes("sme")) keys.add("exportOrientedIndustry");
    if (lbl.includes("motor vehicle") || lbl.includes("by-cycle") || lbl.includes("bi-cycle") || lbl.includes("motor cycle")) keys.add("motorVehicle");
    if (($("onDeckCheck").checked && !$("onDeckRow").classList.contains("hidden")) || ($("vesselAgeCheck").checked && !$("vesselAgeRow").classList.contains("hidden"))) keys.add("onDeckOrVesselAge");
    if ($("warSrccCheck").checked && !$("warSrccRow").classList.contains("hidden")) keys.add("warSrccOptIn");
    return [...keys];
  }

  // =======================================================================
  // SHUT-OUT CARGO — custom calculator
  // =======================================================================
  function renderShutOutUI() {
    const section = D.sections.shutOutCargo;
    const wrap = $("shutOutGroup");
    clear(wrap);
    wrap.appendChild(el("label", "field-label", "Scenario"));
    const sel = el("select", "field-control");
    sel.id = "shutOutScenario";
    section.rules.forEach((r) => { const o = el("option", null, r.item + ` (${r.ratePctOfOriginal}% of original rate, ${r.per})`); o.value = r.key; sel.appendChild(o); });
    wrap.appendChild(sel);

    const rateLbl = el("label", "field-label small", "Original policy rate (%)");
    rateLbl.style.marginTop = "10px";
    wrap.appendChild(rateLbl);
    const rateInput = el("input", "field-control"); rateInput.type = "number"; rateInput.step = "any"; rateInput.min = "0"; rateInput.id = "shutOutOrigRate";
    wrap.appendChild(rateInput);

    const siLbl = el("label", "field-label small", "Value of shut-out cargo (Tk.)");
    siLbl.style.marginTop = "10px";
    wrap.appendChild(siLbl);
    const siInput = el("input", "field-control"); siInput.type = "number"; siInput.step = "any"; siInput.min = "0"; siInput.id = "shutOutSI";
    wrap.appendChild(siInput);

    const periodsWrap = el("div"); periodsWrap.id = "shutOutPeriodsWrap"; periodsWrap.classList.add("hidden");
    const pLbl = el("label", "field-label small", "Number of 2-week storage periods (or part thereof)");
    pLbl.style.marginTop = "10px";
    periodsWrap.appendChild(pLbl);
    const pInput = el("input", "field-control"); pInput.type = "number"; pInput.min = "1"; pInput.step = "1"; pInput.value = "1"; pInput.id = "shutOutPeriods";
    periodsWrap.appendChild(pInput);
    wrap.appendChild(periodsWrap);

    wrap.classList.remove("hidden");
    showValueInputs(false);

    function toggle() { periodsWrap.classList.toggle("hidden", sel.value !== "storage"); computeShutOut(); }
    sel.addEventListener("change", toggle);
    rateInput.addEventListener("input", computeShutOut);
    siInput.addEventListener("input", computeShutOut);
    pInput.addEventListener("input", computeShutOut);
    toggle();
  }

  function computeShutOut() {
    const scenario = $("shutOutScenario") ? $("shutOutScenario").value : null;
    if (!scenario) return;
    const origRate = parseFloat($("shutOutOrigRate").value);
    const si = parseFloat($("shutOutSI").value);
    if (!isFinite(origRate) || !isFinite(si) || si <= 0) return showEmptyResultsWithMessage("Enter the original policy rate and the value of the shut-out cargo.");

    const rule = D.sections.shutOutCargo.rules.find((r) => r.key === scenario);
    const periods = scenario === "storage" ? Math.max(1, parseInt($("shutOutPeriods").value || "1", 10)) : 1;
    const effectiveRatePct = origRate * (rule.ratePctOfOriginal / 100) * periods;
    const premium = si * effectiveRatePct / 100;

    const lines = [{ label: rule.item, sub: `${rule.ratePctOfOriginal}% of original rate (${origRate}%)${periods > 1 ? ` × ${periods} periods` : ""}`, pct: effectiveRatePct }];
    const stampDutyInfo = computeStampDuty(si, premium);
    const stampDuty = stampDutyInfo.amount;
    const vatPct = parseFloat($("vatPct").value) || 0;
    const vat = premium * vatPct / 100;
    const total = premium + stampDuty + vat;

    renderResults({
      lines, effectiveRatePct,
      marinePremium: premium, minApplied: false, minPremium: 0,
      warPremium: 0, warRatePct: 0,
      grossPremium: premium, stampDutyLabel: stampDutyInfo.label, stampDuty, vatPct, vat, total,
      warnings: [rule.note, D.sections.shutOutCargo.note].filter(Boolean),
      docKeys: ["common", "shutOutCargo"],
      selectionSummary: `Shut-Out Cargo — ${rule.item}`
    });
  }

  // =======================================================================
  // INLAND HULL — custom calculator
  // =======================================================================
  function renderHullUI() {
    const H = D.sections.inlandHull;
    const wrap = $("hullGroup");
    clear(wrap);

    wrap.appendChild(el("label", "field-label", "Vessel construction"));
    const constrSel = el("select", "field-control"); constrSel.id = "hullConstr";
    ["Iron/Steel", "Wooden"].forEach((v) => { const o = el("option", null, v); o.value = v; constrSel.appendChild(o); });
    wrap.appendChild(constrSel);

    const body = el("div"); body.id = "hullBody"; body.style.marginTop = "10px";
    wrap.appendChild(body);

    const siLbl = el("label", "field-label", "Vessel value / Sum Insured (Tk.)"); siLbl.style.marginTop = "10px";
    wrap.appendChild(siLbl);
    const siInput = el("input", "field-control"); siInput.type = "number"; siInput.min = "0"; siInput.step = "any"; siInput.id = "hullSI";
    wrap.appendChild(siInput);

    const extrasLbl = el("label", "field-label", "Additional factors"); extrasLbl.style.marginTop = "10px";
    wrap.appendChild(extrasLbl);
    const extras = el("div", "modifiers");
    extras.innerHTML = `
      <label class="checkbox-row"><input type="checkbox" id="hullTradingLimit"><span>Voyages to adjoining Indian provinces (West Bengal, Assam, Tripura, Meghalaya, Bihar) — +${H.tradingLimitSurcharge.surchargePctOfOriginal}%</span></label>
      <div><label class="field-label small">Claim ratio (claims / premium, last year) %</label><input type="number" class="field-control" id="hullClaimRatio" min="0" step="any" placeholder="0"></div>
      <div><label class="field-label small">Number of vessels in fleet (for fleet discount, steel/iron only)</label><input type="number" class="field-control" id="hullFleetCount" min="0" step="1" placeholder="1"></div>
      <div><label class="field-label small">Policy period</label>
        <select class="field-control" id="hullPeriod">
          <option value="12">Annual (12 months)</option>
          ${H.shortPeriodScale.filter(s=>s.upToMonths<12).map(s=>`<option value="${s.upToMonths}">Short period — up to ${s.upToMonths} month(s) (${s.pctOfAnnual}% of annual rate)</option>`).join("")}
        </select>
      </div>`;
    wrap.appendChild(extras);

    wrap.classList.remove("hidden");
    showValueInputs(false);

    function renderBody() {
      clear(body);
      if (constrSel.value === "Iron/Steel") {
        body.appendChild(el("label", "field-label small", "Vessel category"));
        const catSel = el("select", "field-control"); catSel.id = "hullCat";
        [
          ["poweredExclFishingTankers", H.steelVessels.poweredExclFishingTankers.label],
          ["nonPoweredExclFishingTankers", H.steelVessels.nonPoweredExclFishingTankers.label],
          ["poweredFishingTrawlersOilTankers", H.steelVessels.poweredFishingTrawlersOilTankers.label]
        ].forEach(([v, l]) => { const o = el("option", null, l); o.value = v; catSel.appendChild(o); });
        body.appendChild(catSel);

        body.appendChild(el("label", "field-label small", "Vessel age band"));
        const ageSel = el("select", "field-control"); ageSel.id = "hullAge";
        body.appendChild(ageSel);

        const exactWrap = el("div"); exactWrap.id = "hullExactAgeWrap"; exactWrap.classList.add("hidden");
        exactWrap.innerHTML = `<label class="field-label small">Exact vessel age (years)</label><input type="number" class="field-control" id="hullExactAge" min="31" max="45" step="1">`;
        body.appendChild(exactWrap);

        body.appendChild(el("label", "field-label small", "Cover"));
        const coverSel = el("select", "field-control"); coverSel.id = "hullCover";
        coverSel.innerHTML = `<option value="TLO">TLO (with Sue, Labour & Salvage)</option><option value="TC">TC Hull</option>`;
        body.appendChild(coverSel);

        function populateAges() {
          clear(ageSel);
          H.steelVessels[catSel.value].rows.forEach((r, i) => { const o = el("option", null, r.ageBand); o.value = i; ageSel.appendChild(o); });
          const over30 = el("option", null, "Over 30 up to 45 years (enter exact age)"); over30.value = "over30"; ageSel.appendChild(over30);
          const over45 = el("option", null, "Over 45 years — refer to CRC/IDRA"); over45.value = "over45"; ageSel.appendChild(over45);
        }
        populateAges();
        catSel.addEventListener("change", () => { populateAges(); computeHull(); });
        ageSel.addEventListener("change", () => {
          exactWrap.classList.toggle("hidden", ageSel.value !== "over30");
          coverSel.querySelector('option[value="TC"]').disabled = (ageSel.value === "over30" || ageSel.value === "over45");
          computeHull();
        });
        [catSel, ageSel, coverSel].forEach((x) => x.addEventListener("change", computeHull));
        $("hullExactAgeWrap") && exactWrap.querySelector("input").addEventListener("input", computeHull);
      } else {
        body.appendChild(el("label", "field-label small", "Powered or Non-Powered"));
        const pnSel = el("select", "field-control"); pnSel.id = "hullWoodPN";
        pnSel.innerHTML = `<option value="poweredInclFishing">Powered (incl. Fishing Vessels)</option><option value="nonPowered">Non-Powered</option>`;
        body.appendChild(pnSel);

        body.appendChild(el("label", "field-label small", "Vessel age band"));
        const ageSel = el("select", "field-control"); ageSel.id = "hullWoodAge";
        body.appendChild(ageSel);

        body.appendChild(el("label", "field-label small", "Value band"));
        const valSel = el("select", "field-control"); valSel.id = "hullWoodVal";
        body.appendChild(valSel);

        function populate() {
          const cat = H.woodenVessels[pnSel.value];
          clear(ageSel);
          if (cat.rows) { cat.rows.forEach((r, i) => { const o = el("option", null, r.ageBand); o.value = i; ageSel.appendChild(o); }); }
          const overOpt = el("option", null, "Over the listed age — refer to CRC/IDRA"); overOpt.value = "over"; ageSel.appendChild(overOpt);
          clear(valSel);
          cat.valueBands.forEach((v, i) => { const o = el("option", null, v); o.value = i; valSel.appendChild(o); });
        }
        populate();
        pnSel.addEventListener("change", () => { populate(); computeHull(); });
        ageSel.addEventListener("change", computeHull);
        valSel.addEventListener("change", computeHull);
      }
      computeHull();
    }
    constrSel.addEventListener("change", renderBody);
    siInput.addEventListener("input", computeHull);
    extras.querySelectorAll("input,select").forEach((x) => x.addEventListener("input", computeHull));
    renderBody();
  }

  function computeHull() {
    const H = D.sections.inlandHull;
    const siEl = $("hullSI");
    if (!siEl) return;
    const si = parseFloat(siEl.value);
    const constr = $("hullConstr").value;
    const lines = [];
    const warnings = [];
    let ratePct = null;
    let label = "";

    if (constr === "Iron/Steel") {
      const catKey = $("hullCat") ? $("hullCat").value : null;
      const ageSel = $("hullAge");
      const coverSel = $("hullCover");
      if (!catKey || !ageSel || !coverSel) return;
      const cat = H.steelVessels[catKey];
      label = cat.label;
      if (ageSel.value === "over45") {
        warnings.push("Vessel over 45 years old: refer to Central Rating Committee (IDRA) for rate, terms and conditions.");
      } else if (ageSel.value === "over30") {
        const exactAge = parseFloat($("hullExactAge") ? $("hullExactAge").value : "");
        if (!isFinite(exactAge) || exactAge <= 30) { warnings.push("Enter the exact vessel age (31–45) to compute the loaded rate."); }
        else {
          const band30 = cat.rows[cat.rows.length - 1]; // 26-30 band
          const extraYears = Math.min(exactAge, 45) - 30;
          const base = coverSel.value === "TC" ? band30.TCHull : band30.TLO_SueLabourSalvage;
          ratePct = base + 0.25 * extraYears;
          label += ` — over 30yrs (age ${exactAge})`;
          if (coverSel.value === "TC") warnings.push("TC Hull cover is not available beyond 40 years of age; only TLO is available for such vessels.");
        }
      } else {
        const row = cat.rows[Number(ageSel.value)];
        ratePct = coverSel.value === "TC" ? row.TCHull : row.TLO_SueLabourSalvage;
        label += ` — ${row.ageBand}`;
      }
      label += coverSel.value === "TC" ? " (TC Hull)" : " (TLO + Sue/Labour/Salvage)";
    } else {
      const pnKey = $("hullWoodPN") ? $("hullWoodPN").value : null;
      const ageSel = $("hullWoodAge");
      const valSel = $("hullWoodVal");
      if (!pnKey || !ageSel || !valSel) return;
      const cat = H.woodenVessels[pnKey];
      label = cat.label;
      if (cat.confidence === "reconstructed") warnings.push(cat.note);
      if (ageSel.value === "over") {
        warnings.push(cat.over15YearsRule || cat.over10YearsRule || "Refer to Central Rating Committee (IDRA) for rate.");
      } else if (cat.rows) {
        const row = cat.rows[Number(ageSel.value)];
        if (row.ratesByValueBand) { ratePct = row.ratesByValueBand[Number(valSel.value)]; }
        else if (cat.approxRangePct) { ratePct = (cat.approxRangePct[0] + cat.approxRangePct[1]) / 2; }
        label += ` — ${row.ageBand}, ${cat.valueBands[Number(valSel.value)]}`;
      }
      if (H.maxAgeForTimeClauseCover) warnings.push(H.woodenVesselsNote);
    }

    if (ratePct === null || !isFinite(si) || si <= 0) {
      return showEmptyResultsWithMessage("Complete the vessel details and enter the Sum Insured to see the premium.", warnings);
    }

    lines.push({ label: `Base hull rate — ${label}`, pct: ratePct });

    // Claim ratio loading (steel only, per data)
    if (constr === "Iron/Steel") {
      const claimRatio = parseFloat($("hullClaimRatio") ? $("hullClaimRatio").value : "0") || 0;
      const loading = H.steelVessels.claimRatioLoading.slice().reverse().find((c) => {
        const num = parseFloat(c.claimRatio.replace(/[^0-9.]/g, "")) || 0;
        return claimRatio > (c.claimRatio.startsWith("More") ? 100 : (c.claimRatio.startsWith("Up to") ? -1 : num - 25));
      });
      let loadPct = 0;
      if (claimRatio > 100) loadPct = 15.0;
      else if (claimRatio > 75) loadPct = 10.0;
      else if (claimRatio > 50) loadPct = 7.5;
      else if (claimRatio > 25) loadPct = 5.0;
      if (loadPct > 0) {
        const add = ratePct * loadPct / 100;
        ratePct += add;
        lines.push({ label: `Claim-ratio loading (${claimRatio}% claims/premium)`, pct: add, isAdd: true });
      }
    }

    // Trading limit surcharge
    if ($("hullTradingLimit") && $("hullTradingLimit").checked) {
      const add = ratePct * (H.tradingLimitSurcharge.surchargePctOfOriginal / 100);
      ratePct += add;
      lines.push({ label: "Trading-limit surcharge (adjoining Indian provinces)", pct: add, isAdd: true });
    }

    // Short period scale
    const periodMonths = parseInt($("hullPeriod") ? $("hullPeriod").value : "12", 10);
    let periodFactor = 1;
    if (periodMonths < 12) {
      const scale = H.shortPeriodScale.find((s) => s.upToMonths >= periodMonths) || H.shortPeriodScale[H.shortPeriodScale.length - 1];
      periodFactor = scale.pctOfAnnual / 100;
      lines.push({ label: `Short-period policy (up to ${periodMonths} month(s), ${scale.pctOfAnnual}% of annual rate)`, pct: ratePct * (periodFactor - 1), isAdd: true });
    }
    let effectiveRatePct = ratePct * periodFactor;

    let premium = si * effectiveRatePct / 100;

    // Fleet discount (steel/iron only)
    let fleetDiscountPct = 0;
    if (constr === "Iron/Steel") {
      const count = parseInt($("hullFleetCount") ? $("hullFleetCount").value : "0", 10) || 0;
      const tier = H.fleetDiscount.slice().reverse().find((f) => {
        const min = parseInt(f.vesselCount, 10);
        return count >= min;
      });
      if (tier) {
        fleetDiscountPct = tier.discountPct;
        const discountAmt = premium * fleetDiscountPct / 100;
        premium -= discountAmt;
        lines.push({ label: `Fleet discount (Group ${tier.group}, ${tier.vesselCount} vessels)`, pct: -(discountAmt / si * 100), isAdd: true });
      }
    }

    warnings.unshift(`Compulsory deductible: ${H.compulsoryDeductible.pct}% of Sum Insured, minimum ${fmtMoneyFlat(H.compulsoryDeductible.minAmount)} per claim (excl. Total Loss/CTL) — this reduces claim payouts, not the premium shown here.`);

    const stampDutyInfo = computeStampDuty(si, premium);
    const stampDuty = stampDutyInfo.amount;
    const vatPct = parseFloat($("vatPct").value) || 0;
    const vat = premium * vatPct / 100;
    const total = premium + stampDuty + vat;

    renderResults({
      lines, effectiveRatePct,
      marinePremium: premium, minApplied: false, minPremium: 0,
      warPremium: 0, warRatePct: 0,
      grossPremium: premium, stampDutyLabel: stampDutyInfo.label, stampDuty, vatPct, vat, total,
      warnings,
      docKeys: ["common", "inlandHull"],
      selectionSummary: `Inland Vessel Hull — ${label}`
    });
  }

  // =======================================================================
  // RESULTS RENDERING
  // =======================================================================
  function getDocsForKeys(docKeys) {
    const out = [];
    const seen = new Set();
    (docKeys || ["common"]).forEach((k) => {
      const arr = D.documentRequirements[k];
      if (!arr) return;
      arr.forEach((d) => { if (!seen.has(d)) { seen.add(d); out.push(d); } });
    });
    return out;
  }

  function showEmptyResults() {
    lastResult = null;
    $("resultsEmpty").classList.remove("hidden");
    $("resultsContent").classList.add("hidden");
  }
  function showEmptyResultsWithMessage(msg, extraWarnings) {
    lastResult = null;
    $("resultsEmpty").classList.remove("hidden");
    $("resultsContent").classList.add("hidden");
    $("resultsEmpty").innerHTML = `<p>${msg}</p>` + (extraWarnings && extraWarnings.length ? `<p class="muted">${extraWarnings.filter(Boolean).join(" ")}</p>` : "");
  }

  function renderResults(r) {
    lastResult = r;
    $("resultsEmpty").classList.add("hidden");
    $("resultsContent").classList.remove("hidden");

    const table = $("breakdownTable");
    clear(table);
    r.lines.forEach((line) => {
      const tr = el("tr");
      const label = line.isAdd ? `+ ${line.label}` : line.label;
      tr.appendChild(el("td", null, label));
      tr.appendChild(el("td", "amount", (line.pct >= 0 ? "" : "−") + fmtPct(Math.abs(line.pct))));
      table.appendChild(tr);
      if (line.sub) { const sr = el("tr", "sub-note"); sr.appendChild(el("td", null, line.sub)); sr.appendChild(el("td")); table.appendChild(sr); }
      if (line.warn) tr.style.color = "#a15c00";
    });

    const addRow = (label, amount, cls) => {
      const tr = el("tr", cls || "");
      tr.appendChild(el("td", null, label));
      tr.appendChild(el("td", "amount", fmtMoney(amount)));
      table.appendChild(tr);
    };
    addRow("Effective rate", null, null);
    table.lastChild.lastChild.textContent = fmtPct(r.effectiveRatePct);

    addRow("Marine premium" + (r.minApplied ? ` (minimum premium Tk.${r.minPremium} applied)` : ""), r.marinePremium);
    if (r.warPremium > 0) addRow(`War/SRCC premium (@ ${fmtPct(r.warRatePct)})`, r.warPremium);
    addRow("Gross Premium", r.grossPremium, "subtotal");
    addRow(r.stampDutyLabel, r.stampDuty);
    addRow(`VAT (${r.vatPct}%)`, r.vat);

    $("totalPayable").textContent = fmtMoney(r.total);

    const wb = $("warningsBox");
    const warnings = (r.warnings || []).filter(Boolean);
    if (warnings.length) {
      wb.classList.remove("hidden");
      wb.innerHTML = "<strong>Please note</strong><ul>" + warnings.map((w) => `<li>${w}</li>`).join("") + "</ul>";
    } else { wb.classList.add("hidden"); wb.innerHTML = ""; }

    const docsList = $("docsList");
    clear(docsList);
    getDocsForKeys(r.docKeys).forEach((d) => docsList.appendChild(el("li", null, d)));
  }

  // =======================================================================
  // QUOTATION DOWNLOAD (print-to-PDF, and a standalone .html fallback)
  // =======================================================================
  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function genQuoteRef() {
    const d = new Date();
    const ymd = d.toISOString().slice(0, 10).replace(/-/g, "");
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `BMF-${ymd}-${rand}`;
  }
  function fmtDate(d) { return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }); }

  function buildQuotationHtml() {
    if (!lastResult) return null;
    const r = lastResult;
    const today = new Date();
    const validUntil = new Date(today.getTime() + 15 * 24 * 60 * 60 * 1000);
    const ref = genQuoteRef();
    const assured = $("quoteAssuredName").value.trim();
    const cargoDesc = $("quoteCargoDesc").value.trim();
    const preparedBy = $("quotePreparedBy").value.trim();
    const sumInsuredVal = $("sumInsured") && $("sumInsured").value ? parseFloat($("sumInsured").value) : ($("hullSI") ? parseFloat($("hullSI").value) : ($("shutOutSI") ? parseFloat($("shutOutSI").value) : null));

    const rowsHtml = r.lines.map((line) => {
      const label = line.isAdd ? `+ ${escapeHtml(line.label)}` : escapeHtml(line.label);
      const sub = line.sub ? `<div class="sub">${escapeHtml(line.sub)}</div>` : "";
      return `<tr><td>${label}${sub}</td><td class="amt">${(line.pct >= 0 ? "" : "−") + fmtPct(Math.abs(line.pct))}</td></tr>`;
    }).join("");

    const summaryRowsHtml = [
      ["Effective rate", fmtPct(r.effectiveRatePct)],
      [r.minApplied ? `Marine premium (min. premium Tk.${r.minPremium} applied)` : "Marine premium", fmtMoney(r.marinePremium)],
      r.warPremium > 0 ? [`War/SRCC premium (@ ${fmtPct(r.warRatePct)})`, fmtMoney(r.warPremium)] : null,
      ["Gross Premium", fmtMoney(r.grossPremium)],
      [r.stampDutyLabel, fmtMoney(r.stampDuty)],
      [`VAT (${r.vatPct}%)`, fmtMoney(r.vat)]
    ].filter(Boolean).map(([l, v], i) => `<tr class="${i === 2 && r.warPremium > 0 ? "" : (l === "Gross Premium" ? "subtotal" : "")}"><td>${escapeHtml(l)}</td><td class="amt">${escapeHtml(v)}</td></tr>`).join("");

    const docsHtml = getDocsForKeys(r.docKeys).map((d) => `<li>${escapeHtml(d)}</li>`).join("");
    const warningsHtml = (r.warnings || []).filter(Boolean).map((w) => `<li>${escapeHtml(w)}</li>`).join("");

    return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><title>Bimafy Marine Insurance Quotation ${ref}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: -apple-system, "Segoe UI", Roboto, Arial, sans-serif; color: #1c2a3a; margin: 0; padding: 36px; background: #fff; }
  .head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #17b8ad; padding-bottom: 16px; margin-bottom: 20px; }
  .logo-row { display: flex; align-items: center; gap: 10px; }
  .wordmark { font-weight: 800; font-size: 26px; letter-spacing: -0.5px; }
  .doc-title { text-align: right; }
  .doc-title h1 { font-size: 16px; margin: 0 0 4px; color: #1c2f5e; }
  .doc-title .ref { font-size: 12px; color: #64748b; }
  .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 24px; font-size: 13px; margin-bottom: 22px; }
  .meta-grid div span.k { color: #64748b; display: inline-block; min-width: 120px; }
  h2.section { font-size: 14px; color: #1c2f5e; border-bottom: 2px solid #e6f8f6; padding-bottom: 6px; margin: 24px 0 10px; }
  table.bt { width: 100%; border-collapse: collapse; font-size: 13px; }
  table.bt td { padding: 6px 4px; border-bottom: 1px solid #eee; }
  table.bt td.amt { text-align: right; white-space: nowrap; }
  table.bt .sub { font-size: 11px; color: #64748b; }
  table.bt tr.subtotal td { font-weight: 700; border-top: 1px solid #1c2f5e; }
  .total-box { display: flex; justify-content: space-between; align-items: center; background: #1c2f5e; color: #fff; border-radius: 8px; padding: 14px 18px; margin: 16px 0; }
  .total-box strong { font-size: 20px; color: #7fe7d6; }
  ul.docs { font-size: 13px; padding-left: 20px; }
  ul.docs li { margin-bottom: 5px; }
  .warn { background: #fff7e6; border: 1px solid #f0c36d; border-radius: 8px; padding: 10px 14px; font-size: 11.5px; margin: 14px 0; }
  .warn ul { margin: 4px 0 0; padding-left: 18px; }
  .foot { margin-top: 30px; padding-top: 14px; border-top: 1px solid #ddd; font-size: 10.5px; color: #64748b; }
  .sign-row { display: flex; justify-content: space-between; margin-top: 50px; font-size: 12px; }
  .sign-line { border-top: 1px solid #333; width: 220px; padding-top: 6px; text-align: center; color: #64748b; }
  @media print { body { padding: 12mm; } .no-print { display: none; } }
</style></head>
<body>
  <div class="head">
    <div class="logo-row">
      ${logoMarkSVG("#1c2f5e", "#17b8ad", 40)}
      <span class="wordmark"><span style="color:#17b8ad">bima</span><span style="color:#1c2f5e">fy</span></span>
    </div>
    <div class="doc-title">
      <h1>MARINE INSURANCE PREMIUM QUOTATION</h1>
      <div class="ref">Ref: ${ref} &nbsp;•&nbsp; Issued: ${fmtDate(today)} &nbsp;•&nbsp; Valid until: ${fmtDate(validUntil)}</div>
    </div>
  </div>

  <div class="meta-grid">
    <div><span class="k">Assured / Client:</span> ${escapeHtml(assured) || "—"}</div>
    <div><span class="k">Prepared by:</span> ${escapeHtml(preparedBy) || "—"}</div>
    <div><span class="k">Shipment / Cargo:</span> ${escapeHtml(cargoDesc) || "—"}</div>
    <div><span class="k">Sum Insured:</span> ${sumInsuredVal ? fmtMoney(sumInsuredVal) : "—"}</div>
    <div style="grid-column: 1 / -1;"><span class="k">Cover selected:</span> ${escapeHtml(r.selectionSummary || "—")}</div>
  </div>

  <h2 class="section">Premium Breakdown</h2>
  <table class="bt">${rowsHtml}${summaryRowsHtml}</table>

  <div class="total-box"><span>Total Payable</span><strong>${fmtMoney(r.total)}</strong></div>

  ${warningsHtml ? `<div class="warn"><strong>Please note</strong><ul>${warningsHtml}</ul></div>` : ""}

  <h2 class="section">Documents Required</h2>
  <ul class="docs">${docsHtml}</ul>

  <div class="sign-row">
    <div class="sign-line">Authorized Signature</div>
    <div class="sign-line">Company Seal</div>
  </div>

  <div class="foot">
    This is an indicative premium quotation computed from the Bangladesh Marine Tariff (effective 13.01.2020, IDRA)
    using the Bimafy Marine Insurance Calculator. It is subject to underwriting acceptance, verification of the
    declared commodity/shipment details, and the Rules &amp; Regulations of the applicable tariff section. Figures
    marked "reconstructed" in the underlying tariff data should be re-confirmed before this quotation is treated as
    final. Stamp Duty and VAT shown reflect the rates entered by the preparer at the time of calculation and should
    be re-verified against current law. Valid for 15 days from the date of issue, or until the Bangladesh Marine
    Tariff is revised, whichever is earlier.
  </div>

  <script>window.addEventListener('load', function(){ setTimeout(function(){ window.print(); }, 200); });</script>
</body></html>`;
  }

  function openQuotationForPrint() {
    const html = buildQuotationHtml();
    if (!html) return;
    // Print via a hidden same-page iframe rather than window.open(): this sidesteps
    // pop-up blockers entirely (a real risk on a click that opens a *new* tab), and
    // is the standard reliable technique for "print a different document, in place".
    let iframe = document.getElementById("quotePrintFrame");
    if (!iframe) {
      iframe = document.createElement("iframe");
      iframe.id = "quotePrintFrame";
      iframe.style.position = "fixed";
      iframe.style.right = "0";
      iframe.style.bottom = "0";
      iframe.style.width = "0";
      iframe.style.height = "0";
      iframe.style.border = "0";
      document.body.appendChild(iframe);
    }
    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(html);
    doc.close();
  }

  function downloadQuotationHtml() {
    const html = buildQuotationHtml();
    if (!html) return;
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Bimafy-Marine-Quotation-${genQuoteRef()}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  init();
})();
