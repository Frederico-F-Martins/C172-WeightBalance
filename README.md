# C172S Weight & Balance Calculator

Static single-page Cessna 172S weight-and-balance calculation aid for GitHub Pages.

## Important aviation note

The application is deliberately shipped with **DEMO / EXAMPLE VALUES**. They are not claimed to be valid for CS-EAN.

Before flight, replace the demo aircraft configuration with the current aircraft-specific Weight & Balance records, AFM/POH limitations, station arms and equipment configuration.

The demo C172S limitation values are representative of C172S handbook material: 2558 lb maximum ramp, 2550 lb maximum takeoff/landing, normal-category forward CG limit varying from 35.0 in at 1950 lb or less to 41.0 in at 2550 lb, and aft CG limit of 47.3 in. The demo empty-aircraft value is illustrative. Source material also states that the actual aircraft basic empty weight/moment must come from the aircraft's own records.

## Files

- `index.html` — application shell and UI.
- `styles.css` — aviation/EFB-style responsive UI.
- `app.js` — calculation engine, validation, canvas envelope graph, LocalStorage, and client-side PDF generation.
- `aircraft-demo.js` — **the main aircraft configuration file**. Replace this data with actual CS-EAN information.
- `README.md` — this guide.

## Replace the demo aircraft data

Open `aircraft-demo.js`.

The most important fields are:

```js
window.DEMO_AIRCRAFT = {
  registration: "CS-EAN",
  type: "C172S",
  emptyMassKg: ...,
  emptyCgIn: ...,
  maxRampMassKg: ...,
  maxTakeoffMassKg: ...,
  maxLandingMassKg: ...,
  cgEnvelope: [...],
  stations: {...},
  fuel: {...}
};
```

### Empty mass / CG

Use the current aircraft's actual basic empty weight and either:

- actual basic empty CG, or
- actual basic empty moment converted into the application's `kg·in` system.

Do not infer the aircraft's empty CG from a generic C172S.

### Limits and envelope

Enter the aircraft's applicable AFM/POH limitations and the current approved weight/CG envelope. The graph uses an actual polygon/curve, not just text limits.

### Station arms

Enter the actual station arms from the applicable loading diagram/aircraft data. Pilot/front passenger seating may have an adjustable range in the real aircraft; the demo intentionally uses a single representative arm.

### Fuel

The UI uses litres and kg. If your source uses US gallons and pounds:

- 1 US gal = 3.785411784 L
- 1 lb = 0.45359237 kg

The application calculates fuel mass as:

`fuel mass (kg) = fuel quantity (L) × fuel density (kg/L)`

## LocalStorage

The app stores the aircraft profile and current loading in browser LocalStorage only. No aircraft data is sent to a server.

Buttons:

- **Save aircraft profile** — saves the editable configuration locally.
- **Reset to demo values** — restores the bundled example profile.
- **Reset current loading** — resets occupants, baggage and fuel inputs.

## Calculation model

For each station:

`Moment = Mass × Arm`

Then:

`Total mass = Σ Mass`

`Total moment = Σ Moment`

`CG = Total moment / Total mass`

The application calculates:

- Ramp: entered fuel quantity.
- Takeoff: ramp loading minus start/taxi/run-up fuel burn.
- Landing: takeoff loading minus planned-flight fuel burn.

Intermediate calculations remain unrounded; rounding is only applied to displayed values.

## PDF

The **Generate Report** button creates a one-page A4 PDF entirely in the browser using jsPDF loaded from a public CDN. The PDF includes identification, aircraft data, loading, results, margins, envelope graph, verification fields and disclaimer.

For a deployment where external CDN dependencies are not acceptable, vendor a local copy of jsPDF and change the script tag in `index.html`.

## GitHub Pages deployment

1. Create a GitHub repository, e.g. `c172s-weight-balance`.
2. Upload all four application files plus `README.md`.
3. In GitHub, open **Settings → Pages**.
4. Under **Build and deployment**, select **Deploy from a branch**.
5. Select the branch containing the files and `/ (root)`.
6. Save.
7. GitHub will publish `index.html` as the site entry point.

No Node.js, build process, database or backend is required.

## Recommended validation before operational use

After entering the actual CS-EAN data:

1. Independently reproduce a known aircraft Weight & Balance calculation.
2. Compare the application's moments and CG with the aircraft records/approved examples.
3. Test empty, representative, forward-CG and aft-CG loadings.
4. Test overweight conditions.
5. Test landing fuel burn.
6. Verify the plotted envelope against the exact aircraft documentation.
7. Print and inspect the generated PDF.
8. Treat any discrepancy as a reason not to use the calculator for flight until resolved.

## Sources used for the demo C172S limitation values

Representative C172S POH/handbook material indicates:
- Maximum ramp weight: 2558 lb
- Maximum takeoff weight: 2550 lb
- Maximum landing weight: 2550 lb
- Normal-category forward CG: 35.0 in at 1950 lb or less, varying linearly to 41.0 in at 2550 lb
- Aft CG: 47.3 in at all weights
- Reference datum: lower portion of front face of firewall

The C172S handbook sample loading problem also illustrates basic empty weight/moment as aircraft-specific and warns that the pilot is responsible for proper loading.

These references are background for the demo only, not a substitute for CS-EAN's records.
