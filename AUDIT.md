# Repository Audit (`bits2wave`)

**Audit Date:** 2026-12-02  
**Target Upgrade:** bits2wave v2 ("Rain → Risk → Action" for Bengaluru, liquid-metal glass UI)

---

## 1. Workspace & Git State (IMPORTANT CONFLICT / DISCREPANCY)

There are **two checkouts** in this workspace that must be reconciled before making code edits:

1. **Outer repository (`c:\Users\GAGAN RAVICHANDRA\Bits2wave`)**
   - Branch `main` at commit `6193607` ("Rerouting and simulation fix"), **10 commits behind** `origin/main` (`f5c89ef`).
   - Has 5 uncommitted modified files (`frontend/src/components/GoogleMapsSearchBar.jsx`, `frontend/src/components/Map3D.jsx`, `frontend/src/config/apis.js`, `frontend/src/services/locationiq.js`, `frontend/src/tests/routeAssessment.test.js`).
   - **Security finding:** uncommitted edit in `frontend/src/config/apis.js` hardcodes a LocationIQ token fallback (`pk.b331338dcd3fee9865865d43152f9ed9`).
   - Outer `README.md` contains unresolved git merge conflict markers (`<<<<<<< HEAD` / `>>>>>>> ac4f64e`).
   - Contains `frontend/node_modules/`, `frontend/.env`, and raw datasets in `Bits2wave data/`.
2. **Nested clone (`c:\Users\GAGAN RAVICHANDRA\Bits2wave\bits2wave`)**
   - Clean clone of `github.com/Reddawn1111/bits2wave` at commit `e324d21` ("FINAL"), **15 commits ahead** of the outer checkout (`6193607`).
   - Contains the real latest production code: `LoginPage`, `AccountMenu`, `BlockAnalysisCard`, `HarvestPanel`, `MapSearchBar`, `MapControlStack`, `terrainDem.js`, `liveRainfall.js`, `directionsClient.js`, and 18 Vitest test files.
   - Does **not** have `node_modules/` or `.env` installed yet.

> **Decision needed before Phase 2:** Confirm whether to sync the outer repo to `e324d21` (preserving `Bits2wave data/` and `.env`, removing the nested `bits2wave/` clone and discarding the hardcoded LocationIQ key) OR work inside `bits2wave/`. **Sections 2–9 below audit the latest codebase in `bits2wave/` (`e324d21`).**

---

## 2. Tech Stack (`bits2wave/frontend/package.json`)

| Layer | Technology / Version | Notes |
|---|---|---|
| Framework | React `^18.3.1`, React DOM `^18.3.1` | Functional components + hooks |
| Build Tool | Vite `^5.4.2`, `@vitejs/plugin-react` `^4.3.1` | No `@/` path alias configured in `vite.config.js` |
| Map Engine | `mapbox-gl` `^3.7.0` | Style `mapbox://styles/mapbox/dark-v11`, `raster-dem` (`mapbox.mapbox-terrain-dem-v1`), 3D `fill-extrusion` buildings |
| Icons | `lucide-react` `^0.451.0` | Already installed |
| Backend / DB | `@supabase/supabase-js` `^2.45.0` | Postgres migrations + 2 Deno Edge Functions (`backend/supabase/`) |
| Tests | `vitest` `^2.0.5` | `environment: 'node'` in `vite.config.js` |
| CSS / UI | Vanilla CSS (`src/index.css`, 4,153 lines) | **Tailwind CSS is NOT installed** (`package.json` has no `tailwindcss`) |
| Type Checking / Lint | None configured | `.ts` files exist (`routeAssessment.ts`, `dynamicRerouting.ts`, `awarenessBoard.ts`, `hydrologyClient.ts`, `lib/supabase.ts`, `types/*.ts`) without `tsconfig.json` or ESLint |
| Serverless / Hosting | `frontend/vercel.json` | SPA rewrite only (`/(.*) -> /index.html`); **no `/api/*` Vercel functions exist yet** |
| Shaders | Not installed | `@paper-design/shaders` is not yet in `package.json` |

---

## 3. Entry Points & Component Architecture

- `bits2wave/frontend/index.html` → `src/main.jsx` → `src/App.jsx`
- `src/App.jsx` gates the entire app behind `<LoginPage />` (Supabase Auth or "Continue as Guest") before rendering `<Map3D />` and `<AccountMenu />`.
- `src/components/Map3D.jsx` (**4,089 lines / 152.6 KB**) is a monolithic controller managing:
  - 4 modes: `IDLE`, `SIMULATE`, `REROUTE`, `HARVEST`
  - Top-left search (`MapSearchBar.jsx`), bottom-right controls (`MapControlStack.jsx`)
  - Simulation results (`BlockAnalysisCard.jsx`, 773 lines)
  - Rainwater harvesting (`HarvestPanel.jsx`, 353 lines)
  - Reroute VMS modal (`BillboardAlertPanel.jsx`)
- **Dead / unmounted legacy components** (still in `src/components/` and using non-working Tailwind classes):
  - `Header.jsx`, `EnvironmentalIntelPanel.jsx`, `LiveStatusPill.jsx`, `SettingsModal.jsx`
  - `board/AwarenessBoardPanel.jsx`, `board/ReportModal.jsx`
  - `routing/RoutePlannerPanel.jsx`, `routing/RouteComparisonDrawer.jsx`
  - `simulation/BeforeAfterPanel.jsx`, `simulation/DemoPresetModal.jsx`, `simulation/SimulationDrawer.jsx`, `simulation/SimulationPlaybackDock.jsx`

---

## 4. Data Files (Format, Size, CRS, Fields)

### 4.1 Raw Source Files (`Bits2wave data/`)
- `Flooding Locations in Bengaluru Urban/`: 3 KML files (`BBMP Low Lying Areas.kml` 40.9 KB, `Flood Prone Locations Map.kml` 22.4 KB, `Map of Locations Vulnerable to Flooding in....kml` 106.1 KB).
- `Strom water drains/`: 4 KML files (`Primary` 494 KB, `Secondary` 1.26 MB, `Tertiary` 24.74 MB, merged `Bengaluru Stormwater Drains Map 2022.kml` 27.47 MB) + 9 raster zone map PDFs (436–723 KB each).

### 4.2 Committed Normalized JS Data Modules (`bits2wave/frontend/src/data/`)

| File | Size | Format & CRS | Feature Count | Fields | Actually Used? |
|---|---|---|---|---|---|
| `bengaluruStormDrains.js` | **3.93 MB** | JS module exporting GeoJSON `FeatureCollection` (`LineString` / `MultiLineString`), `EPSG:4326` (`77.460677–77.781406°E`, `12.837784–13.142102°N`) | **6,839** (`163` PRIMARY, `870` SECONDARY, `5,806` TERTIARY) | `id`, `object_id`, `hierarchy`, `source_dataset`, `length_raw`, `shape_length_m`, `layer`, `entity_type`, `geometry_origin`. **No capacity, width, or condition.** | Yes (filtered in memory to `PRIMARY` + `SECONDARY` = 1,033 features, yet all 3.93 MB are bundled!) |
| `bengaluruFloodLocations.js` | **277 KB** | JS module exporting GeoJSON `FeatureCollection` (`Point`), `EPSG:4326` (`77.47808–77.763192°E`, `12.857844–13.110278°N`) | **398** valid (`128` `LOW_LYING_AREA`, `70` `FLOOD_PRONE_LOCATION`, `200` `FLOOD_VULNERABLE_LOCATION`) + 1 skipped (`nan,nan`) | `id`, `object_id`, `placemark_id`, `name`, `category`, `source_dataset`, `source_file`, `ward_name`, `ward_no`, `zone`, `kgis_fvl_id` (ward/zone populated for the 200 KGIS vulnerable points) | Yes (`Map3D.jsx`, `cityGridSimulation.js`, `BlockAnalysisCard.jsx`) |
| `karnatakaDrainageNetwork.js` | **389 KB** | JS arrays + GeoJSON (`geometry: null`) | 239 taluks / 31 districts | `area_sqkm_est`, `drainage_density_km_sqkm_est`, `drain_capacity_cu_m_s: null`, `has_coordinates: false` | No (dead bundle weight / reference only) |
| `bengaluruRoadGraph.js` | **16.6 KB** | Curated node/edge graph | Custom subset of Bengaluru corridors | `id`, `from`, `to`, `distanceKm`, `baseSpeedKmH`, `isRidge`, `roadClass`, `coordinates` | Fallback only when Mapbox Directions unavailable |
| `demoRerouteScenarios.js` | **9.2 KB** | 2 hardcoded scenarios | 2 (`Silk Board → EcoSpace`, `KR Circle → Marathahalli`) | Simulated 56 cm / 48 cm alerts | Yes (`Demo 1` / `Demo 2` buttons in Reroute) |
| `config/bengaluruHotspots.js` | **3.7 KB** | Array of 8 hotspots | 8 | `id`, `name`, `locality`, `coordinates`, `elevation_m`, `critical_threshold_cm`, `base_depth_factor`, `radius_m` | Yes |
| `config/karnatakaDrains.js` | **3.7 KB** | Array of 8 synthetic drains | 8 | Hardcoded `design_capacity_m3_s`, `current_silt_pct`, `slope_gradient_pct` | No (only used by unused `osmDrainage.js`) |
| `config/drainageAlerts.js` | **2.8 KB** | 5 seed `awareness_alerts` | 5 | `EcoSpace` (54 cm), `Silk Board` (36 cm), `Rainbow Drive` (48 cm), `Marathahalli` (22 cm), `Manyata` (8 cm resolved) | Yes (loaded as localStorage fallback and affects Reroute!) |

---

## 5. What Is Real vs Mocked / Hardcoded

| Feature | Real Parts | Mocked / Hardcoded / Gaps |
|---|---|---|
| **Open-Meteo Weather** | `Map3D.jsx` calls `fetchOpenMeteoForecast(12.9716, 77.5946, 2)` on mount (`apis.js`); `liveRainfall.js` calls Open-Meteo `current=precipitation,rain` for a 3×3 lattice (`SAMPLE_LNGS=[77.52,77.60,77.68]`, `SAMPLE_LATS=[12.91,12.98,13.05]`) with 10-min client cache. | **Called directly from browser** (no `/api/rain` server proxy or daily quota guard). `openMeteo.js` (dead) and `weather-proxy/index.ts` (unused) contain a hardcoded monsoon fallback (`16.5–18.4 mm/hr`, `68.5 mm` peak) and claim `IMD_Bengaluru_Doppler_DWR`. |
| **Terrain / Elevation** | `terrainDem.js` (`sampleDemFromMap`) samples a 224×208 grid from Mapbox `mapbox-terrain-dem-v1` via `map.queryTerrainElevation` on first Reroute run; `SIMULATE` calls `map.queryTerrainElevation` per block. | If Mapbox token is missing or <90% tiles load, `cityGridSimulation.js` falls back to synthetic 4-Gaussian + trig relief. `bhuvanGeospatial.js` is a radial formula from Bellandur pretending to be CartoDEM (unused). |
| **Flood Simulation** | `geo.js` (`simulateBlock24Hours`) runs a 16×16 overland gravity-routing loop; `cityGridSimulation.js` builds a 1024×960 (~30 m) grid (`Q_in = rain * 0.85`, `Q_out = 30 * max(0.05, 1 - 0.95*clog)`). | **Still framed as a standalone 24h "Simulate" toy** with a fixed 1×1 km block click, synthetic storm curve, and arbitrary `cloggingPercent` slider (0–100%). No offline precomputed risk grid (`risk-grid.json`), no validation script against historical hotspots. |
| **Routing & Rerouting** | `directionsClient.js` calls real Mapbox Directions (`driving-traffic`, up to 3 alternatives) and `routeAssessment.ts` scores them against `depthGrid`, 398 KML points, `BENGALURU_HOTSPOTS`, and `boardAlerts` using `VEHICLE_PROFILES` (`TWO_WHEELER` 12/6 cm, `STANDARD_CAR` 30/15 cm, `SUV_HIGH_CLEARANCE` 45/12 cm, `EMERGENCY_VEHICLE` 60/35 cm). | **Cannot assign custom edge costs to Mapbox Directions.** If Mapbox returns <2 routes, `safeCoordinates` duplicates `ext[0]`. Reroute hardcodes `cloggingPct = 50` and runs 983,040-cell grid math on the client main thread. Fallback `routePlanning.js` uses tiny `bengaluruRoadGraph.js` or sine-curve arcs. |
| **Rainwater Harvesting (RWH)** | `HarvestPanel.jsx` + `rwhEngine.js` query real Mapbox vector-tile building polygons at zoom 15.8 (fallback 40% coverage), initialize rainfall from `liveRainfall.js` (fallback 50 mm), and compute `P * A * C * 0.9` for RCC (`0.85`), Metal (`0.90`), Clay Tiles (`0.75`). | Only models a single storm event on a clicked block; no annual yield, no verified BWSSB penalty payback, no ward-level "if N% of properties harvested" runoff-held-back impact, no "How we calculate" panel. |
| **Citizen Reports / Awareness Board** | `awarenessBoard.ts` + Supabase tables `awareness_alerts` and `alert_upvotes` exist; `Map3D.jsx` loads alerts on mount and feeds them into `assessRouteOptions`. | **No UI mounted in `Map3D.jsx`** to view or submit reports (`AwarenessBoardPanel` & `ReportModal` are dead code). `002_rls_policies.sql` has `OR true` on `UPDATE` (anyone can tamper with any alert). No device-token hash, no rate limiting, no 300 m proximity check, no 2-confirmation gate, no 6-hour auto-expiry, no blocked-drain report type, no `REPORTS_ENABLED` flag, no admin quarantine/kill-switch. |
| **Essential Services (Overpass)** | `essentialServices.js` queries `overpass-api.de` directly from the browser for hospitals/clinics/schools/fire stations and caches in `localStorage` for 7 days. | Live per-user Overpass calls from browser (should be offline extract per v2 section 4, or kept strictly out of runtime hot paths). |
| **Environmental Intel / Hydrology Edge Function** | `hydrology-engine/index.ts` exists in `backend/supabase/functions/`. | Unused by `Map3D.jsx`; `environmentalIntelligence.js` is 100% hardcoded static JSON (`Bellandur Lake 94.2%`, `42 BBMP pumps`). |

---

## 6. Bundle Size & Build / Test Verification

- **Outer `frontend/` (commit `6193607`) verified run on 2026-12-02:**
  - `npm --prefix frontend test -- --run`: **4 test files, 48 passed** (`billboardAlert.test.js`, `floodRouting.test.js`, `routeAssessment.test.js`, `cityGridSimulation.test.js`).
  - `npm --prefix frontend run build`: succeeded in 16.23s:
    - `dist/index.html`: `0.46 kB` (gzip `0.31 kB`)
    - `dist/assets/index-DTOns87N.css`: `65.53 kB` (gzip `9.80 kB`)
    - `dist/assets/index-CD8qIdol.js`: **`6,332.32 kB` (gzip `1,359.52 kB`)** — **6.33 MB monolithic JS bundle**, far exceeding v2's `< 1 MB` low-data initial load budget, caused by eagerly bundling `bengaluruStormDrains.js` (3.93 MB), `bengaluruFloodLocations.js` (277 KB), `mapbox-gl` (~1.6 MB), and `karnatakaDrainageNetwork.js` (if imported).
- **`bits2wave/frontend/` (commit `e324d21`):** **UNVERIFIED** at runtime because `bits2wave/frontend/node_modules/` does not exist; has **18 test files** in `src/tests/`.

---

## 7. Known Bugs & Misalignments with v2 Spec

1. **Git / workspace split:** Outer repo is 15 commits behind `bits2wave/` (`e324d21`) and has a hardcoded LocationIQ token in `frontend/src/config/apis.js` and merge conflicts in `README.md`.
2. **Client-side Open-Meteo calls:** Both `apis.js` and `liveRainfall.js` call `api.open-meteo.com` directly from every browser, violating v2 Section 2 & 8 (quota scales linearly with users).
3. **Oversized initial bundle (6.33 MB):** `bengaluruStormDrains.js` is imported at module top level in `Map3D.jsx` even when drains are hidden; `bits2wave` v2 requires static `public/` GeoJSON/JSON under 10 MB total and `< 1 MB` initial load for 2D low-data mode.
4. **Login wall blocks first-load UX:** `App.jsx` forces `LoginPage` before showing the map, conflicting with v2 Section 3 ("On first load, show a glass card with a LiquidMetalButton: 'Check my area'").
5. **Broken/dead Tailwind components:** `ReportModal.jsx`, `AwarenessBoardPanel.jsx`, `Header.jsx`, `RoutePlannerPanel.jsx`, `RouteComparisonDrawer.jsx` use Tailwind classes without Tailwind installed and are disconnected from `Map3D.jsx`.
6. **Abuse-vulnerable reports schema:** `002_rls_policies.sql` allows unauthenticated `UPDATE ... USING (... OR true)` and immediate `ACTIVE` status without 2-device confirmation, expiry, or rate limiting.
7. **Unverified claims in existing docs:** `weather-proxy` and `environmentalIntelligence.js` claim IMD Doppler radar / live lake telemetry / BBMP pump counts that are hardcoded strings; `bhuvanGeospatial.js` and `karnatakaDrains.js` contain synthetic/mock numbers.
8. **Routing workaround confirmation:** Mapbox Directions (`driving-traffic`) does not support custom per-street flood weights. Per v2 Section 9, we will keep Mapbox Directions (+ `bengaluruRoadGraph.js` fallback) and score/rank the returned candidate alternatives + ridge/graph bypass candidates by overlap with high-risk grid cells and confirmed reports (never calling Mapbox more than necessary).
