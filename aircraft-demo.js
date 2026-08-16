// ============================================================
// AIRCRAFT CONFIGURATION
// ============================================================
// IMPORTANT: These are DEMO / EXAMPLE values only.
// They are NOT the Weight & Balance data for CS-EAN.
//
// Replace the values in this file with the actual aircraft's
// current Weight & Balance records, AFM/POH limitations and
// equipment configuration before using the calculator for flight.
// ============================================================

window.DEMO_AIRCRAFT = {
  registration: "CS-EAN",
  type: "C172S",
  demo: true,

  // Representative C172S sample/basic values.
  // 1642 lb = 744.78 kg; sample moment 62.6 lb-in/1000.
  emptyMassKg: 744.78,
  emptyCgIn: 38.12,

  maxRampMassKg: 1160.27,      // 2558 lb
  maxTakeoffMassKg: 1156.66,   // 2550 lb
  maxLandingMassKg: 1156.66,   // 2550 lb

  // Normal-category C172S CG limits, represented as a polygon:
  // forward limit = 35.0 in at <=1950 lb, linearly to 41.0 in
  // at 2550 lb; aft limit = 47.3 in.
  // This is a DEMO representation of generic C172S limits.
  cgEnvelope: [
    { weightKg: 680.39, cgIn: 35.0 },
    { weightKg: 884.51, cgIn: 35.0 },
    { weightKg: 1156.66, cgIn: 41.0 },
    { weightKg: 1156.66, cgIn: 47.3 },
    { weightKg: 680.39, cgIn: 47.3 }
  ],

  stations: {
    pilot:        { label: "Pilot", armIn: 40.0 },
    frontPax:     { label: "Front passenger", armIn: 40.0 },
    rearPax1:     { label: "Rear passenger 1", armIn: 73.0 },
    rearPax2:     { label: "Rear passenger 2", armIn: 73.0 },
    baggage1:     { label: "Baggage Zone 1", armIn: 95.0, maxMassKg: 54.43 },
    baggage2:     { label: "Baggage Zone 2", armIn: 125.0, maxMassKg: 22.68 },
    fuel:         { label: "Fuel", armIn: 48.7 }
  },

  fuel: {
    unit: "L",
    densityKgPerL: 0.72,
    maxQuantityL: 200.6 // 53 US gal
  },

  notes: [
    "Demo values are based on representative C172S handbook/sample information.",
    "Do not use these values as CS-EAN aircraft data.",
    "The actual aircraft empty mass, CG/moment, station arms and limitations must come from the aircraft's current records."
  ]
};
