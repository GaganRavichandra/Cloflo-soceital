# bits2wave v2 — Rain → Risk → Action (Bengaluru Urban Flood Digital Twin)

> **Important Disclaimer:** Rainfall shown is **Forecast (model)** from Open-Meteo (non-commercial tier). Flood risk shown is **Estimated risk (terrain + drains + forecast), not an official warning**. In emergencies contact **112** or **BBMP Control Room 1533**.

## What It Does
- **Next 3 hours for my area:** Explicit geolocation or locality pick queries cached `/api/rain`, combines with precomputed terrain lowness + mapped drains + known hotspots, and outputs hourly risk tiers (`Low / Moderate / High / Severe`), top 3 risky spots nearby, and one concrete action.
- **What-if rain slider:** Test 0–120 mm/hr scenarios directly on the unified risk engine, map overlay, routing, and Authority view.
- **Vehicle-aware lower-risk routing:** Compares `Two-wheeler`, `Car`, `SUV / Bus`, and `Ambulance` profiles over Mapbox Directions + Bengaluru road-graph detours. Never labels any street "safe".
- **Abuse-resistant citizen reports:** Anonymous HMAC-signed device cookies, strict schema & Bengaluru bbox checks, rate limits (`3/hr` & `10/day` per device, `20/hr` per IP, `1/5min` & `5 max` per ~300 m cell, `2000` city cap), 2-device confirmation gate, 2-device clear removal, `6h` auto-expiry, and `REPORTS_ENABLED` kill-switch.
- **Rainwater harvesting (RWH):** Calculates annual & storm runoff held back, sump/recharge pit sizing, BWSSB compliance & surcharge comparison, and ward-level N% mitigation.
- **Authority / NGO view:** Ranks Bengaluru zones highest-to-lowest at a chosen planning rainfall scenario, overlays confirmed & drain-blockage report counts, and exports RFC-4180 CSV.
- **2D Low-Data Mode:** Keeps initial app JS compact (`< 90 KB` gzipped without loading Mapbox GL) for slow/mobile connections.

---

## Local Setup & Commands (`bits2wave/frontend`)

```bash
cd bits2wave/frontend
cp .env.example .env
npm install
```

Run checks and build:
```bash
npm run typecheck
npm run lint
npm test
npm run build
```

Precompute static datasets & verify model calibration / abuse limits:
```bash
node scripts/build-static.mjs
node scripts/build-grid.mjs
node scripts/validate.mjs
node scripts/abuse-test.mjs
```

Start local full-stack dev server (serves React + `/api/rain`, `/api/reports`, `/api/admin/reports`):
```bash
npm run dev
```

Apply Supabase migration (optional persistent citizen reports):
- Run [`bits2wave/backend/supabase/migrations/003_v2_citizen_reports.sql`](backend/supabase/migrations/003_v2_citizen_reports.sql) in your Supabase project SQL editor and set `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` in Vercel environment variables.

---

## Deploying to Vercel (Free Tier)

1. Set **Root Directory** in Vercel project settings to `frontend` (where `vercel.json`, `api/`, and `package.json` live).
2. Add optional environment variables in Vercel Project Settings:
   - `VITE_MAPBOX_TOKEN` (enables 3D Mapbox terrain/buildings; without it, app gracefully uses 2D SVG mode)
   - `REPORTS_ENABLED=true`
   - `REPORT_HMAC_SECRET` (random 32+ char string)
   - `ADMIN_SECRET` (required for `/api/admin/reports`)
   - `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY` (optional; falls back to in-memory report store if unset)
3. Build command: `npm run build` · Output directory: `dist`.

---

## Verification Notes & Honest Limitations
- **Mobile & Lighthouse Status:** All UI screens use responsive breakpoints (`>= 44 px` touch targets, AA contrast `#D1D5DB`/`#F5F5F7` on dark glass) and lazy-load Mapbox GL JS only in 3D Mode (`index` chunk ~27 KB gzip + `vendor-react` ~48 KB gzip + `vendor-shaders` ~8.6 KB gzip). *Formal Lighthouse CLI score against a live HTTPS Vercel deployment has not been run yet and should be run post-deploy.*
- **DEM & Water Bodies:** Terrain lowness comes from an offline 30x30 SRTM 30m DEM lattice (`OpenTopoData`) bilinearly interpolated to ~115 m cells. During build, Overpass API returned 502/timeout so `waterDist` falls back to `>= 999 m` until an Overpass mirror or local water GeoJSON extract succeeds.
- **Commercial License Notice:** Open-Meteo forecast free tier is strictly non-commercial (`< 10,000` calls/day).
