/* Plain-language helpers for the Bimafy Marine Calculator.
   These turn everyday answers (which journey, what goods, which cover) into the tariff
   schedules in tariff-data.js. Edit here to change the simple questions; edit
   tariff-data.js to change rates.

   An item reference is { src: "<section>.<schedule>", name: "<start of the tariff item name>" }.
   Add exact: true when the name must match in full (e.g. "Rice" vs "Rice bran"). */

(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.MARINE_SIMPLE = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const ref = (src, name, exact) => ({ src, name, exact: !!exact });
  const pick = (label, src, name, exact) => ({ label, item: ref(src, name, exact) });

  // ---------------------------------------------------------------------
  // STEP 1 — JOURNEYS. Each one says which tariff schedules can price it.
  //   sea: shows the ship questions (on deck, vessel age)
  //   war: War & SRCC can be added
  //   extension: key into generalRules.extensionOfCoverRules (extra days of cover)
  //   uplift: preselect "add 10%" (banks usually insure L/C shipments at invoice value + 10%)
  // ---------------------------------------------------------------------
  const JOURNEYS = [
    { key: "importSea", label: "Import by sea", desc: "Goods coming into Bangladesh by ship", kind: "cargo",
      sources: [
        { section: "importWaterborne", kind: "icc1A", group: "Import by sea: general cargo (Schedules 1 & 1A)" },
        { section: "importWaterborne", schedule: "specialConsideration", group: "Import by sea: special commodities (Schedule 1C)" },
        { section: "importWaterborne", schedule: "bulkShipment", group: "Import by sea: bulk cargo (Schedule 1D)" },
        { section: "importWaterborne", schedule: "exportOrientedIndustries", group: "Import by sea: export-oriented industries (Schedule 1E)" },
        { section: "importWaterborne", schedule: "financedByLoan", group: "Import by sea: aid, grant or loan financed (Schedule 1B)" }
      ],
      sea: true, war: true, extension: "importWaterborne", docs: ["importGeneral"], uplift: true,
      period: "Warehouse to warehouse, ending 60 days after the goods are unloaded at the port in Bangladesh." },
    { key: "importAir", label: "Import by air", desc: "Air cargo into Bangladesh", kind: "cargo",
      sources: [
        { section: "importAirborne", schedule: "general", group: "Import by air: general cargo" },
        { section: "importAirborne", schedule: "exportOriented", group: "Import by air: export-oriented and special items" }
      ],
      war: true, extension: "importLandborneAirborne", docs: ["importGeneral"], uplift: true,
      period: "Warehouse to warehouse, ending 30 days after the goods arrive in Bangladesh." },
    { key: "importLand", label: "Import by land", desc: "By truck or rail from India, Nepal or Bhutan", kind: "cargo",
      sources: [
        { section: "importLandborne", schedule: "generalPurpose", group: "Import by land: general" },
        { section: "importLandborne", schedule: "speciallyRated", group: "Import by land: specially rated goods" },
        { section: "importLandborne", schedule: "exportOrientedMembership", group: "Import by land: BGMEA/BKMEA/BTMA/SME members", prefix: "Members: " },
        { section: "importLandborne", schedule: "exportOrientedEpz", group: "Import by land: 100% export-oriented (EPZ or outside)", prefix: "Export-oriented: " }
      ],
      war: true, extension: "importLandborneAirborne", docs: ["importGeneral"], uplift: true,
      period: "Warehouse to warehouse, ending 30 days after the goods arrive in Bangladesh." },
    { key: "exportSea", label: "Export by sea", desc: "Goods leaving Bangladesh by ship", kind: "cargo",
      sources: [
        { section: "exportTariff", schedule: "byShip", group: "Export by sea" },
        { section: "juteExport", group: "Jute & Jute Goods Export Tariff" },
        { section: "tea", only: [2], group: "Tea Tariff" }
      ],
      sea: true, war: true, docs: ["exportGeneral"], uplift: true,
      period: "Warehouse to warehouse, from the exporter's premises to the buyer's warehouse abroad." },
    { key: "exportAir", label: "Export by air", desc: "Air cargo leaving Bangladesh", kind: "cargo",
      sources: [{ section: "exportTariff", schedule: "byAir", group: "Export by air" }],
      war: true, docs: ["exportGeneral"], uplift: true,
      period: "Warehouse to warehouse, from the exporter's premises to the buyer's warehouse abroad." },
    { key: "exportLand", label: "Export by land", desc: "By truck or rail to India, Nepal or Bhutan", kind: "cargo",
      sources: [
        { section: "exportTariff", kind: "transposeExportLand", group: "Export by land" },
        { section: "tea", only: [3, 4], group: "Tea Tariff" }
      ],
      war: true, docs: ["exportGeneral"], uplift: true,
      period: "Warehouse to warehouse, from the exporter's premises to the buyer's warehouse." },
    { key: "inlandRoad", label: "Within Bangladesh by road or rail", desc: "Truck, lorry or train inside the country", kind: "cargo",
      sources: [
        { section: "inlandTariff", schedule: "commodities", group: "Inland transit: commodities (Schedule 1)" },
        { section: "inlandTariff", schedule: "specialCommodities", only: [0, 1, 2, 3, 5, 6], group: "Inland transit: special commodities" },
        { section: "inlandTariff", schedule: "garmentsKnitExportInlandLeg", group: "Inland transit: garments to the port for export (Schedule 2)" },
        { section: "inlandTariff", schedule: "telecom", group: "Inland transit: telecom equipment (Schedule 4)" },
        { section: "tea", only: [0, 1], group: "Tea Tariff" }
      ],
      extension: "inlandTariff", docs: ["inlandGeneral"],
      period: "From loading until delivery, ending 7 to 10 days after arrival depending on the goods. Rates apply to closed or tarpaulin-covered vehicles only." },
    { key: "inlandRiver", label: "Within Bangladesh by river", desc: "Barge, coaster or inland vessel", kind: "cargo",
      sources: [
        { section: "inlandWaterborne", schedule: "standard", group: "Inland cargo by river (Schedule 1)" },
        { section: "inlandWaterborne", schedule: "shortVoyages", group: "Inland cargo by river: short trips (Schedule 2)" },
        { section: "inlandTariff", schedule: "specialCommodities", only: [4], group: "Inland transit: special commodities" }
      ],
      extension: "inlandWaterborne", docs: ["inlandGeneral"],
      period: "From loading until delivery, ending 30 days after arrival." },
    { key: "specie", label: "Gold, cash & jewellery", desc: "Bullion, coins, securities, precious stones", kind: "cargo", other: true,
      sources: [{ section: "specie", group: "Bullion, Specie & Jewellery Tariff" }],
      war: true, docs: ["specie"],
      period: "For the journey stated in the policy." },
    { key: "shutOut", label: "Shut-out cargo", desc: "Goods refused by the ship, waiting or returning", kind: "shutOut", other: true, docs: ["shutOutCargo"] },
    { key: "hull", label: "A boat or vessel", desc: "Insuring the vessel itself (inland hull)", kind: "hull", other: true, docs: ["inlandHull"] }
  ];

  // ---------------------------------------------------------------------
  // STEP 2 — QUICK PICKS per journey. A pick has either an item, or a follow-up question.
  // ---------------------------------------------------------------------
  const IWS = "importWaterborne.standard", IW1C = "importWaterborne.specialConsideration",
    IW1D = "importWaterborne.bulkShipment", IW1E = "importWaterborne.exportOrientedIndustries";
  const QUICK_PICKS = {
    importSea: [
      pick("Machinery & spares", IWS, "Machinery, spare parts"),
      { label: "Garment / textile factory", question: { text: "Is the factory a member of one of these?", options: [
        pick("BGMEA member", IW1E, "Valid BGMEA"),
        pick("BKMEA member", IW1E, "Valid BKMEA"),
        pick("BTMA member, 100% export-oriented", IW1E, "BTMA-Membership"),
        pick("BOI-approved, 100% export-oriented", IW1E, "BOI-approved"),
        pick("SME-certified", IW1E, "Valid SME"),
        pick("BTMA member, local mill", IW1C, "Textile/Spinning Mills under BTMA"),
        pick("None of these", IWS, "All other goods")
      ] } },
      pick("Electronics & appliances", IWS, "Refrigerators"),
      pick("Computers & office equipment", IWS, "Office Machinery"),
      { label: "Mobile phones & telecom", question: { text: "Will the policy have a 1% excess? (You pay the first 1% of each loss; the premium is lower.)", options: [
        pick("Yes, with a 1% excess", IW1C, "Telecommunication Equipment incl. Mobile Phone sets — with 1%"),
        pick("No excess", IW1C, "Telecommunication Equipment incl. Mobile Phone sets — without")
      ] } },
      { label: "Cars (CBU)", question: { text: "Where will the cars travel on the ship?", options: [
        pick("In a container or under deck", IW1C, "Motor Vehicles in CBU condition — Under"),
        pick("On deck", IW1C, "Motor Vehicles in CBU condition — On Deck")
      ] } },
      pick("Vehicle parts", IWS, "Parts & Accessories of Cycles"),
      pick("Chemicals & liquids in drums", IWS, "Liquids in Drums"),
      pick("Medicines", IWS, "Plastic Bottled goods"),
      { label: "Rice, wheat & grains", question: { text: "How is it shipped?", options: [
        pick("In bags", IWS, "All grains and pulses"),
        pick("Loose in the ship's hold (bulk)", IW1D, "Rice & Wheat in Bulk Shipment — without")
      ] } },
      { label: "Fertilizer", question: { text: "How is it shipped?", options: [
        pick("In bags", IW1D, "Fertilizer in Bags"),
        pick("Loose in the ship's hold (bulk)", IW1D, "Fertilizer in Bulk")
      ] } },
      { label: "Edible oil", question: { text: "How is it shipped?", options: [
        pick("Crude oil in bulk", IW1D, "Edible Oil in crude form"),
        pick("In drums or tins", IWS, "Liquids in Drums")
      ] } },
      { label: "Cement & clinker", question: { text: "What exactly?", options: [
        pick("Cement in bags", IWS, "Cement in bags"),
        pick("Clinker or gypsum in bulk", IW1D, "Cement Clinker")
      ] } },
      pick("Steel sheets, pipes & billets", IWS, "Galvanized Iron"),
      pick("Other goods", IWS, "All other goods")
    ],
    importAir: [
      pick("General cargo", "importAirborne.general", "All Cargoes"),
      { label: "Garment / textile factory", question: { text: "Is the factory a member of one of these?", options: [
        pick("BGMEA, BKMEA or SME member", "importAirborne.exportOriented", "BGMEA/BKMEA/SME"),
        pick("BTMA member, 100% export-oriented (BOI)", "importAirborne.exportOriented", "BTMA membership, 100%"),
        pick("Other 100% export-oriented factory", "importAirborne.exportOriented", "100% Export Oriented Industries"),
        pick("BTMA member, local mill", "importAirborne.exportOriented", "BTMA membership Industries (Local)"),
        pick("None of these", "importAirborne.general", "All Cargoes")
      ] } },
      pick("Mobile phones & telecom", "importAirborne.exportOriented", "Telecommunication Devices"),
      pick("Software", "importAirborne.exportOriented", "Software"),
      pick("Solar equipment", "importAirborne.exportOriented", "Solar Power"),
      pick("Power plant equipment", "importAirborne.exportOriented", "Power Plant")
    ],
    importLand: [
      pick("General goods", "importLandborne.generalPurpose", "Excluding commodities"),
      pick("Fragile goods (glass, ceramics, acids…)", "importLandborne.generalPurpose", "Commodities as per Schedule A"),
      pick("Hazardous goods (oils, chemicals, batteries…)", "importLandborne.generalPurpose", "Commodities as per Schedule B"),
      { label: "Garment / textile factory", question: { text: "Which describes the factory?", options: [
        pick("BGMEA, BKMEA, BTMA or SME member", "importLandborne.exportOrientedMembership", "Members: Excluding"),
        pick("Other 100% export-oriented (EPZ or outside)", "importLandborne.exportOrientedEpz", "Export-oriented: Excluding"),
        pick("None of these", "importLandborne.generalPurpose", "Excluding commodities")
      ] } },
      { label: "Rice, wheat & maize", question: { text: "Will the policy have a 0.5% excess? (You pay the first 0.5%; the premium is lower.)", options: [
        pick("No excess", "importLandborne.speciallyRated", "Crop — Rice, Wheat, Maize (gunny/polyester bags, sealed wagon, without"),
        pick("Yes, 0.5% excess", "importLandborne.speciallyRated", "Crop — Rice, Wheat, Maize (gunny/polyester bags, sealed wagon, with 0.5%")
      ] } },
      pick("Onion, garlic, ginger & fruit", "importLandborne.speciallyRated", "Perishable Goods"),
      pick("Pulses (dal)", "importLandborne.speciallyRated", "Import of Dal"),
      pick("Stone", "importLandborne.speciallyRated", "Import of Boulder"),
      pick("Cattle", "importLandborne.speciallyRated", "Cattle"),
      pick("Coal", "importLandborne.speciallyRated", "Coal")
    ],
    exportSea: [
      { label: "Readymade garments", question: { text: "Is the exporter a BGMEA, BKMEA, BTMA or SME member?", options: [
        pick("Yes", "exportTariff.byShip", "100% export oriented"),
        pick("No", "exportTariff.byShip", "Leather Products, shoes")
      ] } },
      { label: "Frozen fish & shrimp", question: { text: "Which one?", options: [
        pick("Shrimp, prawn or frog legs", "exportTariff.byShip", "Frozen frog legs"),
        pick("Other frozen fish", "exportTariff.byShip", "Frozen fish")
      ] } },
      { label: "Leather & shoes", question: { text: "Which one?", options: [
        pick("Leather products & shoes", "exportTariff.byShip", "Leather Products"),
        pick("Finished leather", "exportTariff.byShip", "Finished Leather")
      ] } },
      { label: "Jute & jute goods", question: { text: "Which one?", options: [
        pick("Raw jute", "juteExport.rows", "Jute", true),
        pick("Jute goods (bags, hessian, yarn…)", "juteExport.rows", "Jute Goods", true)
      ] } },
      pick("Tea", "tea.rows", "(c)"),
      pick("Ceramics", "exportTariff.byShip", "All Ceramic"),
      pick("Medicines & cosmetics", "exportTariff.byShip", "Cosmetics"),
      pick("Rice", "exportTariff.byShip", "Rice", true)
    ],
    exportAir: [
      pick("Readymade garments", "exportTariff.byAir", "Export of Readymade"),
      pick("Leather goods & shoes", "exportTariff.byAir", "Leather products"),
      pick("Medicines", "exportTariff.byAir", "Export of medicine"),
      pick("Cosmetics, honey & juice", "exportTariff.byAir", "Cosmetics"),
      pick("Flowers", "exportTariff.byAir", "Flower")
    ],
    exportLand: [
      pick("Most goods", "exportTariff.byLand", "Any other goods"),
      pick("Extra hazardous goods", "exportTariff.byLand", "Extra hazardous"),
      { label: "Tea to Nepal", question: { text: "How will it travel?", options: [
        pick("By rail", "tea.rows", "To Nepal via India, by Rail"),
        pick("By truck", "tea.rows", "To Nepal via India, by Truck")
      ] } }
    ],
    inlandRoad: [
      pick("Garments to the port for export", "inlandTariff.garmentsKnitExportInlandLeg", "Inland leg"),
      pick("Machinery", "inlandTariff.commodities", "Machinery", true),
      pick("Electronics & appliances", "inlandTariff.commodities", "Precision instruments"),
      pick("Fabric, yarn & garments", "inlandTariff.commodities", "Piece goods, Ready-made"),
      pick("Medicines", "inlandTariff.specialCommodities", "Pharmaceuticals"),
      pick("Rice", "inlandTariff.specialCommodities", "Rice in Plastic"),
      pick("Cement", "inlandTariff.specialCommodities", "Cement by barge/truck — Truck"),
      pick("Motorcycles", "inlandTariff.specialCommodities", "Motor Cycles"),
      pick("Mobile phones & telecom", "inlandTariff.telecom", "Telecom"),
      pick("Raw jute & cotton", "inlandTariff.commodities", "Raw jute, cotton, hemp, staple fibre, vegetable fibre — fully"),
      { label: "Chemicals", question: { text: "How are they packed?", options: [
        pick("Non-hazardous, in drums", "inlandTariff.commodities", "Chemicals — Non-Hazardous in drums"),
        pick("Non-hazardous, in tins", "inlandTariff.commodities", "Chemicals — Non-Hazardous in tins"),
        pick("Hazardous, in drums", "inlandTariff.commodities", "Chemicals — Hazardous in drums"),
        pick("Hazardous, in tins", "inlandTariff.commodities", "Chemicals — Hazardous in tins"),
        pick("Hazardous, in bags", "inlandTariff.commodities", "Chemicals — Hazardous in bags"),
        pick("In glass carboys", "inlandTariff.commodities", "Chemicals — in glass carboys")
      ] } },
      pick("Tea from the garden", "tea.rows", "(a)")
    ],
    inlandRiver: [
      pick("To a ship at Chattogram, Mongla or Khulna", "inlandWaterborne.standard", "Any loading station in Bangladesh -> Overseas"),
      pick("Between river stations", "inlandWaterborne.standard", "Any loading station in Bangladesh -> Any discharging"),
      pick("Short trip (under 35 miles)", "inlandWaterborne.shortVoyages", "Short voyage"),
      pick("Cement by barge", "inlandTariff.specialCommodities", "Cement by barge/truck — Barge")
    ],
    specie: [
      pick("By air within Bangladesh", "specie.rows", "By Aircraft — airport to airport"),
      pick("By air to another country", "specie.rows", "By Aircraft — Bangladesh airport"),
      pick("By rail", "specie.rows", "By Rail"),
      pick("By road", "specie.rows", "By Road")
    ]
  };

  // Everyday words → tariff words, for the search box
  const SEARCH_SYNONYMS = {
    phone: ["telecom", "mobile"], mobile: ["telecom"], car: ["motor vehicle"], cars: ["motor vehicle"],
    vehicle: ["motor"], bike: ["cycle"], motorcycle: ["motor cycle"], ac: ["air-condition", "freeze"],
    fridge: ["refrigerator", "freeze"], tv: ["television"], laptop: ["computer", "office machinery"],
    computer: ["office machinery"], medicine: ["pharma", "medicine"], pharma: ["medicine"], drug: ["medicine", "pharma"],
    rmg: ["garment"], garments: ["garment"], clothes: ["garment", "clothing"], fabric: ["piece goods", "textile"],
    shrimp: ["prawn", "shrimp"], steel: ["iron", "steel"], iron: ["steel"], oil: ["oil"], gold: ["bullion", "specie"],
    jewellery: ["jewel"], jewelry: ["jewel"], cash: ["specie", "bank notes"], glass: ["glass"], tiles: ["tiles", "ceramic"],
    solar: ["solar"], tyre: ["tyre"], tire: ["tyre"], grain: ["grain", "rice", "wheat"], seed: ["seed"],
    feed: ["feed"], sugar: ["sugar"], salt: ["salt"], cotton: ["cotton"], yarn: ["yarn"], leather: ["leather"],
    shoes: ["shoe", "footwear"], furniture: ["furniture"], chemical: ["chemical"], gas: ["gas", "lpg"]
  };

  // Invoice currencies. Rates are typed in by the user (Bangladesh Bank publishes no free rate feed).
  const CURRENCIES = [
    { key: "BDT", label: "Tk (BDT)" }, { key: "USD", label: "US dollar (USD)" }, { key: "EUR", label: "Euro (EUR)" },
    { key: "GBP", label: "Pound (GBP)" }, { key: "CNY", label: "Chinese yuan (CNY)" }, { key: "INR", label: "Indian rupee (INR)" },
    { key: "JPY", label: "Japanese yen (JPY)" }, { key: "SGD", label: "Singapore dollar (SGD)" }, { key: "AED", label: "UAE dirham (AED)" }
  ];

  const INFO = {
    war: "War, strikes, riot and civil commotion (SRCC): loss or damage caused by war, hostile acts, mines and torpedoes, strikes, riots and civil commotion. Only sold together with the marine cover. Banks usually ask for it on L/C shipments.",
    onDeck: "Cargo stowed on the open deck instead of in the hold or a container is charged at double the tariff rate. Containers on deck are rated normally.",
    vessel: "Ships older than 15 years (25 for regular liners) carry an age loading under the Institute Classification Clause.",
    extension: "Extra days of cover after the standard period ends, for goods waiting at the port, airport or carrier's warehouse. Ask the insurer at least 10 days (3 days for inland) before the cover runs out.",
    uplift: "Banks usually require marine cover for the invoice value plus 10% on goods bought under a letter of credit (L/C)."
  };

  return { JOURNEYS, QUICK_PICKS, SEARCH_SYNONYMS, CURRENCIES, INFO };
});
