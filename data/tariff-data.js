/*
 * BANGLADESH MARINE TARIFF — structured data
 * Source: "Bangladesh Marine Tariffs Effective from 13.01.2020", approved by IDRA
 *         (Insurance Development & Regulatory Authority) on recommendation of the
 *         Central Rating Committee (CRC), per Article 17 of the Insurance Act 2010.
 *
 * This file is a JSON-compatible JS object (loaded via <script> so the calculator
 * works by double-clicking index.html, with no local server / fetch() / CORS issue).
 * A pure tariff-data.json copy is kept alongside for reference/editing in any JSON tool.
 *
 * All "value"/rate fields are PERCENT numbers exactly as printed in the tariff
 * (e.g. 0.45 means 0.45%). Premium = SumInsured * value / 100.
 *
 * confidence: "verified"   -> read cleanly from the source table, high confidence
 *             "reconstructed" -> table structure was OCR-damaged in the source docx;
 *                                 figure/position was inferred logically and should be
 *                                 confirmed against the printed tariff book before
 *                                 relying on it for a real quotation.
 */
const TARIFF_DATA = {
  meta: {
    title: "Bangladesh Marine Tariff",
    issuedBy: "Insurance Development & Regulatory Authority (IDRA), on recommendation of the Central Rating Committee (CRC)",
    effectiveDate: "2020-01-13",
    currency: "BDT",
    currencySymbol: "Tk.",
    lastDigitizedFrom: "Marine tariff.docx",
    disclaimer: "Digitized for internal use by Bimafy. Several tables in the source document were OCR-damaged; rows marked confidence:'reconstructed' should be re-checked against the official tariff book before being relied on for a binding quotation. This tool does not replace referral to the Central Rating Committee / IDRA for risks outside tariff scope."
  },

  // ---------------------------------------------------------------------
  // SECTION 1 — GENERAL RULES & REGULATIONS (apply across all sections
  // unless a specific section overrides them)
  // ---------------------------------------------------------------------
  generalRules: {
    minimumPremiumSpecificPolicy: 500,
    minimumPremiumDeclarationUnderOpenPolicy: 100,
    minimumPremiumPerAdditionalDocument: 100,
    ratesAreGross: true,
    discountPermitted: false,
    onDeckMultiplier: 2,
    onDeckNote: "On-deck cargo (excluding containerized cargo and Motor Vehicles) must be charged at double the applicable tariff rate. Containers shipped on deck are rated at normal tariff rates.",
    agencyCommission: {
      note: "Payable to licensed Agents/Brokers at rates approved under Insurance Law, calculated on Gross Premium. No fixed % given in tariff — configure per your company's approved scale.",
      defaultPct: 0
    },
    stampDuty: {
      pct: 0,
      editable: true,
      slab: { baseAmount: 20, baseThreshold: 100000, incrementAmount: 10, incrementBlock: 100000 },
      note: "Recoverable from the Assured. This tariff's own general rules just say 'per the Stamp Act 1899, calculated on Gross Premium' without a figure. The calculator instead defaults to the actual Schedule I (Policy of Insurance — sea insurance) ad-valorem slab: Tk.20 up to a policy value (Sum Insured) of Tk.1,00,000, plus Tk.10 for every additional Tk.1,00,000 or part thereof — corroborated against the current official Schedule I (as amended by the Finance Act 2022) via web search in Aug 2026, though the primary government PDF itself could not be directly fetched to confirm verbatim. A flat-%-of-premium mode is also offered as a manual override."
    },
    vat: {
      pct: 15,
      editable: true,
      note: "VAT and other taxes are charged to the insured per applicable law, calculated on Gross Premium. Pre-filled with the Bangladesh standard VAT rate — confirm current NBR rate before relying on it."
    },
    compulsoryExcess: [
      { appliesTo: "Vegetable oil in drums (import)", excessPct: 0.5, basis: "whole shipment" },
      { appliesTo: "Motor Vehicles unboxed (import)", excessAmount: 5000, basis: "flat, per shipment" },
      { appliesTo: "Tea, howsoever packed (import)", excessPct: 1, basis: "whole shipment" },
      { appliesTo: "Yarn, Artificial Fibre and/or Silk (import)", excessPct: 1, basis: "whole shipment" }
    ],
    extensionOfCoverRules: {
      importWaterborne: { standardDays: 60, extensionBlockDays: 15, extraPremiumPctFlat: 0.25, maxExtensionDays: 30, note: "+0.25% for each 15 days or part thereof, up to a max of 30 additional days." },
      importLandborneAirborne: { standardDays: 30, extensionBlockDays: 15, extraPremiumPctFlat: 0.25, maxExtensionDays: 30, note: "+0.25% for each 15 days or part thereof, up to a max of 30 additional days." },
      inlandTariff: { standardDays: 10, standardDaysAlt: 7, extensionBlockDays: 7, extraPremiumPctOfTariff: 25, maxExtensionWeeks: 2, note: "+25% of the tariff rate for each 7 days or part thereof, up to a max of 2 weeks." },
      inlandWaterborne: { standardDays: 30, extensionBlockDays: 7, extraPremiumPctOfTariff: 25, maxExtensionWeeks: 2, note: "+25% of the tariff rate for each 7 days or part thereof, up to a max of 2 weeks." }
    },
    minimumPremiumWarning: "It is not permissible to issue a specific Marine policy charging premium less than Tk.500, or a declaration/certificate under an Open Policy charging premium less than Tk.100 (unless full premium on the open policy was paid in advance)."
  },

  // ---------------------------------------------------------------------
  // VESSEL AGE / CLASSIFICATION LOADING (Institute Classification Clause,
  // Schedule No. 05 — advisory schedule). Simplified: this schedule in the
  // source has 5 cargo-category columns x A/B sub-columns that were not
  // legibly recoverable from the OCR text; we expose the clearest single
  // column (bulk/combination-carrier cargo, column "A") as a representative
  // surcharge. Always confirm exact cargo-category loading with underwriting.
  // ---------------------------------------------------------------------
  vesselAgeLoading: {
    note: "Vessels up to 15 years old (or liners up to 25 years on a regular advertised route) attract no age loading. Vessels over 15 years (non-liner) are surcharged per the Institute Classification Clause schedule. Figures below are a simplified representative column — confirm exact cargo-category loading with underwriting before binding.",
    confidence: "reconstructed",
    bands: [
      { band: "Up to 15 years (or classified liner up to 25 years)", surchargePct: 0 },
      { band: "16–20 years", surchargePct: 0.185 },
      { band: "21–25 years", surchargePct: 0.375 },
      { band: "26–30 years", surchargePct: 0.6 },
      { band: "Over 30 years", surchargePct: null, note: "At underwriters' discretion — refer to Central Rating Committee / IDRA." }
    ]
  },

  // ---------------------------------------------------------------------
  // SECTION 2 — WAR, STRIKES, RIOT & CIVIL COMMOTION (SRCC) TARIFF
  // The official Schedule 83 (country-by-country war rate table) was
  // unreadable in the source OCR. Modelled as a simple, editable flat
  // add-on with the well-documented ratios for specie/bullion/bonds.
  // ---------------------------------------------------------------------
  warSrcc: {
    note: "War and/or S.R.&C.C. risks are covered only in conjunction with Marine/Transit risk. Rate must be shown separately in the policy. The full country/route-by-route Schedule 83 could not be reliably digitized from this document (OCR damage) — a flat editable rate is used here as a placeholder. Confirm the exact scheduled rate for the specific destination with your reinsurer / the War Risks Rating Committee before binding.",
    defaultRatePct: 0.05,
    editable: true,
    cancellationClause: "Open policies/covers: War Risk cancellation clause required; War Risks max 7 days notice, S.R.&C.C. max 30 days notice (48 hours for shipments to/from USA).",
    valuableGoodsRatios: {
      sea: [
        { item: "Specie, Bank Notes and/or Diamonds (except gold/silver/coin in bullion room)", pctOfCargoScheduleRate: 100 },
        { item: "Gold, Silver and Coins shipped in Bullion Room by Liners only", pctOfCargoScheduleRate: 50 },
        { item: "Bonds and/or Securities by Registered Post", pctOfCargoScheduleRate: 50, minRatePct: 0.025 }
      ],
      air: [
        { item: "Bank notes and/or Diamonds and/or all other valuables", pctOfCargoScheduleRate: 100 },
        { item: "Specie and/or Bullion", pctOfCargoScheduleRate: 75, minRatePct: 0.0125 },
        { item: "Bonds and/or Securities by Registered Post", pctOfCargoScheduleRate: 25 }
      ]
    },
    delayToCargo: { upTo7Days: 0.005, eachAdditional7Days: 0.005, note: "Additional premium above the appropriate scale rate for voyages including a delay to cargo." },
    cargoStoredAfloat: {
      crudeOil: { ratePctPerAnnum: 0.12, minRatePct: 0.05 },
      otherCargo: { ratePctPerAnnum: 0.15, minRatePct: 0.05 }
    }
  },

  // ---------------------------------------------------------------------
  // SECTIONS 3–11
  // ---------------------------------------------------------------------
  sections: {

    // ============================= SECTION 3a: IMPORT — WATERBORNE ======
    importWaterborne: {
      label: "Import — Waterborne (by Steamer / Powered Vessel)",
      minimumPremium: 500,
      scope: "All imports into Bangladesh by steamer/powered vessel, from any place in the world except Israel. Excludes Specie, Bullion, Currency Notes, Securities, Precious Stones/Jewellery/Metals, Personal Effects, Postal Despatches, Bulk Petroleum Oil (non-petroleum bulk oils like edible oil are within scope).",
      schedules: {
        standard: {
          label: "Standard cargo (Rate Schedule 1 + 1A)",
          note: "ICC-'A' = ICC-'B' base rate (0.45%) PLUS the sum of all five Schedule 1A loadings applicable to the selected commodity. ICC-'B' and ICC-'C' are flat regardless of commodity.",
          base: { ICC_B: 0.45, ICC_C: 0.30, ICC_A_base: 0.45 },
          schedule1A_columns: ["ND", "TP", "HooksHolingBurstingTearingLeakage", "RFWD_Extraneous_Heating", "BreakageScratchingSplitting"],
          schedule1A: [
            { no: 1, item: "Machinery, spare parts & accessories for Industrial/Agriculture & Earthmoving Machinery (excl. Tractors)", addOns: { ND: 0.18, TP: 0.11, HooksHolingBurstingTearingLeakage: 0.11, RFWD_Extraneous_Heating: 0.07, BreakageScratchingSplitting: 0.36 } },
            { no: 2, item: "Office Machinery (Computers, Calculators, Typewriters, Photo-Copiers etc.), Garments accessories", addOns: { ND: 0.18, TP: 0.50, HooksHolingBurstingTearingLeakage: 0.11, RFWD_Extraneous_Heating: 0.11, BreakageScratchingSplitting: 0.72 } },
            { no: 3, item: "Cast iron Pipes & other castings", addOns: { ND: 0.18, TP: 0.11, HooksHolingBurstingTearingLeakage: 0.07, BreakageScratchingSplitting: 0.72 } },
            { no: 4, item: "Sanitary ware, Earthenware, Porcelainware, Glassware, Tiles & Bricks, Asbestos Sheet & Ridges, Graphite Sheets/Rods/Tubes, raw materials of ceramic industries", addOns: { ND: 0.18, TP: 0.11, HooksHolingBurstingTearingLeakage: 0.07, RFWD_Extraneous_Heating: 0.11, BreakageScratchingSplitting: 2.52 } },
            { no: 5, item: "Carbon Electrodes/Rods used for manufacture of Dry Cell Batteries", addOns: { ND: 0.18, TP: 0.11, HooksHolingBurstingTearingLeakage: 0.07, RFWD_Extraneous_Heating: 0.13, BreakageScratchingSplitting: 0.14 } },
            { no: 6, item: "Fire Bricks & Refractories", addOns: { ND: 0.14, TP: 0.11, HooksHolingBurstingTearingLeakage: 0.11, RFWD_Extraneous_Heating: 0.14, BreakageScratchingSplitting: 2.00 } },
            { no: 7, item: "Electrical Goods (except items 8 & 9)", addOns: { ND: 0.18, TP: 0.14, HooksHolingBurstingTearingLeakage: 0.07, RFWD_Extraneous_Heating: 0.18, BreakageScratchingSplitting: 0.58 } },
            { no: 8, item: "Electrical Tubes, Bulbs, Valves, Switch Fuses/Gears, Distribution Boards, Fuse Units, Insulators, X-ray Tubes/Plates & Photographic Plates", addOns: { ND: 0.18, TP: 0.18, HooksHolingBurstingTearingLeakage: 0.07, RFWD_Extraneous_Heating: 0.18, BreakageScratchingSplitting: 2.16 } },
            { no: 9, item: "Refrigerators, Air-conditioners, Radios, Radiograms, Tape Recorders, Record Players, Washing Machines, Electric & Gas Cookers/Ranges, TVs, VCR/VTR, Juicers, Mixers", addOns: { ND: 0.18, TP: 0.11, HooksHolingBurstingTearingLeakage: 0.11, RFWD_Extraneous_Heating: 0.18, BreakageScratchingSplitting: 1.98 } },
            { no: 10, item: "Sheet/Plate Glass, Special/Moulded Glass (Wind Screens, Wired Glass etc.)", addOns: { ND: 0.18, TP: 0.11, HooksHolingBurstingTearingLeakage: 0.11, RFWD_Extraneous_Heating: 0.14, BreakageScratchingSplitting: 3.25 } },
            { no: 11, item: "Survey/Photographic/Scientific Laboratory/Optical Equipment & X-Ray Machines, medical equipment, lab equipment, optical equipment, medical beds etc.", addOns: { ND: 0.18, TP: 0.25, HooksHolingBurstingTearingLeakage: 0.11, RFWD_Extraneous_Heating: 0.18, BreakageScratchingSplitting: 1.15 } },
            { no: 12, item: "Video/Audio Cassette Tapes", addOns: { ND: 0.18, TP: 0.25, HooksHolingBurstingTearingLeakage: 0.11, RFWD_Extraneous_Heating: 0.18, BreakageScratchingSplitting: 0.14 } },
            { no: 13, item: "Empty Bottles & Vials", addOns: { ND: 0.18, TP: 0.14, HooksHolingBurstingTearingLeakage: 0.07, RFWD_Extraneous_Heating: 0.18, BreakageScratchingSplitting: 2.16 } },
            { no: 14, item: "Empty LPG Containers & Plastic empty LPG Composite Cylinder", addOns: { ND: 0.18, TP: 0.14, HooksHolingBurstingTearingLeakage: 0.07, RFWD_Extraneous_Heating: 0.07, BreakageScratchingSplitting: 0.36 } },
            { no: 15, item: "Batteries for Motor Vehicles", addOns: { ND: 0.18, TP: 0.11, HooksHolingBurstingTearingLeakage: 0.07, RFWD_Extraneous_Heating: 0.18, BreakageScratchingSplitting: 1.25 } },
            { no: 16, item: "All other Batteries & Battery Containers (incl. components)", addOns: { ND: 0.25, TP: 0.14, HooksHolingBurstingTearingLeakage: 0.07, RFWD_Extraneous_Heating: 0.18, BreakageScratchingSplitting: 1.25 } },
            { no: 17, item: "Dry or Inert Cells", addOns: { ND: 0.18, TP: 0.14, HooksHolingBurstingTearingLeakage: 0.07, RFWD_Extraneous_Heating: 0.18, BreakageScratchingSplitting: 1.08 } },
            { no: 18, item: "Parts & Accessories of Cycles, Motor Cycles, Motor Cars, Motor Rickshaw, Tractors and other Vehicles", addOns: { ND: 0.25, TP: 0.25, HooksHolingBurstingTearingLeakage: 0.11, RFWD_Extraneous_Heating: 0.18, BreakageScratchingSplitting: 0.36 } },
            { no: 19, item: "Galvanized Iron & Steel Sheets/Pipes, Mild Steel Sheets, Black Plain Iron Sheets & Tin Plates, Billets for steel mills", addOns: { ND: 0.18, TP: 0.14, HooksHolingBurstingTearingLeakage: 0.07, RFWD_Extraneous_Heating: 0.18 } },
            { no: 20, item: "Liquids in Drums, Casks, Barrels, Glass Carboys & Tins; all types of chemicals (others below), raw materials of Cosmetics industries", addOns: { ND: 0.18, TP: 0.14, HooksHolingBurstingTearingLeakage: 0.58, RFWD_Extraneous_Heating: 0.14 } },
            { no: 21, item: "Liquids in Plastic Carboys, goods in plastic bottles/containers", addOns: { ND: 0.18, TP: 0.14, HooksHolingBurstingTearingLeakage: 0.58, RFWD_Extraneous_Heating: 0.14 } },
            { no: 22, item: "Tallows, greases & jellified substances in Drums, Casks, Barrels & Tins", addOns: { ND: 0.18, TP: 0.25, HooksHolingBurstingTearingLeakage: 0.50, RFWD_Extraneous_Heating: 0.14 } },
            { no: 23, item: "Powders, Gums & Resins in Drums, Casks, Barrels & Cartons", addOns: { ND: 0.18, TP: 0.25, HooksHolingBurstingTearingLeakage: 0.18, RFWD_Extraneous_Heating: 0.18 } },
            { no: 24, item: "Bottled Goods in cases & cartons", addOns: { ND: 0.25, TP: 0.25, HooksHolingBurstingTearingLeakage: 0.72, RFWD_Extraneous_Heating: 0.18 } },
            { no: 25, item: "Tinned Goods in cases & cartons, all kinds of beverage", addOns: { ND: 0.25, TP: 0.25, HooksHolingBurstingTearingLeakage: 0.18, RFWD_Extraneous_Heating: 0.18 } },
            { no: 26, item: "Plastic Bottled goods in cases & cartons, Medicine in cartons/pesticides in bags or cartons", addOns: { ND: 0.25, TP: 0.25, HooksHolingBurstingTearingLeakage: 0.25, RFWD_Extraneous_Heating: 0.18 } },
            { no: 27, item: "Powders, Gums, Resins & others in bags", addOns: { ND: 0.18, TP: 0.25, HooksHolingBurstingTearingLeakage: 0.11, RFWD_Extraneous_Heating: 0.18 } },
            { no: 28, item: "Cement in bags", addOns: { ND: 0.18, TP: 0.72, HooksHolingBurstingTearingLeakage: 0.36, RFWD_Extraneous_Heating: 0.18 } },
            { no: 29, item: "Yarn, Art Fibre &/or Silk in fully pressed iron bound bales/wooden cases; raw cotton in fully pressed bales, carpet", addOns: { ND: 0.18, TP: 0.29, HooksHolingBurstingTearingLeakage: 0.11, RFWD_Extraneous_Heating: 0.18 } },
            { no: 30, item: "Yarn, Art Fibre &/or Silk in other packing", addOns: { ND: 0.25, TP: 0.50, HooksHolingBurstingTearingLeakage: 0.14, RFWD_Extraneous_Heating: 0.18 } },
            { no: 31, item: "Pants & Second-hand Clothing", addOns: { ND: 0.25, TP: 0.45, HooksHolingBurstingTearingLeakage: 0.18, RFWD_Extraneous_Heating: 0.18 } },
            { no: 32, item: "Paper in Bales, Pulp, Passport (blank/printed), Toys & playing cards for games", addOns: { ND: 0.18, TP: 0.58, HooksHolingBurstingTearingLeakage: 0.14, RFWD_Extraneous_Heating: 0.18 } },
            { no: 33, item: "News Print/Paper in Reels subject to ½\" cutting warranty, Stationeries, pens, Magazines etc.", addOns: { ND: 0.18, TP: 0.25, HooksHolingBurstingTearingLeakage: 0.11, RFWD_Extraneous_Heating: 0.18 } },
            { no: 34, item: "News Print/Paper in Reels without warranty", addOns: { ND: 0.18, TP: 0.25, HooksHolingBurstingTearingLeakage: 0.11, RFWD_Extraneous_Heating: 0.18 } },
            { no: 35, item: "Stainless Strip 1½\" width in spools/reels packed in airtight cases (for razor blade manufacture)", addOns: { ND: 0.18, TP: 0.25, HooksHolingBurstingTearingLeakage: 0.11, RFWD_Extraneous_Heating: 0.18, BreakageScratchingSplitting: 0.07 } },
            { no: 36, item: "Hides & Skins (Raw Pickled Lamp, Sheep), Finished leather, leather goods (footwear, bags etc.), Animal Health Products", addOns: { ND: 0.18, TP: 0.25, HooksHolingBurstingTearingLeakage: 0.11, RFWD_Extraneous_Heating: 0.18, BreakageScratchingSplitting: 0.04 } },
            { no: 37, item: "Photographic Papers in small card-board boxes repacked in wooden cases", addOns: { ND: 0.18, TP: 0.36, HooksHolingBurstingTearingLeakage: 0.18, RFWD_Extraneous_Heating: 0.18, BreakageScratchingSplitting: 0.04 } },
            { no: 38, item: "Aluminum Foil Strips in Cases", addOns: { ND: 0.18, TP: 0.32, HooksHolingBurstingTearingLeakage: 0.11, RFWD_Extraneous_Heating: 0.18, BreakageScratchingSplitting: 0.07 } },
            { no: 39, item: "Potato Seeds in Bags/Cases", addOns: { ND: 0.18, TP: 0.61, HooksHolingBurstingTearingLeakage: 0.14, RFWD_Extraneous_Heating: 0.22 } },
            { no: 40, item: "Iron or Steel Wire packed in Metallic Drums", addOns: { ND: 0.18, TP: 0.25, HooksHolingBurstingTearingLeakage: 0.11, RFWD_Extraneous_Heating: 0.14 } },
            { no: 41, item: "Iron or Steel Wire packed in Non-Metallic Drums", addOns: { ND: 0.18, TP: 0.25, HooksHolingBurstingTearingLeakage: 0.11, RFWD_Extraneous_Heating: 0.18 } },
            { no: 42, item: "All grains and pulses including seeds in bags", addOns: { ND: 0.10, TP: 0.11, HooksHolingBurstingTearingLeakage: 0.11, RFWD_Extraneous_Heating: 0.11 } },
            { no: 43, item: "Sugar/Salt in bags", addOns: { ND: 0.10, TP: 0.15, HooksHolingBurstingTearingLeakage: 0.15, RFWD_Extraneous_Heating: 0.20 } },
            { no: 44, item: "All other goods not otherwise provided for herein", addOns: { ND: 0.25, TP: 0.72, HooksHolingBurstingTearingLeakage: 0.14, RFWD_Extraneous_Heating: 0.18, BreakageScratchingSplitting: 0.94 } },
            { no: 45, item: "PVC Resin, T.P.M.C Rubber, all kinds of plastic mould, Thread Rubber, Bonding Gum, Rubber Compound Sheet", addOns: { ND: 0.18, TP: 0.25, HooksHolingBurstingTearingLeakage: 0.18, RFWD_Extraneous_Heating: 0.18 } },
            { no: 46, item: "Poultry Feed, Fish Feed/Meal, Animal Feeding, Mineral & Vitamin Pre-mix for poultry/hatchery industries", addOns: { ND: 0.18, TP: 0.25, HooksHolingBurstingTearingLeakage: 0.11, RFWD_Extraneous_Heating: 0.18 } },
            { no: 47, item: "Bags used for Cement only", addOns: { ND: 0.10, TP: 0.11, HooksHolingBurstingTearingLeakage: 0.11, RFWD_Extraneous_Heating: 0.11 } },
            { no: 48, item: "Soya Cake, Soyabean Extraction and/or Oil Cake", addOns: { ND: 0.10, TP: 0.11, HooksHolingBurstingTearingLeakage: 0.11, RFWD_Extraneous_Heating: 0.11 } },
            { no: 49, item: "Concrete/Wooden Poles used as Electric Pillar", addOns: { ND: 0.25, TP: 0.50, HooksHolingBurstingTearingLeakage: 0.14, RFWD_Extraneous_Heating: 0.18, BreakageScratchingSplitting: 0.50 } },
            { no: 50, item: "Bolts, Nuts, Files (except other hardware items in this tariff)", addOns: { ND: 0.18, TP: 0.11, HooksHolingBurstingTearingLeakage: 0.11, RFWD_Extraneous_Heating: 0.07, BreakageScratchingSplitting: 0.36 } },
            { no: 51, item: "Olive Oil, Cod Liver Oil in carton/tin", addOns: { ND: 0.18, TP: 0.14, HooksHolingBurstingTearingLeakage: 0.58, RFWD_Extraneous_Heating: 0.14 } },
            { no: 52, item: "Personal effects and Household goods", addOns: { ND: 0.18, TP: 0.11, HooksHolingBurstingTearingLeakage: 0.11, RFWD_Extraneous_Heating: 0.18, BreakageScratchingSplitting: 1.50 } },
            { no: 53, item: "Tyres for all kinds of Vehicles", addOns: { ND: 0.25, TP: 0.25, HooksHolingBurstingTearingLeakage: 0.11, RFWD_Extraneous_Heating: 0.18, BreakageScratchingSplitting: 0.36 } },
            { no: 54, item: "Wooden log (except electric pillar)", addOns: { ND: 0.25, TP: 0.72, HooksHolingBurstingTearingLeakage: 0.14, RFWD_Extraneous_Heating: 0.18 } },
            { no: 55, item: "Timber & other timber products (paper products, wood pulp, craft liner board, newsprints etc.)", addOns: { ND: 0.25, TP: 0.72, HooksHolingBurstingTearingLeakage: 0.14, RFWD_Extraneous_Heating: 0.18 } },
            { no: 56, item: "Artificial hair", addOns: { ND: 0.18, TP: 0.29, HooksHolingBurstingTearingLeakage: 0.11, RFWD_Extraneous_Heating: 0.18 } },
            { no: 57, item: "Gas Lighter", addOns: { ND: 0.18, TP: 0.11, HooksHolingBurstingTearingLeakage: 0.11, RFWD_Extraneous_Heating: 0.18, BreakageScratchingSplitting: 1.25 } },
            { no: 58, item: "Watches & Clocks", addOns: { ND: 0.18, TP: 0.11, HooksHolingBurstingTearingLeakage: 0.11, RFWD_Extraneous_Heating: 0.18, BreakageScratchingSplitting: 1.25 } },
            { no: 59, item: "Goods in Glass Carboys", addOns: { ND: 0.18, TP: 0.11, HooksHolingBurstingTearingLeakage: 0.07, RFWD_Extraneous_Heating: 0.11, BreakageScratchingSplitting: 2.00 } },
            { no: 60, item: "Tar and/or its liquid products in drums/tins", addOns: { ND: 0.18, TP: 0.14, HooksHolingBurstingTearingLeakage: 0.58, RFWD_Extraneous_Heating: 0.14 } },
            { no: 61, item: "Cattle/Animals", addOns: { ND: 0.25, TP: 0.72, HooksHolingBurstingTearingLeakage: 0.14, RFWD_Extraneous_Heating: 0.18 }, note: "Loss/damage from insufficient/unsuitable/faulty stowage and death by disease/epidemic in transit are NOT covered." },
            { no: 62, item: "Stone", addOns: { ND: 0.20, TP: 0.20, HooksHolingBurstingTearingLeakage: 0.10, RFWD_Extraneous_Heating: 0.20 } }
          ],
          furnitureNote: { item: "Furniture, Fixtures, Fittings and Interior Decorations", ICC_A: 1.80, ICC_B: 0.45, ICC_C: 0.30, confidence: "verified" }
        },

        financedByLoan: {
          label: "Financed under Aid/Grant/Loan (Rate Schedule 1B)",
          note: "Flat concessional rate — single figure given in source; treat as the all-in rate for this scheme.",
          confidence: "verified",
          rows: [
            { no: 1, item: "Machinery and Spare Parts", flatRatePct: 0.50 },
            { no: 2, item: "Other Cargoes", flatRatePct: 0.60 }
          ]
        },

        specialConsideration: {
          label: "Special Consideration commodities (Rate Schedule 1C)",
          confidence: "verified",
          rows: [
            { no: "1", item: "Motor Vehicles in CBU condition — On Deck", cover: [ { label: "ICC-A", value: 1.08 }, { label: "ICC-B", value: 0.54 }, { label: "ICC-C", value: 0.43 } ] },
            { no: "1", item: "Motor Vehicles in CBU condition — Under Deck/Container", cover: [ { label: "ICC-A", value: 0.72 }, { label: "ICC-B", value: 0.43 }, { label: "ICC-C", value: 0.36 } ] },
            { no: "2", item: "Telecommunication Equipment incl. Mobile Phone sets — with 1% Excess of EEL", cover: [ { label: "ICC-A", value: 0.15 }, { label: "ICC-B", value: 0.10 }, { label: "ICC-C", value: 0.08 }, { label: "ICC-B+ND", value: 0.12 }, { label: "ICC-B+TPND", value: 0.14 }, { label: "ICC-C+ND", value: 0.10 }, { label: "ICC-C+TPND", value: 0.11 } ], confidence: "verified" },
            { no: "2", item: "Telecommunication Equipment incl. Mobile Phone sets — without 1% Excess of EEL", cover: [ { label: "ICC-A", value: 0.19 }, { label: "ICC-B", value: 0.13 }, { label: "ICC-C", value: 0.09 }, { label: "ICC-B+ND", value: 0.15 }, { label: "ICC-B+TPND", value: 0.18 }, { label: "ICC-C+ND", value: 0.12 }, { label: "ICC-C+TPND", value: 0.13 } ], confidence: "verified" },
            { no: "3", item: "TV Channel Machinery and Equipment — with 1% Excess of EEL", cover: [ { label: "ICC-A", value: 0.15 }, { label: "ICC-B", value: 0.10 }, { label: "ICC-C", value: 0.08 }, { label: "ICC-B+ND", value: 0.12 }, { label: "ICC-B+TPND", value: 0.14 }, { label: "ICC-C+ND", value: 0.10 }, { label: "ICC-C+TPND", value: 0.11 } ], confidence: "verified" },
            { no: "4", item: "Power Plant Machinery, Spares & Equipment — with 1% Excess of EEL (min Tk.5 Lac), excludes War & SRCC", cover: [ { label: "ICC-A", value: 0.16 }, { label: "ICC-B", value: 0.14 }, { label: "ICC-C", value: 0.09 } ] },
            { no: "4", item: "Power Plant Machinery, Spares & Equipment — without any Excess", cover: [ { label: "ICC-A", value: 0.48 }, { label: "ICC-B", value: 0.15 }, { label: "ICC-C", value: 0.10 } ] },
            { no: "5", item: "Radio/Television/Freeze/AC in CKD & CBU condition", cover: [ { label: "ICC-A", value: 3.06 }, { label: "ICC-B", value: 0.45 }, { label: "ICC-C", value: 0.30 }, { label: "ND", value: 0.18 }, { label: "TPND", value: 0.29 } ], confidence: "verified" },
            { no: "6", item: "Solar Power Systems — Machinery/Equipment/Associated Items, with 1% Excess (min Tk.2.5 Lac EEL)", cover: [ { label: "ICC-A", value: 0.18 }, { label: "ICC-B", value: 0.14 }, { label: "ICC-C", value: 0.09 } ] },
            { no: "6", item: "Solar Power Systems — Machinery/Equipment/Associated Items, without Excess", cover: [ { label: "ICC-A", value: 0.25 }, { label: "ICC-B", value: 0.20 }, { label: "ICC-C", value: 0.12 } ] },
            { no: "7", item: "Frozen Meat, Fish, Fruits & Seeds (excluding Rejection Clause)", cover: [ { label: "ICC-A", value: 2.00 }, { label: "ICC-B", value: 0.45 }, { label: "ICC-C", value: 0.30 } ] },
            { no: "8", item: "Textile/Spinning Mills under BTMA (Local) — Machinery, Raw materials and Spares", cover: [ { label: "ICC-A", value: 0.57 }, { label: "ICC-B", value: 0.21 }, { label: "ICC-C", value: 0.16 } ] },
            { no: "9", item: "Coal", flatRatePct: 1.15, note: "Institute Coal Clauses 1.10.1982" }
          ]
        },

        bulkShipment: {
          label: "Bulk Shipment (Rate Schedule 1D)",
          confidence: "verified",
          rows: [
            { no: "1", item: "Fertilizer in Bulk (0.50% excess of SI)", cover: [ { label: "ICC-A", value: 0.80 }, { label: "ICC-B", value: 0.45 }, { label: "ICC-C", value: 0.30 } ] },
            { no: "1", item: "Fertilizer in Bags (0.50% excess of SI)", cover: [ { label: "ICC-A", value: 0.60 }, { label: "ICC-B", value: 0.45 }, { label: "ICC-C", value: 0.30 } ] },
            { no: "2", item: "Petroleum — under Bulk Oil Clause, 0.30% excess of SI", cover: [ { label: "ICC-A", value: 0.23 }, { label: "ICC-B", value: 0.11 }, { label: "ICC-C", value: 0.07 } ] },
            { no: "3", item: "Cement Clinker/Gypsum in Bulk (supervised loading/discharge by international surveyors, ICC-A)", cover: [ { label: "ICC-A", value: 0.54 }, { label: "ICC-B", value: 0.34 }, { label: "ICC-C", value: 0.23 } ] },
            { no: "4", item: "Edible Oil in crude form in Bulk (0.50% deductible of SI)", cover: [ { label: "ICC-A", value: 0.23 }, { label: "ICC-B", value: 0.14 }, { label: "ICC-C", value: 0.09 } ] },
            { no: "5", item: "Vegetable Oil and/or Meals(Granules) and/or Tallow and/or Fats — excluding contamination, 0.50% excess of SI", cover: [ { label: "ICC-A", value: 0.90 } ] },
            { no: "5", item: "Vegetable Oil and/or Meals(Granules) and/or Tallow and/or Fats — including contamination, 0.50% excess of SI", cover: [ { label: "ICC-A", value: 1.35 } ] },
            { no: "6", item: "Furnace Oil (Institute Bulk Oil Clause 1-2-83, War & Strikes)", cover: [ { label: "ICC-A", value: 0.36 } ] },
            { no: "7", item: "Lubricant Oil & Finished Products — finished oils in drums/tins packed in carton", cover: [ { label: "ICC-A", value: 0.45 }, { label: "ICC-B", value: 0.27 }, { label: "ICC-C", value: 0.09 } ] },
            { no: "7", item: "Lubricant Oil & Finished Products — additives & chemical oils in drums/tins packed in carton", cover: [ { label: "ICC-A", value: 0.45 }, { label: "ICC-B", value: 0.27 }, { label: "ICC-C", value: 0.09 } ] },
            { no: "7", item: "Lubricant Oil & Finished Products — base oil in ISO Tank & Flexi Tanks", cover: [ { label: "ICC-A", value: 0.36 }, { label: "ICC-B", value: 0.27 }, { label: "ICC-C", value: 0.07 } ] },
            { no: "7", item: "Lubricant Oil & Finished Products — base oil in Bulk", cover: [ { label: "ICC-A", value: 0.36 }, { label: "ICC-B", value: 0.27 }, { label: "ICC-C", value: 0.07 } ] },
            { no: "8", item: "Crude Salt in Bulk (2% excess of SI)", cover: [ { label: "ICC-A", value: 1.50 }, { label: "ICC-B", value: 0.45 }, { label: "ICC-C", value: 0.30 } ] },
            { no: "9", item: "Bitumen in Bulk — by Chartered/Non-Chartered vessel, at value at risk", cover: [ { label: "ICC-C", value: 0.30 } ] },
            { no: "9", item: "Bitumen in Bulk — with 1% excess of SI", cover: [ { label: "ICC-A", value: 0.86 }, { label: "ICC-B", value: 0.45 } ] },
            { no: "9", item: "Bitumen in Bulk — with 2% excess of SI", cover: [ { label: "ICC-A", value: 0.72 }, { label: "ICC-B", value: 0.43 } ] },
            { no: "9", item: "Bitumen in Bulk — with 3% excess of SI", cover: [ { label: "ICC-A", value: 0.58 }, { label: "ICC-B", value: 0.29 } ] },
            { no: "9", item: "Bitumen in Bulk — with 4% excess of SI", cover: [ { label: "ICC-A", value: 0.43 }, { label: "ICC-B", value: 0.22 } ] },
            { no: "10", item: "LP Gas in Bulk (0.30% excess of SI)", cover: [ { label: "ICC-A", value: 0.18 }, { label: "ICC-B", value: 0.09 }, { label: "ICC-C", value: 0.06 } ] },
            { no: "11", item: "Pharmaceuticals Chemicals in Bulk shipment", cover: [ { label: "ICC-A", value: 1.08 }, { label: "ICC-B", value: 0.45 }, { label: "ICC-C", value: 0.30 } ] },
            { no: "12", item: "Rice & Wheat in Bulk Shipment — without any excess", cover: [ { label: "ICC-A", value: 0.65 }, { label: "ICC-B", value: 0.38 }, { label: "ICC-C", value: 0.27 }, { label: "ICC-B+TPND", value: 0.49 }, { label: "ICC-C+TPND", value: 0.38 } ], confidence: "verified", note: "Cross-checked against a second independent transcription (Aug 2026) — corrected: the B+TPND/C+TPND combo rates belong to this row, not the '1% excess' row below." },
            { no: "12", item: "Rice & Wheat in Bulk Shipment — with 1% excess of SI", cover: [ { label: "ICC-A", value: 0.54 } ], confidence: "verified" },
            { no: "12", item: "Rice & Wheat in Bulk Shipment — with 2% excess of SI", cover: [ { label: "ICC-A", value: 0.43 } ], confidence: "verified" },
            { no: "12", item: "Rice & Wheat in Bulk Shipment — with 3% excess of SI", cover: [ { label: "ICC-A", value: 0.32 } ], confidence: "verified" },
            { no: "13", item: "Raw Sugar/Sugar in Bulk and Sugar in Bags (2% excess of SI)", cover: [ { label: "ICC-A", value: 0.70 }, { label: "ICC-B", value: 0.45 }, { label: "ICC-C", value: 0.30 } ] }
          ],
          conditionsForItem12: "Warranted: vessel classed per Institute Classification Clause (01.01.2001); loading supervised by Lloyd's/internationally recognized surveyors with certificate; discharge supervised likewise; Cargo ISM Endorsement.",
          note: "Bulk shipment of any cargo not listed above must be referred in detail to the Central Rating Committee, IDRA."
        },

        exportOrientedIndustries: {
          label: "100% Export Oriented Industries import (Rate Schedule 1E)",
          note: "Machinery, Raw Materials & Spares for valid Export-Oriented industry members. Rates shown: ICC-A / ICC-B / ICC-C, plus ICC-B+ND / ICC-B+TPND / ICC-C+ND / ICC-C+TPND combination rates.",
          confidence: "verified",
          rows: [
            { no: 1, item: "Valid BGMEA-Certified Industries (within/outside EPZ) — BGMEA members only", cover: [ { label: "ICC-A", value: 0.50 }, { label: "ICC-B", value: 0.19 }, { label: "ICC-C", value: 0.14 }, { label: "ICC-B+ND", value: 0.32 }, { label: "ICC-B+TPND", value: 0.36 }, { label: "ICC-C+ND", value: 0.26 }, { label: "ICC-C+TPND", value: 0.31 } ] },
            { no: 2, item: "Valid BKMEA-Certified Industries (within/outside EPZ) — BKMEA members only", cover: [ { label: "ICC-A", value: 0.50 }, { label: "ICC-B", value: 0.19 }, { label: "ICC-C", value: 0.14 }, { label: "ICC-B+ND", value: 0.32 }, { label: "ICC-B+TPND", value: 0.36 }, { label: "ICC-C+ND", value: 0.26 }, { label: "ICC-C+TPND", value: 0.31 } ] },
            { no: 3, item: "Valid SME-Certified Industries (ADB-aided and non-ADB-aided)", cover: [ { label: "ICC-A", value: 0.50 }, { label: "ICC-B", value: 0.19 }, { label: "ICC-C", value: 0.14 }, { label: "ICC-B+ND", value: 0.32 }, { label: "ICC-B+TPND", value: 0.36 }, { label: "ICC-C+ND", value: 0.26 }, { label: "ICC-C+TPND", value: 0.31 } ] },
            { no: 4, item: "BOI-approved 100% Export Oriented Industries (within/outside EPZ)", cover: [ { label: "ICC-A", value: 0.81 }, { label: "ICC-B", value: 0.29 }, { label: "ICC-C", value: 0.22 }, { label: "ICC-B+ND", value: 0.47 }, { label: "ICC-B+TPND", value: 0.54 }, { label: "ICC-C+ND", value: 0.40 }, { label: "ICC-C+TPND", value: 0.47 } ] },
            { no: 5, item: "BTMA-Membership 100% Export Oriented Textile/Spinning Mills — BTMA members only", cover: [ { label: "ICC-A", value: 0.50 }, { label: "ICC-B", value: 0.19 }, { label: "ICC-C", value: 0.14 }, { label: "ICC-B+ND", value: 0.32 }, { label: "ICC-B+TPND", value: 0.36 }, { label: "ICC-C+ND", value: 0.26 }, { label: "ICC-C+TPND", value: 0.31 } ] }
          ],
          termsNote: "Other terms per Circular Nos. Non-Life 71/2019, 72/2019, 73/2019 (09.09.2019) for BGMEA/BKMEA/BTMA; Circular Nos. General 11/2006 & 12/2007 for SME (10% tariff discount NOT applicable on these revised rates)."
        }
      },
      extensionBeyond60Days: "Cover may be extended (goods lying in carrier's premises/warehouse) for up to a further 30 days beyond the standard 60, at +0.25% per 15 days or part, on written request at least 10 days before expiry."
    },

    // ============================= SECTION 3b: IMPORT — LANDBORNE =======
    importLandborne: {
      label: "Import — Landborne (Rail/Lorry/Truck from India, Nepal & Bhutan)",
      minimumPremium: 500,
      scope: "Import from India, Nepal & Bhutan by Lorry/Truck/Rail (own power), warehouse-to-warehouse.",
      confidence: "verified",
      schedules: {
        generalPurpose: {
          label: "General Purpose",
          rows: [
            { item: "Excluding commodities in Schedule A & B", cover: [ { label: "Rail/Lorry Risk only", value: 0.43 }, { label: "Rail/Lorry All Risks", value: 0.83 } ] },
            { item: "Commodities as per Schedule A (Extra Hazardous/Fragile)", cover: [ { label: "Rail/Lorry All Risks", value: 1.26 } ] },
            { item: "Commodities as per Schedule B (Hazardous/Fragile)", cover: [ { label: "Rail/Lorry Risk only", value: 0.76 }, { label: "Rail/Lorry All Risks", value: 1.08 } ] }
          ]
        },
        exportOrientedMembership: {
          label: "100% Export Oriented Industries — BGMEA/BKMEA/BTMA/SME membership",
          rows: [
            { item: "Excluding commodities in Schedule A & B", cover: [ { label: "Rail/Lorry Risk only", value: 0.20 }, { label: "Rail/Lorry All Risks", value: 0.36 } ] },
            { item: "Commodities as per Schedule A", cover: [ { label: "Rail/Lorry All Risks", value: 0.58 } ] },
            { item: "Commodities as per Schedule B", cover: [ { label: "Rail/Lorry All Risks", value: 0.47 } ] }
          ]
        },
        exportOrientedEpz: {
          label: "100% Export Oriented Industries — Within/Outside EPZ",
          rows: [
            { item: "Excluding commodities in Schedule A & B", cover: [ { label: "Rail/Lorry Risk only", value: 0.29 }, { label: "Rail/Lorry All Risks", value: 0.58 } ] },
            { item: "Commodities as per Schedule A", cover: [ { label: "Rail/Lorry All Risks", value: 0.94 } ] },
            { item: "Commodities as per Schedule B", cover: [ { label: "Rail/Lorry All Risks", value: 0.76 } ] }
          ]
        },
        speciallyRated: {
          label: "Specially Rated Items",
          rows: [
            { no: 1, item: "Import of Dal (Pulse)", cover: [ { label: "Risk only", value: 0.25 }, { label: "All Risks", value: 0.90 } ] },
            { no: 2, item: "Import of Boulder Stone", cover: [ { label: "Risk only", value: 0.14 }, { label: "All Risks", value: 0.25 } ] },
            { no: 3, item: "Fresh Fish (in gunny bags, sealed wagon, 0.50% excess on E&E loss)", cover: [ { label: "Risk only", value: 0.43 }, { label: "All Risks", value: 0.65 } ] },
            { no: 4, item: "Crop — Rice, Wheat, Maize (gunny/polyester bags, sealed wagon, without excess)", cover: [ { label: "Risk only", value: 0.25 }, { label: "All Risks", value: 0.90 } ] },
            { no: 5, item: "Crop — Rice, Wheat, Maize (gunny/polyester bags, sealed wagon, with 0.5% excess of SI)", cover: [ { label: "Risk only", value: 0.25 }, { label: "All Risks", value: 0.79 } ] },
            { no: 6, item: "Cattle — Cows, Buffaloes, Goat, Sheep", cover: [ { label: "Risk only", value: 0.43 }, { label: "All Risks", value: 0.86 } ], note: "Insufficient/faulty stowage loss and death by disease/epidemic are NOT covered." },
            { no: 7, item: "Cement — Cement Clinkers/Stone (0.50% excess of SI)", cover: [ { label: "Risk only", value: 0.23 }, { label: "All Risks", value: 0.54 } ] },
            { no: 8, item: "Crop Bran — Wheat/Rice/Maize Bran, Mustard seed oil cake, Dry Chillies", cover: [ { label: "Risk only", value: 0.36 }, { label: "All Risks", value: 0.43 } ] },
            { no: 9, item: "Perishable Goods — Onion, Garlic, Ginger, Fresh Fruits (gunny bags, sealed wagon, 0.50% excess on E&E loss)", cover: [ { label: "Risk only", value: 0.29 }, { label: "All Risks", value: 0.43 } ] },
            { no: 10, item: "Dairy & Poultry Feed (gunny/polyester bags, sealed wagon, without excess)", cover: [ { label: "Risk only", value: 0.25 }, { label: "All Risks", value: 0.35 } ] },
            { no: 11, item: "Telecommunication — Machinery, Equipment & Mobile phones", cover: [ { label: "Risk only", value: 0.25 }, { label: "All Risks", value: 0.50 } ] },
            { no: 12, item: "Raw and/or Rubber goods", cover: [ { label: "Risk only", value: 0.8 }, { label: "All Risks", value: 0.15 } ], note: "UNRESOLVED: the source tariff prints the Risk-only rate as '0.8%', which is illogical (higher than the 0.15% All-Risks rate — Risk-only should always be cheaper than All-Risks, as in every other row of this table). A second, independently-prepared transcription of this tariff also shows '0.8%', so this is not a one-off OCR slip — it may be a genuine error in the printed tariff itself. The corresponding domestic-inland rubber-goods rate elsewhere in this file reads 0.08%/0.15%, which is the logically consistent pair and the likely intended figure here too — but neither source resolves it definitively. Confirm with IDRA/the Central Rating Committee before quoting this specific item.", confidence: "reconstructed" },
            { no: 13, item: "Radio/Television/Freeze/AC in CKD & CBU condition", cover: [ { label: "Risk only", value: 0.30 }, { label: "All Risks", value: 0.45 } ], note: "All Risks with 1% excess of EEL." },
            { no: 14, item: "Solar Power Systems — Machinery, Panel, Battery, Spares & Equipment", cover: [ { label: "Risk only", value: 0.13 }, { label: "All Risks", value: 0.14 } ] },
            { no: 15, item: "Power Plant — Machinery, Spares and Equipment", cover: [ { label: "Risk only", value: 0.25 }, { label: "All Risks", value: 0.40 } ] },
            { no: 16, item: "Coal", cover: [ { label: "Risk only", value: 0.25 }, { label: "All Risks", value: 0.60 } ] },
            { no: 17, item: "Plastic Empty LPG Composite", cover: [ { label: "Risk only", value: 0.15 }, { label: "All Risks", value: 0.23 } ] }
          ]
        }
      },
      commodityScheduleA_extraHazardous: ["Gunpowder", "Ammunition", "Celluloid", "Spirits", "Acids of all sorts", "Sanitary ware, Earthenware, Porcelain ware, Glassware, Tiles and Bricks, Asbestos Sheets and Ridges, Graphite", "Matches", "Crackers and Fireworks", "Electrical Tubes, Valves, Switch Fuses, Switch Gears and Distribution Boards, Fuse units, Insulators, X-ray tubes and plates and Photographic Plates", "Glass sheets and/or plates, Special and/or moulded glass items (e.g. Wind-Screens, Wired Glass etc.)"],
      commodityScheduleB_hazardous: ["Acetylene (Liquid)", "Metallic Potassium", "Stearine", "Aluminum Carbide Dust", "Powder Resonate Aniline", "Mungo", "Naphtha", "Naphthalene", "Sulphide", "Metallic salts of all kinds", "Sulphide of Potash", "Asphalt", "Nitrates of all kinds", "Bamboo Mats", "Oils of all kinds (other than Vegetable)", "Sulfur dyes or colours (excl. those packed air-tight, certified >=10% inert inorganic salt)", "Benzene/Benzoline", "Oils in tins not exceeding 10lbs weight and/or in bottles", "Bi-chromate of Potash", "Oil seed cake (incl. cotton seed cake)", "Bi-Sulphide of Carbon", "Oil Seed Meal", "Blacks of all kinds", "Calcium Cyanamide (unless packed in hermetically sealed drums, certified <=0.3% carbide)", "Batteries (other than Motor Vehicle Batteries)", "Tallow (manufactured or unmanufactured)", "Tar and its Liquid Products (other than in bottles)", "Paints (Liquid)", "Paper, Asphalted, Tarred and Oiled", "Per-chlorate of Potash", "Turpentine", "Camphene", "Permanganate of Potash", "Varnishes", "Candles", "Peroxide of Potash (Potassium peroxide)", "Waste of all kinds (excl. Silk and Tea waste)", "Caustic Soda", "Charcoal", "Chlorates of all kinds", "Petroleum and its Liquid Products", "Chlorate of Potash", "Phosphorus", "Wax of all kinds", "Coco-gem (other than in tins/bottles)", "Pitch", "Calcium Carbide", "D.D.T. (Liquid)", "Glycerin", "Plastics (Nitro Cellulose Ranges)", "Resin of all kinds", "Camphor", "Lime (Un-Slacked)", "Rubber Solutions", "Lubricants containing Mineral Products", "Saw Dust", "Shoddy", "Slack Coal"],
      extensionBeyond30Days: "Cover may be extended for up to a further 30 days beyond the standard 30, at +0.25% per 15 days or part, on written request at least 10 days before expiry.",
      note: "It is a condition precedent that after unloading at Benapole or any BD land port, if loss/damage is suspected, the insured/consignee must immediately arrange survey by a Licensed Insurance Surveyor, or the insurer has no liability for such loss."
    },

    // ============================= SECTION 3c: IMPORT — AIRBORNE ========
    importAirborne: {
      label: "Import — Airborne (Air Cargo Tariff)",
      minimumPremium: 500,
      scope: "Import by approved aircraft. Excludes Precious Stones, Jewellery, Currency Notes, Diamonds (covered under Specie Tariff).",
      confidence: "verified",
      schedules: {
        general: {
          label: "General Cargo",
          rows: [
            { item: "All Cargoes (except precious stones, jewellery, currency notes, diamonds)", cover: [ { label: "Air Risks", value: 0.22 }, { label: "Air Risks + ND", value: 0.43 }, { label: "Air Risks + TPND", value: 0.65 }, { label: "Air All Risks", value: 0.86 } ] }
          ]
        },
        exportOriented: {
          label: "100% Export Oriented Industries",
          rows: [
            { no: 1, item: "BGMEA/BKMEA/SME membership — Machineries, Spares & Raw Materials", cover: [ { label: "Air Risks", value: 0.11 }, { label: "Air Risks + ND", value: 0.22 }, { label: "Air Risks + TPND", value: 0.32 }, { label: "Air All Risks", value: 0.36 } ] },
            { no: 2, item: "100% Export Oriented Industries — Machineries, Spares & Raw Materials", cover: [ { label: "Air Risks", value: 0.14 }, { label: "Air Risks + ND", value: 0.32 }, { label: "Air Risks + TPND", value: 0.50 }, { label: "Air All Risks", value: 0.54 } ] },
            { no: 3, item: "BTMA membership, 100% Export Oriented, approved by BOI — Machineries, Spares & Raw Materials", cover: [ { label: "Air Risks", value: 0.14 }, { label: "Air Risks + ND", value: 0.32 }, { label: "Air Risks + TPND", value: 0.50 }, { label: "Air All Risks", value: 0.54 } ] },
            { no: 4, item: "BTMA membership Industries (Local) — Machineries, Spares & Raw Materials", cover: [ { label: "Air Risks", value: 0.27 }, { label: "Air Risks + ND", value: 0.45 }, { label: "Air Risks + TPND", value: 0.63 }, { label: "Air All Risks", value: 0.81 } ] },
            { no: 5, item: "Solar Power Systems — Machinery, Panel, Battery, Spares & Equipment (1% excess, min Tk.2.5 Lac EEL)", cover: [ { label: "Air Risks", value: 0.11 }, { label: "Air Risks + ND", value: 0.12 }, { label: "Air Risks + TPND", value: 0.18 }, { label: "Air All Risks", value: 0.25 } ] },
            { no: 6, item: "Software — Computer Software in DVD form", cover: [ { label: "Air Risks", value: 0.11 }, { label: "Air Risks + ND", value: 0.27 }, { label: "Air Risks + TPND", value: 0.41 }, { label: "Air All Risks", value: 0.45 } ] },
            { no: 7, item: "Telecommunication Devices — Machinery, Equipment, Spares incl. Mobile Sets (1% excess of EEL)", cover: [ { label: "Air Risks", value: 0.08 }, { label: "Air Risks + ND", value: 0.10 }, { label: "Air Risks + TPND", value: 0.12 }, { label: "Air All Risks", value: 0.15 } ] },
            { no: 8, item: "TV Channels — Machinery, Equipment, Spares incl. Films/DVD (1% excess of EEL)", cover: [ { label: "Air Risks", value: 0.08 }, { label: "Air Risks + ND", value: 0.10 }, { label: "Air Risks + TPND", value: 0.12 }, { label: "Air All Risks", value: 0.15 } ] },
            { no: 9, item: "Radio/Television/Freeze/AC in CKD & CBU condition", cover: [ { label: "Air Risks", value: 0.07 }, { label: "Air Risks + ND", value: 0.09 }, { label: "Air Risks + TPND", value: 0.11 }, { label: "Air All Risks", value: 0.14 } ] },
            { no: 10, item: "Power Plant — Machinery, Spares and Equipment", cover: [ { label: "Air Risks", value: 0.18 }, { label: "Air Risks + ND", value: 0.20 }, { label: "Air Risks + TPND", value: 0.25 }, { label: "Air All Risks", value: 0.30 } ] }
          ]
        }
      },
      extensionBeyond30Days: "Cover may be extended for up to a further 30 days beyond the standard 30, at +0.25% per 15 days or part, on written request at least 10 days before expiry."
    },

    // ============================= SECTION 4: INLAND TARIFF (domestic, rail/road) ====
    inlandTariff: {
      label: "Inland Tariff (Domestic — Rail/Lorry/Truck)",
      minimumPremium: 500,
      scope: "Applicable throughout Bangladesh for all classes of merchandise (domestic transit), unless otherwise provided elsewhere in the tariff.",
      confidence: "verified",
      schedules: {
        commodities: {
          label: "Rate Schedule 1 — Commodities",
          rows: [
            { no: 1, item: "Raw jute, cotton, hemp, staple fibre, vegetable fibre — fully pressed bales in closed wagons/vehicles/tarpaulin-covered", cover: [ { label: "Risk only", value: 0.29 }, { label: "All Risks", value: 0.72 } ] },
            { no: 1, item: "Raw jute, cotton, hemp, staple fibre, vegetable fibre — other than fully pressed bales / not closed/tarpaulin-covered", cover: [ { label: "Risk only", value: 0.40 }, { label: "All Risks", value: 0.83 } ] },
            { no: 2, item: "Piece goods, Ready-made garments, hosiery, yarn, wool, wool tops, Hessian & gunny bags — in fully pressed bales", cover: [ { label: "Risk only", value: 0.32 }, { label: "All Risks", value: 0.65 } ] },
            { no: 2, item: "Piece goods etc. — in wooden cases", cover: [ { label: "Risk only", value: 0.32 }, { label: "All Risks", value: 0.65 } ] },
            { no: 2, item: "Piece goods etc. — in cardboard cartons", cover: [ { label: "Risk only", value: 0.32 }, { label: "All Risks", value: 0.65 } ] },
            { no: 2, item: "Piece goods etc. — in gunny bags", cover: [ { label: "Risk only", value: 0.32 }, { label: "All Risks", value: 0.65 } ] },
            { no: 2, item: "Piece goods etc. — paper packing", flatRatePct: 0.72, note: "with 0.50% excess of sum insured" },
            { no: 3, item: "Glass items incl. Valves, Lamps, Shades, TV Tubes & Screens, X-ray & Electronic Tubes, Porcelain insulators & other porcelain electrical items", cover: [ { label: "Risk only", value: 0.36 }, { label: "All Risks", value: 1.26 } ] },
            { no: 4, item: "Precision instruments — electronic/electric machines & equipment, microwave equipment, transmitters, computers, telephones, scientific & optical instruments, meters, watches, clocks (+spares), A/C, coolers, fans, fridges, radios, transistors, record players, TVs, tape recorders, sewing machines, electric household appliances", cover: [ { label: "Risk only", value: 0.36 }, { label: "All Risks", value: 0.90 } ] },
            { no: 5, item: "Machinery", cover: [ { label: "Risk only", value: 0.36 }, { label: "All Risks", value: 0.72 } ] },
            { no: "6a", item: "Chemicals — Non-Hazardous in drums", cover: [ { label: "Risk only", value: 0.32 }, { label: "All Risks", value: 0.72 } ], confidence: "reconstructed" },
            { no: "6b", item: "Chemicals — Non-Hazardous in tins", cover: [ { label: "Risk only", value: 0.36 }, { label: "All Risks", value: 0.83 } ], confidence: "reconstructed" },
            { no: "6c", item: "Chemicals — Hazardous in drums", cover: [ { label: "Risk only", value: 0.43 }, { label: "All Risks", value: 1.30 } ], confidence: "reconstructed" },
            { no: "6d", item: "Chemicals — Hazardous in tins", cover: [ { label: "Risk only", value: 0.47 }, { label: "All Risks", value: 1.37 } ], confidence: "reconstructed" },
            { no: "6e", item: "Chemicals — in glass carboys", cover: [ { label: "Risk only", value: 1.15 }, { label: "All Risks", value: 2.16 } ], confidence: "reconstructed" },
            { no: "6f", item: "Chemicals — Hazardous in bags", cover: [ { label: "Risk only", value: 0.50 }, { label: "All Risks", value: 1.44 } ], confidence: "reconstructed", note: "Item 6's sub-rows were column-flattened by OCR; pairing reconstructed logically (All Risks always >= Risk Only) — confirm against source before quoting hazardous-chemical business." }
          ]
        },
        garmentsKnitExportInlandLeg: {
          label: "Rate Schedule 2 — Garments & Knit Industries (inland leg to Sea Port/Air Port/ICD)",
          note: "For export of readymade garments and knit items, from any place in Bangladesh to any Sea Port/International Airport/Inland Container Depot within the country.",
          rows: [ { item: "Inland leg for RMG/knit export", cover: [ { label: "Lorry/Truck Risk only", value: 0.06 }, { label: "Lorry/Truck All Risks", value: 0.11, note: "1% excess of each & every loss" } ] } ]
        },
        telecom: {
          label: "Rate Schedule 4 — Telecommunication Equipment incl. Mobile Phones (inland)",
          rows: [ { item: "Telecom Equipment incl. Mobile Phone sets", cover: [ { label: "Truck/Rail/Lorry Risk only", value: 0.10, note: "1% excess of EEL" }, { label: "Truck/Rail/Lorry All Risk", value: 0.15, note: "1% excess of EEL" } ] } ]
        },
        specialCommodities: {
          label: "Special Commodity Rates (inland)",
          rows: [
            { item: "Rice in Plastic bags/Jute bags/Jumbo bags by Truck", cover: [ { label: "Lorry Risk only", value: 0.29 }, { label: "Lorry All Risk", value: 0.54 } ] },
            { item: "Pharmaceuticals finished goods by Lorry", cover: [ { label: "Lorry/Truck Risk only", value: 0.32 }, { label: "Lorry/Truck All Risk", value: 0.72 } ] },
            { item: "Sugar (per bottom BOT 5 million & 3 million by Truck)", cover: [ { label: "Lorry/Truck Risk only", value: 0.29 }, { label: "Lorry/Truck All Risk", value: 0.50, note: "0.5% excess of each & every loss; per-bottom limit per location required" } ] },
            { item: "Motor Cycles and similar vehicles", cover: [ { label: "Lorry/Truck Risk only", value: 0.36 }, { label: "Lorry/Truck All Risk", value: 0.72 } ] },
            { item: "Cement by barge/truck — Barge", cover: [ { label: "Barge (Inland Cargo Waterborne Risk-only terms)", value: 0.13 } ] },
            { item: "Cement by barge/truck — Truck/Lorry/Rail", cover: [ { label: "Risk only", value: 0.22 }, { label: "All Risk", value: 0.54, note: "1% excess of sum insured" } ] },
            { item: "Raw and/or Rubber goods (inland)", cover: [ { label: "Risk only", value: 0.08 }, { label: "All Risk", value: 0.15, note: "1% excess of EEL" } ] }
          ]
        }
      },
      extensionRule: "Extension beyond 10/7 days: +25% of the tariff rate per 7 days or part thereof, up to a max of 2 weeks, on written request at least 3 days before expiry.",
      note: "Rates apply to despatch by closed and/or tarpaulin-covered vehicle only. Issuing policies to transport companies/contractors/freight forwarders/C&F agents (other than on goods they own) is prohibited."
    },

    // ============================= SECTION 5: INLAND CARGOES (WATERBORNE) ====
    inlandWaterborne: {
      label: "Inland Cargoes — Waterborne (Rivers, Canals, smooth waters)",
      minimumPremium: 500,
      scope: "Cargo carried on Rivers, Canals or other smooth waters within Bangladesh, incl. incidental land transit and F.O.B. shipments.",
      confidence: "verified",
      schedules: {
        standard: {
          label: "Rate Schedule 1",
          rows: [
            { item: "Any loading station in Bangladesh -> Overseas vessel at Khulna, Chalna/Mongla or Chittagong (any BD port)", cover: [ { label: "Inland Cargo (Waterborne) Clauses — Risk only", value: 0.25 }, { label: "All Risks — Raw Jute", value: 0.72 }, { label: "All Risks — Other Goods", value: 0.65 } ] },
            { item: "Any loading station in Bangladesh -> Any discharging station in Bangladesh (other than above)", cover: [ { label: "Inland Cargo (Waterborne) Clauses — Risk only", value: 0.25 }, { label: "All Risks — Raw Jute", value: 0.68 }, { label: "All Risks — Other Goods", value: 0.65 } ] }
          ]
        },
        shortVoyages: {
          label: "Rate Schedule 2 — Short Voyages (< 35 miles; incl. Chalna/Mongla, Khulna, Khalishpur, Doulatpur; not applicable to Rail)",
          rows: [ { item: "Short voyage concessional rate", cover: [ { label: "Inland Cargo (Waterborne) Clauses — Risk only", value: 0.11 }, { label: "All Risks — Raw Jute", value: 0.22 }, { label: "All Risks — Other Goods", value: 0.25 } ] } ]
        }
      },
      extensionRule: "Extension beyond 30 days: +25% of the tariff rate per 7 days or part thereof, up to a max of 14 days."
    },

    // ============================= SECTION 6: SPECIE / BULLION / SECURITIES / JEWELLERY ====
    specie: {
      label: "Bullion, Specie (incl. Securities), Jewellery, Precious Stones",
      confidence: "verified",
      definitions: { bullion: "Raw Gold or Silver in lump.", specie: "Metal in the form of minted pieces." },
      schedules: {
        rows: [
          { item: "By Aircraft — airport to airport within Bangladesh", cover: [ { label: "All Risks", value: 0.10 } ] },
          { item: "By Aircraft — Bangladesh airport to any foreign airport (no transshipment)", cover: [ { label: "All Risks", value: 0.12 } ] },
          { item: "By Rail — any place to any other place within Bangladesh", cover: [ { label: "All Risks", value: 0.12 } ] },
          { item: "By Road", cover: [], note: "Rate to be referred to the Central Rating Committee — no fixed rate in tariff." }
        ]
      },
      rules: [
        "When War and/or SRCC cover is granted, current scale rates apply.",
        "Rates are for All Risks cover; ICC(A) or Inland Transit Risk Clause(A) as applicable.",
        "Securities: insured at face value or market value, whichever is less; 40% of the schedule premium rate charged. Warranty: indemnity limited to cost of obtaining duplicate securities, unless lost securities are proven fraudulently encashed.",
        "Valuables in the Bullion Room of a Liner: 75% of the schedule rate.",
        "Cover excludes infidelity of the Assured's employees; may be added at +20% of the ascertained premium."
      ]
    },

    // ============================= SECTION 7: TEA TARIFF ====
    tea: {
      label: "Tea Tariff",
      confidence: "reconstructed",
      scope: "From the time of plucking through processing, packing, storage and transit up to buyer's warehouse abroad, but not beyond the port area; or inland transit within Bangladesh. Wider cover by country boat is prohibited.",
      schedules: {
        rows: [
          { leg: "(a) From time of plucking to Chittagong warehouse/auction house, by any conveyance except country boat", cover: [ { label: "ICC-C / Inland Vessel & Truck/Lorry/Rail Risk", value: 0.05 }, { label: "All Risks", value: 0.07 } ] },
          { leg: "(b) From Auction House/Rly Station Chittagong to insured's warehouse and/or alongside vessel in Chittagong, by Truck/Rail", cover: [ { label: "Rate", value: 0.04 } ], note: "Exact rate/cover-type mapping for this leg was ambiguous in the source OCR (an extra unexplained figure '0.11%' also appears nearby) — confirm before quoting." },
          { leg: "(c) From Chittagong warehouse to buyer's warehouse abroad (not beyond port area), by all classed vessels", cover: [ { label: "Rate", value: 0.29 } ], note: "Overage/under-tonnage extra charged in addition, per the vessel-age schedule." },
          { leg: "To Nepal via India, by Rail (All Risks)", cover: [ { label: "All Risks", value: 0.80 } ], confidence: "verified" },
          { leg: "To Nepal via India, by Truck (All Risks)", cover: [ { label: "All Risks", value: 1.08 } ], confidence: "verified" }
        ]
      },
      rules: [
        "Green leaf conversion: 4 lbs of green leaf = 1 lb of manufactured tea, for pre-manufacture loss.",
        "Cover excludes Hail Damage, and delay/inherent vice.",
        "Can be extended to S.R.&C.C. per Institute clause current on dispatch date, at additional premium per scale.",
        "'15% on Garden Clause': in the event of Fire/Strikes/Civil Commotion loss at the gardens, recovery is capped at 15% of the estimated total crop weight value.",
        "Claims settled without reference to carrier liability; payable irrespective of percentage; broker's certificate accepted as proof of damage claims."
      ]
    },

    // ============================= SECTION 8: JUTE & JUTE GOODS EXPORT TARIFF ====
    juteExport: {
      label: "Jute & Jute Goods Export Tariff",
      confidence: "verified",
      scope: "Shipments of jute and jute goods, from any Sea Port of Bangladesh to anywhere in the world.",
      schedules: {
        rows: [
          { item: "Jute", cover: [ { label: "ICC-C (Institute Jute Clause 01-01-1984)", value: 0.24 }, { label: "ICC-B", value: 0.36 }, { label: "ICC-A", value: 0.43 } ] },
          { item: "Jute Goods", cover: [ { label: "ICC-C (Institute Jute Clause 01-01-1984)", value: 0.22 }, { label: "ICC-B", value: 0.29 }, { label: "ICC-A", value: 0.36 } ] }
        ]
      },
      transshipmentSurchargePct: 0.25,
      note: "'B' and 'A' rates subject to the usual Institute Cargo Clauses A & B. Any inland transit prior to loading on the overseas vessel must be covered separately under the Inland (Waterborne) Tariff."
    },

    // ============================= SECTION 9: EXPORT TARIFF (other than Jute/Tea) ====
    exportTariff: {
      label: "Export Tariff (other than Jute, Jute Goods and Tea)",
      minimumPremium: 500,
      confidence: "verified",
      schedules: {
        byShip: {
          label: "Rate Schedule 1 — Export by Ship (warehouse to warehouse)",
          rows: [
            { no: 1, item: "Spices in synthetic bags", cover: [ { label: "ICC-A", value: 1.08 }, { label: "ICC-B", value: 0.72 }, { label: "ICC-C", value: 0.25 } ] },
            { no: 2, item: "Spices in other bags", cover: [ { label: "ICC-A", value: 0.90 }, { label: "ICC-B", value: 0.72 }, { label: "ICC-C", value: 0.25 } ] },
            { no: 3, item: "Spices in tins", cover: [ { label: "ICC-A", value: 0.72 }, { label: "ICC-B", value: 0.54 }, { label: "ICC-C", value: 0.22 } ] },
            { no: 4, item: "Chilies", cover: [ { label: "ICC-A", value: 0.90 }, { label: "ICC-B+TPND", value: 0.54 }, { label: "ICC-B+ND", value: 0.40 }, { label: "ICC-C", value: 0.22 }, { label: "ICC-C+ND", value: 0.29 } ] },
            { no: 5, item: "Turmeric, coriander seed & dry ginger in bags", cover: [ { label: "ICC-A", value: 0.90 }, { label: "ICC-B", value: 0.50 }, { label: "ICC-C", value: 0.29 } ] },
            { no: 6, item: "Chilies & Turmeric powder in synthetic bags", cover: [ { label: "ICC-A", value: 1.08, note: "includes atmospheric effects" }, { label: "ICC-B", value: 0.54 }, { label: "ICC-C", value: 0.29 } ] },
            { no: 7, item: "Chilies & Turmeric powder", cover: [ { label: "ICC-A", value: 0.65 }, { label: "ICC-B", value: 0.36 }, { label: "ICC-C", value: 0.29 } ] },
            { no: 8, item: "Betel (pan) & Raw ginger", cover: [ { label: "ICC-A", value: 0.72 }, { label: "ICC-B", value: 0.50 }, { label: "ICC-C", value: 0.29 } ] },
            { no: 9, item: "Dry coconut & tamarind", cover: [ { label: "ICC-A", value: 0.65 }, { label: "ICC-B", value: 0.43 }, { label: "ICC-C", value: 0.29 } ] },
            { no: 10, item: "Catechu", cover: [ { label: "ICC-A", value: 0.58 }, { label: "ICC-B", value: 0.43 }, { label: "ICC-C", value: 0.29 } ] },
            { no: 11, item: "Rice", cover: [ { label: "ICC-A", value: 0.72, note: "1% excess of SI" }, { label: "ICC-B", value: 0.50, note: "1% excess of SI" }, { label: "ICC-C", value: 0.29 } ] },
            { no: 12, item: "Rice bran and wheat bran in bags", cover: [ { label: "ICC-A", value: 0.36 }, { label: "ICC-B", value: 0.29 }, { label: "ICC-C", value: 0.22 } ] },
            { no: 13, item: "Pulse", cover: [ { label: "ICC-A", value: 0.58, note: "bulk shipment: 1% excess of SI" }, { label: "ICC-B", value: 0.43 }, { label: "ICC-C", value: 0.25 } ] },
            { no: 14, item: "Salted, boiled, dried shell-less prawns", cover: [ { label: "ICC-A", value: 0.58 }, { label: "ICC-B", value: 0.43 }, { label: "ICC-C", value: 0.29 } ] },
            { no: 15, item: "Dry fish in synthetic bags", cover: [ { label: "ICC-A", value: 0.72 }, { label: "ICC-B", value: 0.43 }, { label: "ICC-C", value: 0.29 } ] },
            { no: 16, item: "Fish maws & Shark fins", cover: [ { label: "ICC-A", value: 0.58 }, { label: "ICC-B", value: 0.29 }, { label: "ICC-C", value: 0.22 } ] },
            { no: 17, item: "Tortoise shell", cover: [ { label: "ICC-A", value: 0.36 }, { label: "ICC-B", value: 0.29 }, { label: "ICC-C", value: 0.22 } ] },
            { no: 18, item: "Frozen frog legs, prawn & shrimps in refrigerated vessel", cover: [ { label: "ICC-A", value: 2.52, note: "excludes rejection clause" }, { label: "ICC-B", value: 0.50 }, { label: "ICC-B+TPND", value: 0.86 }, { label: "ICC-C", value: 0.36 }, { label: "ICC-C+ND", value: 0.61 } ] },
            { no: 19, item: "Frozen fish", cover: [ { label: "ICC-A", value: 3.60, note: "without rejection clause; clearance required from rating committee for each shipment prior to loading" }, { label: "ICC-B", value: 0.54 }, { label: "ICC-B+TPND", value: 0.86 }, { label: "ICC-C", value: 0.36 }, { label: "ICC-C+ND", value: 0.61 } ] },
            { no: 20, item: "Potato in bag in refrigerated vessel", cover: [ { label: "ICC-A", value: 0.90, note: "5% excess of each and every loss" }, { label: "ICC-B", value: 0.43, note: "5% excess of EEL" }, { label: "ICC-C", value: 0.29 } ] },
            { no: 21, item: "Fresh fruits & vegetables in Air Conditioned chamber", cover: [ { label: "ICC-A", value: 2.88, note: "5% excess of each and every loss" }, { label: "ICC-B", value: 1.44, note: "5% excess of EEL" }, { label: "ICC-C", value: 0.36 } ] },
            { no: 22, item: "Aerosol Spray", cover: [ { label: "ICC-A", value: 0.54, note: "excludes loss of weight" }, { label: "ICC-B", value: 0.36, note: "excludes loss of weight" }, { label: "ICC-B+TPND", value: 0.43, note: "excludes loss of weight" }, { label: "ICC-C", value: 0.22 } ] },
            { no: 23, item: "Mosquito coil", cover: [ { label: "ICC-A", value: 0.72 }, { label: "ICC-B", value: 0.22 }, { label: "ICC-C", value: 0.36 } ] },
            { no: 24, item: "HDPE T-Shirt bags, embossed and blocked", cover: [ { label: "ICC-A", value: 0.36 }, { label: "ICC-B", value: 0.32 }, { label: "ICC-C", value: 0.25 } ] },
            { no: 25, item: "Synthetic bags", cover: [ { label: "ICC-A", value: 0.36 }, { label: "ICC-B", value: 0.32 }, { label: "ICC-C", value: 0.25 } ] },
            { no: 26, item: "Cotton (karpas) & kapok", cover: [ { label: "ICC-A", value: 0.36 }, { label: "ICC-B", value: 0.32 }, { label: "ICC-C", value: 0.25 } ] },
            { no: 27, item: "Rayon yarn & Silk fabrics", cover: [ { label: "ICC-A", value: 0.36 }, { label: "ICC-B", value: 0.32 }, { label: "ICC-C", value: 0.25 } ] },
            { no: 28, item: "Padding", cover: [ { label: "ICC-A", value: 0.43 }, { label: "ICC-B", value: 0.36 }, { label: "ICC-C", value: 0.25 } ] },
            { no: 29, item: "Finished Leather", cover: [ { label: "ICC-A", value: 0.29 }, { label: "ICC-B", value: 0.18 }, { label: "ICC-C", value: 0.14 } ] },
            { no: 30, item: "Leather Products, shoes, specialized textiles, readymade garments and garments accessories", cover: [ { label: "ICC-A", value: 0.36 }, { label: "ICC-B", value: 0.22 }, { label: "ICC-C", value: 0.18 } ] },
            { no: 31, item: "Iron billets", cover: [ { label: "ICC-A", value: 0.72, note: "shipment by weight: 1% excess of SI" }, { label: "ICC-B", value: 0.50, note: "shipment by weight: 1% excess of SI" }, { label: "ICC-C", value: 0.25 } ] },
            { no: 32, item: "C.I. Sheet in crate and bundles", cover: [ { label: "ICC-A", value: 0.58 }, { label: "ICC-B", value: 0.40 }, { label: "ICC-B+ND", value: 0.47 }, { label: "ICC-C", value: 0.29 }, { label: "ICC-C+ND", value: 0.36 } ] },
            { no: 33, item: "Nylon waste (in gunny bags)", cover: [ { label: "ICC-A", value: 0.58 }, { label: "ICC-B", value: 0.43 }, { label: "ICC-C", value: 0.29 } ] },
            { no: 34, item: "Waste hair, fur and waste cotton", cover: [ { label: "ICC-A", value: 0.43 }, { label: "ICC-B", value: 0.36 }, { label: "ICC-C", value: 0.22 } ] },
            { no: 35, item: "Books & journal, newspaper and used postage stamps", cover: [ { label: "ICC-A", value: 0.43 }, { label: "ICC-B", value: 0.32 }, { label: "ICC-C", value: 0.22 } ] },
            { no: 36, item: "Paper", cover: [ { label: "ICC-A", value: 0.72 }, { label: "ICC-B", value: 0.50 }, { label: "ICC-C", value: 0.29 } ] },
            { no: 37, item: "All Ceramic items", cover: [ { label: "ICC-A", value: 1.44 }, { label: "ICC-B", value: 0.50 }, { label: "ICC-C", value: 0.29 } ] },
            { no: 38, item: "Porcelain ware", cover: [ { label: "ICC-A", value: 1.44 }, { label: "ICC-B", value: 0.36 }, { label: "ICC-C", value: 0.22 } ] },
            { no: 39, item: "Sanitary goods", cover: [ { label: "ICC-A", value: 1.73 }, { label: "ICC-B", value: 1.44 }, { label: "ICC-C", value: 0.36 } ] },
            { no: 40, item: "Melamine", cover: [ { label: "ICC-A", value: 0.83 }, { label: "ICC-B", value: 0.43 }, { label: "ICC-C", value: 0.29 } ] },
            { no: 41, item: "Rubber sheet in bales", cover: [ { label: "ICC-A", value: 0.25 }, { label: "ICC-B", value: 0.18 }, { label: "ICC-C", value: 0.11 } ] },
            { no: 42, item: "Rubber in raw form in bags", cover: [ { label: "ICC-A", value: 0.29 }, { label: "ICC-B", value: 0.21 }, { label: "ICC-C", value: 0.12 } ] },
            { no: 43, item: "Telephone & electric wires, electric fans, handicrafts, hurricane lamps and musical instruments", cover: [ { label: "ICC-A", value: 0.54 }, { label: "ICC-B", value: 0.29 }, { label: "ICC-C", value: 0.22 } ] },
            { no: 44, item: "Super enameled copper wire", cover: [ { label: "ICC-A", value: 0.54 }, { label: "ICC-B", value: 0.40 }, { label: "ICC-C", value: 0.25 } ] },
            { no: 45, item: "Dry cell battery", cover: [ { label: "ICC-A", value: 0.90 }, { label: "ICC-B", value: 0.50 }, { label: "ICC-C", value: 0.36 } ] },
            { no: 46, item: "Electric bulb", cover: [ { label: "ICC-A", value: 2.88 }, { label: "ICC-B", value: 2.16 }, { label: "ICC-C", value: 0.36 } ] },
            { no: 47, item: "Equipment for telephone exchange with digital set, PABX, TVR, Fax Machine, Microwave oven", cover: [ { label: "ICC-A", value: 1.44 }, { label: "ICC-B", value: 1.08 }, { label: "ICC-C", value: 0.36 } ] },
            { no: 48, item: "Films and Gramophone records", cover: [ { label: "ICC-A", value: 0.54 }, { label: "ICC-B", value: 0.36 }, { label: "ICC-C", value: 0.22 } ] },
            { no: 49, item: "Crushed bone in gunny bags", cover: [ { label: "ICC-A", value: 0.72, note: "1% excess of SI" }, { label: "ICC-B", value: 0.43, note: "1% excess of SI" }, { label: "ICC-C", value: 0.29, note: "1% excess of SI" } ] },
            { no: 50, item: "Cow-guts (dried)", cover: [ { label: "ICC-A", value: 0.58 }, { label: "ICC-B", value: 0.36 }, { label: "ICC-C", value: 0.22 } ] },
            { no: 51, item: "Bees Wax", cover: [ { label: "ICC-A", value: 0.58 }, { label: "ICC-B", value: 0.43 }, { label: "ICC-C", value: 0.22 } ] },
            { no: 52, item: "Tamarind seed, broom of all kinds and broom sticks, coconut kernel and coir products and bamboo products", cover: [ { label: "ICC-A", value: 0.36 }, { label: "ICC-B", value: 0.29 }, { label: "ICC-C", value: 0.22 } ] },
            { no: 53, item: "Naptha, Molasses, herbs and crude drugs", cover: [ { label: "ICC-A", value: 0.58 }, { label: "ICC-B", value: 0.29 }, { label: "ICC-C", value: 0.22 } ] },
            { no: 54, item: "Spirit — Steel drums", cover: [ { label: "ICC-A", value: 1.08 }, { label: "ICC-B", value: 0.72 }, { label: "ICC-C", value: 0.43 } ] },
            { no: 54, item: "Spirit — Plastic Carboys", cover: [ { label: "ICC-A", value: 1.80 }, { label: "ICC-B", value: 1.08 }, { label: "ICC-C", value: 0.65 } ] },
            { no: 54, item: "Spirit — Glass Carboys", cover: [ { label: "ICC-A", value: 2.16 }, { label: "ICC-B", value: 1.62 }, { label: "ICC-C", value: 1.08 } ] },
            { no: 55, item: "Handicrafts", cover: [ { label: "ICC-A", value: 0.54 }, { label: "ICC-B", value: 0.36 }, { label: "ICC-C", value: 0.22 } ] },
            { no: 56, item: "Hides & skin in bundles and oil cake in bulk", cover: [ { label: "ICC-A", value: 0.72 }, { label: "ICC-B", value: 0.43 }, { label: "ICC-B+TP", value: 0.18 }, { label: "ICC-B+ND", value: 0.11 }, { label: "ICC-C", value: 0.22 } ] },
            { no: 57, item: "Machineries and other items used for construction/other works in Bangladesh & returned back", cover: [ { label: "ICC-A", value: 1.44 }, { label: "ICC-B", value: 0.50 }, { label: "ICC-B+TPND", value: 0.72 }, { label: "ICC-C", value: 0.29 }, { label: "ICC-C+ND", value: 0.43 } ] },
            { no: 58, item: "Fertilizer", cover: [ { label: "ICC-A", value: 0.90, note: "1% excess of SI" }, { label: "ICC-B", value: 0.58 }, { label: "ICC-C", value: 0.29 } ] },
            { no: 59, item: "Export of cement in bag and in bulk", cover: [ { label: "ICC-A", value: 1.44, note: "0.50% excess of SI" }, { label: "ICC-B", value: 0.32, note: "0.50% excess of SI" }, { label: "ICC-B+TPND", value: 0.63, note: "0.50% excess of SI" }, { label: "ICC-C", value: 0.18, note: "0.50% excess of SI" }, { label: "ICC-C+TPND", value: 0.55, note: "0.50% excess of SI" } ] },
            { no: 60, item: "Edible oil", cover: [ { label: "ICC-A", value: 0.90, note: "1% excess of SI" }, { label: "ICC-B", value: 0.50, note: "1% excess of SI" }, { label: "ICC-C", value: 0.29 } ] },
            { no: 61, item: "Timber logs", cover: [ { label: "ICC-A", value: 0.36 }, { label: "ICC-B", value: 0.32 }, { label: "ICC-C", value: 0.22 } ] },
            { no: 62, item: "Fire Bricks", cover: [ { label: "ICC-A", value: 7.20, note: "1% excess of SI" }, { label: "ICC-B", value: 2.16 }, { label: "ICC-C", value: 0.36 } ] },
            { no: 63, item: "Tobacco", cover: [ { label: "ICC-A", value: 0.54, note: "2% excess of EEL" }, { label: "ICC-B", value: 0.29 }, { label: "ICC-C", value: 0.22 } ] },
            { no: 64, item: "Cosmetics, detergent powder, honey, fruit juice, medicines, cellophane of glycerin", cover: [ { label: "ICC-A", value: 0.54 }, { label: "ICC-B", value: 0.29 }, { label: "ICC-C", value: 0.22 } ] },
            { no: 65, item: "Tooth Pick and Tooth Brush", cover: [ { label: "ICC-A", value: 0.36 }, { label: "ICC-B", value: 0.29 }, { label: "ICC-C", value: 0.22 } ] },
            { no: 66, item: "Ball Pen", cover: [ { label: "ICC-A", value: 0.50 }, { label: "ICC-B", value: 0.43 }, { label: "ICC-C", value: 0.25 } ] },
            { no: 67, item: "Match Boxes", cover: [ { label: "ICC-A", value: 0.72 }, { label: "ICC-B", value: 0.43 }, { label: "ICC-C", value: 0.29 } ] },
            { no: 68, item: "Stainless steel cutlery", cover: [ { label: "ICC-A", value: 0.61, note: "1% excess of SI" }, { label: "ICC-B", value: 0.40, note: "1% excess of SI" }, { label: "ICC-C", value: 0.25, note: "1% excess of SI" } ] },
            { no: 69, item: "100% export oriented — BGMEA/BKMEA/BTMA & SME", cover: [ { label: "ICC-A", value: 0.29 }, { label: "ICC-B", value: 0.14 }, { label: "ICC-C", value: 0.11 } ] },
            { no: 70, item: "Export of Sugar in Bulk (per bottom limit Tk.30 Crore)", cover: [ { label: "ICC-A", value: 0.90, note: "1% excess of SI" }, { label: "ICC-B", value: 0.43, note: "1% excess of SI" }, { label: "ICC-C", value: 0.29, note: "1% excess of SI" } ] },
            { no: 71, item: "Export of Bi-Cycle", cover: [ { label: "ICC-A", value: 0.72, note: "1% excess of SI" }, { label: "ICC-B", value: 0.54, note: "1% excess of SI" }, { label: "ICC-C", value: 0.22, note: "1% excess of SI" } ] },
            { no: 72, item: "Export of Mirror glass and other glasses", cover: [ { label: "ICC-A", value: 3.25 }, { label: "ICC-B", value: 0.35 }, { label: "ICC-B+TPND (incl. breakage)", value: 3.07 }, { label: "ICC-B+TPND (excl. breakage)", value: 0.55 }, { label: "ICC-B+ND", value: 0.48 }, { label: "ICC-C", value: 0.25 }, { label: "ICC-C+ND", value: 0.38 } ] },
            { no: 73, item: "Jute Stick, Charcoal Powder", cover: [ { label: "ICC-A", value: 1.08 }, { label: "ICC-B", value: 0.54 }, { label: "ICC-C", value: 0.29 } ] }
          ]
        },
        byAir: {
          label: "Rate Schedule 2 — Export by Air (warehouse to warehouse)",
          rows: [
            { no: 1, item: "Stainless steel cutlery", cover: [ { label: "Air All Risks", value: 0.50 } ] },
            { no: 2, item: "HDPE T-shirt bags, embossed & blocked", cover: [ { label: "Air All Risks", value: 0.65 } ] },
            { no: 3, item: "Dry cell battery", cover: [ { label: "Air All Risks", value: 0.65 } ] },
            { no: 4, item: "Padding", cover: [ { label: "Air All Risks", value: 0.36 } ] },
            { no: 5, item: "Tortoise", cover: [ { label: "Air All Risks", value: 0.29 } ] },
            { no: 6, item: "Betel (pan) & raw ginger", cover: [ { label: "Air All Risks", value: 0.72 } ] },
            { no: 7, item: "Dry ginger", cover: [ { label: "Air All Risks", value: 0.58 } ] },
            { no: 8, item: "Dry coconut & Tamarind", cover: [ { label: "Air All Risks", value: 0.58 } ] },
            { no: 9, item: "Tamarind seed, broom (all kinds) & sticks, coconut kernel, coir products, bamboo products", cover: [ { label: "Air All Risks", value: 0.58 } ] },
            { no: 10, item: "Cotton (karpas) & kapok", cover: [ { label: "Air All Risks", value: 0.43 } ] },
            { no: 11, item: "Porcelain ware", cover: [ { label: "Air All Risks", value: 1.44 } ] },
            { no: 12, item: "Films & gramophone records", cover: [ { label: "Air All Risks", value: 0.43 } ] },
            { no: 13, item: "Books & journal, newspaper & used postage stamps", cover: [ { label: "Air All Risks", value: 0.43 } ] },
            { no: 14, item: "Leather products, shoes, specialized textiles and readymade garments", cover: [ { label: "Air All Risks", value: 0.29 } ] },
            { no: 15, item: "Telephone, electric wires, electric fan, handicrafts, hurricane lamps & musical instruments", cover: [ { label: "Air All Risks", value: 0.54 } ] },
            { no: 16, item: "Cosmetics, detergent powder, honey, fruit juice, medicines, cellophane of glycerin", cover: [ { label: "Air All Risks", value: 0.43 }, { label: "Air Risk only", value: 0.18 } ] },
            { no: 17, item: "Mosquito coil", cover: [ { label: "Air All Risks", value: 0.72 } ] },
            { no: 18, item: "Flower", cover: [ { label: "Air All Risks", value: 0.90 } ] },
            { no: 19, item: "Finished leather", cover: [ { label: "Air All Risks", value: 0.29 } ] },
            { no: 20, item: "Pink pearl", cover: [ { label: "Air All Risks", value: 1.08 } ] },
            { no: 21, item: "Polythene bags", cover: [ { label: "Air All Risks", value: 0.36 } ] },
            { no: 22, item: "Tortoise shell", cover: [ { label: "Air All Risks", value: 0.29 } ] },
            { no: 23, item: "Fish maws and shark fins", cover: [ { label: "Air All Risks", value: 0.43 } ] },
            { no: 24, item: "Rice bran and wheat bran in bags", cover: [ { label: "Air All Risks", value: 0.29 } ] },
            { no: 25, item: "Rayon yarn and silk fabrics, cotton yarn, jute yarn", cover: [ { label: "Air All Risks", value: 0.36 } ] },
            { no: 26, item: "Export of by-cycle", cover: [ { label: "Air All Risks", value: 0.50 }, { label: "Air Risks only", value: 0.14 } ] },
            { no: 27, item: "Export of medicine", cover: [ { label: "Air All Risks", value: 0.54 }, { label: "Air Risks only", value: 0.18 } ] },
            { no: 28, item: "Export of mirror glass and other glass", cover: [ { label: "Air All Risks", value: 0.61 } ] },
            { no: 29, item: "Natural rubber sheet in bales", cover: [ { label: "Air All Risks", value: 0.25 }, { label: "Air Risks only", value: 0.11 } ] },
            { no: 30, item: "Rubber in raw form in bags", cover: [ { label: "Air All Risks", value: 0.29 }, { label: "Air Risks only", value: 0.12 } ] },
            { no: 31, item: "Export of Readymade garments", cover: [ { label: "Air Risks only", value: 0.14 }, { label: "Air Risk + ND", value: 0.18 }, { label: "Air Risk + TPND", value: 0.22 } ] },
            { no: 32, item: "Tax Stamp", cover: [ { label: "Air All Risks", value: 0.54 } ] },
            { no: 33, item: "Jute Stick, Charcoal Powder", cover: [ { label: "Air All Risks", value: 0.54 }, { label: "Air Risk only", value: 0.23 } ] }
          ]
        },
        byLand: {
          label: "Rate Schedule 3 — Export by Land (Bangladesh to India, Nepal & Bhutan)",
          rows: [
            { item: "Rail/Lorry/Truck Risk only", cover: [ { label: "Extra hazardous goods (per Inland Tariff description)", value: 0.36 }, { label: "Any other goods", value: 0.29 } ] },
            { item: "Rail/Lorry/Truck All Risks", cover: [ { label: "Extra hazardous goods (per Inland Tariff description)", value: 1.00 }, { label: "Any other goods", value: 0.72 } ] }
          ]
        }
      }
    },

    // ============================= SECTION 10: SHUT-OUT CARGO TARIFF ====
    shutOutCargo: {
      label: "Shut-Out Cargo Tariff",
      confidence: "verified",
      scope: "Applies to all cargo (other than Tea insured under Tea crop policy) shut out by the overseas vessel; granted as an extension of the Inland Transit Policy.",
      rules: [
        { key: "returnJourney", item: "Craft/Raft/Lighter/Barge in mid-stream (return journey)", ratePctOfOriginal: 50, per: "one-time, for the return journey" },
        { key: "storage", item: "Storage risk — for shut-out cargo awaiting shipment by another vessel", ratePctOfOriginal: 20, per: "each 2 weeks or part thereof, from date of rejection", confidence: "reconstructed", note: "Read as 20% of the original policy rate per 2-week storage period (consistent with the parallel 'return journey' rule above); source text is terse enough that '20%' could conceivably mean something else — confirm with underwriting for high-value cargo." }
      ],
      note: "If goods are returned to the Shipper's warehouse involving Rail/Road transit, the full Inland Transit (Rail or Road) Tariff premium becomes additionally chargeable for the return journey."
    },

    // ============================= SECTION 11: INLAND HULL TARIFF ====
    inlandHull: {
      label: "Inland Hull Tariff (vessel/boat insurance, not cargo)",
      scope: "Vessels operating in Inland Waterways, Estuaries and Coastal Waters of Bangladesh. Value up to country limit.",
      confidence: "verified",
      compulsoryDeductible: { pct: 1.0, minAmount: 100000, basis: "Sum Insured, per each & every claim (excl. Total Loss / Constructive Total Loss), incl. sue/labour/salvage charges." },
      maxAgeForTimeClauseCover: 40,
      woodenVesselsNote: "Inland Time Clauses (Hulls) / TC Hull cover is strictly prohibited for wooden vessels (powered or non-powered) — TLO only.",
      steelVessels: {
        poweredExclFishingTankers: {
          label: "Powered Iron/Steel body vessels (excl. Fishing/Trawlers & Oil Tankers)",
          rows: [
            { ageBand: "Up to 10 years", TLO_SueLabourSalvage: 1.58, TCHull: 2.34 },
            { ageBand: "Over 10 up to 15 years", TLO_SueLabourSalvage: 1.76, TCHull: 2.62 },
            { ageBand: "Over 15 up to 20 years", TLO_SueLabourSalvage: 2.03, TCHull: 3.02 },
            { ageBand: "Over 20 up to 25 years", TLO_SueLabourSalvage: 2.39, TCHull: 3.56 },
            { ageBand: "Over 25 up to 30 years", TLO_SueLabourSalvage: 2.90, TCHull: 4.30 }
          ]
        },
        nonPoweredExclFishingTankers: {
          label: "Non-Powered Iron/Steel body vessels (excl. Fishing/Trawlers & Oil Tankers)",
          rows: [
            { ageBand: "Up to 10 years", TLO_SueLabourSalvage: 1.40, TCHull: 2.16 },
            { ageBand: "Over 10 up to 15 years", TLO_SueLabourSalvage: 1.57, TCHull: 2.42 },
            { ageBand: "Over 15 up to 20 years", TLO_SueLabourSalvage: 1.80, TCHull: 2.78 },
            { ageBand: "Over 20 up to 25 years", TLO_SueLabourSalvage: 2.12, TCHull: 3.29 },
            { ageBand: "Over 25 up to 30 years", TLO_SueLabourSalvage: 2.57, TCHull: 3.97 }
          ]
        },
        poweredFishingTrawlersOilTankers: {
          label: "Powered Iron/Steel Fishing Vessel/Trawler incl. Oil Tankers",
          rows: [
            { ageBand: "Up to 10 years", TLO_SueLabourSalvage: 1.80, TCHull: 2.75 },
            { ageBand: "Over 10 up to 15 years", TLO_SueLabourSalvage: 2.02, TCHull: 3.08 },
            { ageBand: "Over 15 up to 20 years", TLO_SueLabourSalvage: 2.32, TCHull: 3.54 },
            { ageBand: "Over 20 up to 25 years", TLO_SueLabourSalvage: 2.74, TCHull: 4.18 },
            { ageBand: "Over 25 up to 30 years", TLO_SueLabourSalvage: 3.31, TCHull: 5.05 }
          ]
        },
        over30YearsRule: "For vessels over 30 up to 45 years, load the 26-30yr band rate by 0.25 percentage points for each additional year. Over 45 years: refer to Central Rating Committee/IDRA. Vessels over 40 years are not eligible for TC Hull cover at all.",
        claimRatioLoading: [
          { claimRatio: "Up to 25% of premium", loadingPct: 0 },
          { claimRatio: "Over 25% up to 50%", loadingPct: 5.0 },
          { claimRatio: "Over 50% up to 75%", loadingPct: 7.5 },
          { claimRatio: "Over 75% up to 100%", loadingPct: 10.0 },
          { claimRatio: "More than 100%", loadingPct: 15.0 }
        ],
        claimRatioNote: "No loading applied if the vessel had no claim in the year immediately preceding the current underwriting year."
      },
      woodenVessels: {
        poweredInclFishing: {
          label: "Wooden vessels, powered (incl. Fishing Vessels) — TLO with Sue, Labour & Salvage",
          valueBands: ["Up to Tk.10 Lac", "Over Tk.10-20 Lac", "Over Tk.20-30 Lac", "Over Tk.30-45 Lac", "Over Tk.45-75 Lac"],
          rows: [
            { ageBand: "Up to 5 years", ratesByValueBand: [6.55, 5.90, 5.45, 5.05, 4.80] },
            { ageBand: "6 to 10 years", ratesByValueBand: [7.50, 7.05, 6.40, 5.65, 5.10] },
            { ageBand: "11 to 15 years", ratesByValueBand: [8.05, 7.50, 6.55, 6.10, 5.50] }
          ],
          over15YearsRule: "Refer to Central Rating Committee, IDRA. Values over Tk.75 Lac: charge the Tk.75 Lac tariff rate provisionally, then refer to CRC. 25% of insured value is at the insured's own risk; insurer liability capped at 75% of value."
        },
        nonPowered: {
          label: "Wooden vessels, non-powered — TLO with Sue, Labour & Salvage",
          confidence: "reconstructed",
          note: "Source table for this specific block was OCR-damaged (values could not be reliably mapped to age/value-band cells). Representative range only: approx. 7.5%–14% depending on age (up to 10 years) and value band (up to Tk.3/5/7 Lac) — refer to Central Rating Committee/IDRA schedule for exact figures before quoting.",
          valueBands: ["Up to Tk.3 Lac", "Over Tk.3-5 Lac", "Over Tk.5-7 Lac"],
          approxRangePct: [7.5, 14.05],
          over10YearsRule: "Refer to Central Rating Committee, IDRA. Values over Tk.7 Lac: charge the Tk.7 Lac tariff rate provisionally, then refer to CRC. Fibreglass boats are rated as wooden vessels. 25% of insured value at the insured's own risk; insurer liability capped at 75% of value."
        }
      },
      fleetDiscount: [
        { group: "A", vesselCount: "5 to 10", discountPct: 5 },
        { group: "B", vesselCount: "11 to 20", discountPct: 10 },
        { group: "C", vesselCount: "21 to 50", discountPct: 15 },
        { group: "D", vesselCount: "51 and above", discountPct: 20 }
      ],
      tradingLimitSurcharge: { appliesTo: "Voyages between Bangladesh and adjoining Indian provinces (West Bengal, Assam, Tripura, Meghalaya, Bihar)", surchargePctOfOriginal: 20, basis: "annual term" },
      shortPeriodScale: [
        { upToMonths: 1, pctOfAnnual: 20 }, { upToMonths: 2, pctOfAnnual: 30 }, { upToMonths: 3, pctOfAnnual: 40 },
        { upToMonths: 4, pctOfAnnual: 50 }, { upToMonths: 5, pctOfAnnual: 60 }, { upToMonths: 6, pctOfAnnual: 70 },
        { upToMonths: 7, pctOfAnnual: 75 }, { upToMonths: 8, pctOfAnnual: 80 }, { upToMonths: 9, pctOfAnnual: 85 },
        { upToMonths: 12, pctOfAnnual: 100 }
      ],
      cancellationReturn: "Pro-rata monthly return of premium per uncommenced month, subject to a minimum retention of 25% of the annual premium.",
      installments: "Payment of Inland Hull premium in 4 equal instalments is allowed."
    }
  },

  // ---------------------------------------------------------------------
  // RECOMMENDED DOCUMENTS — not itemized in the tariff itself (a rating
  // schedule, not a claims/underwriting manual); compiled from standard
  // Bangladesh marine cargo/hull underwriting practice plus the specific
  // warranties/certificates the tariff text calls for.
  // ---------------------------------------------------------------------
  documentRequirements: {
    common: [
      "Proposal Form / Declaration (signed by the Assured)",
      "KYC: National ID / Trade License / TIN of the Assured",
      "Bank account details (for premium payment and claim settlement)"
    ],
    importGeneral: [
      "Commercial Invoice",
      "Packing List",
      "Bill of Lading / Airway Bill / Truck (Rail/Road) Receipt, as applicable",
      "Letter of Credit (L/C) or Sales/Purchase Contract",
      "Import Registration Certificate (IRC)",
      "Certificate of Origin (if required by the L/C or destination)",
      "Declaration under Open Policy / Cover Note (if under an open cover)"
    ],
    exportGeneral: [
      "Commercial Invoice",
      "Packing List",
      "Export Registration Certificate (ERC)",
      "Bill of Lading / Airway Bill / Truck Receipt, as applicable",
      "Letter of Credit (L/C) or Sales Contract",
      "Certificate of Origin (if required)"
    ],
    inlandGeneral: [
      "Delivery/Consignment/Challan Note",
      "Invoice or value declaration for the goods in transit",
      "Transport receipt (Rail/Truck/Lorry/Barge, as applicable)"
    ],
    exportOrientedIndustry: [
      "Valid BGMEA / BKMEA / BTMA / SME membership certificate (as applicable to the scheme selected)",
      "BOI approval letter (for BOI-approved 100% Export Oriented Industries)",
      "Bonded warehouse licence (if claiming EPZ/bond-linked concessional rate)"
    ],
    onDeckOrVesselAge: [
      "Vessel particulars: name, flag, year built, Classification Society, Gross Registered Tonnage (GRT)",
      "Confirmation of compliance with the Institute Classification Clause (01/01/2001), or details for 'held covered' rating if non-compliant"
    ],
    motorVehicle: [
      "Chassis & Engine number list",
      "Acknowledgement of the compulsory Tk.5,000 excess (unboxed CBU shipments)"
    ],
    specie: [
      "Valuation certificate for the bullion/specie/jewellery",
      "Assay/purity certificate (for bullion/gold/silver)",
      "Details of security arrangements in transit (for the 'infidelity of employees' extension, if opted)"
    ],
    tea: [
      "Garden/Factory registration details",
      "Auction sale note (for tea sold at Chittagong auction)",
      "Bangladesh Tea Board documentation"
    ],
    juteExport: [
      "Bangladesh Jute Association / Jute Diversification & Export Promotion documentation",
      "Quality/grade certificate"
    ],
    shutOutCargo: [
      "Original Marine policy / certificate covering the shipment",
      "Shipping line's shut-out / rejection certificate",
      "Port authority's storage receipt (if claiming the storage-risk extension)"
    ],
    inlandHull: [
      "Vessel registration certificate and valid survey certificate (Government surveyor or authorized body)",
      "BIWTA operating licence (dumb-craft: valid annual licence)",
      "Vessel valuation report",
      "Watchman arrangement declaration (if the vessel is laid up)",
      "Fishing vessel: proof of operating limit compliance (not beyond 20°N in the Bay of Bengal)"
    ],
    warSrccOptIn: [
      "Sailing/departure date and route details (for the required sailing/cancellation warranty)",
      "War Risk cancellation clause acknowledgement (Open Policies/Covers)"
    ]
  }
};

if (typeof module !== "undefined" && module.exports) { module.exports = TARIFF_DATA; }
