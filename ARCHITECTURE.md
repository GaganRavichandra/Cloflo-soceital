# bits2wave v2 — Architecture

> Mapped onto the implemented repository stack (`React 18 + Vite 5 + Tailwind CSS + TypeScript + Mapbox GL JS v3 (lazy 3D) + Vercel Serverless Functions + optional Supabase Postgres`).

---

## 1. High-Level System Architecture

```
Browser (React 18 + Vite 5 PWA, Liquid-Metal Glass UI, 2D Low-Data Mode toggle)
  ├─ Shell (`src/components/shell/AppShell.tsx`)
  │    └─ Screens: Home / My Area / Route / Report / Harvest / Authority / About
  ├─ Map Layer (`src/components/map/BengaluruMapView.tsx` + `LowDataMap2D.tsx`)
  │    ├─ 3D Mode: Mapbox GL JS dark-v11 + 3D terrain DEM + extrusions (lazy dynamic import)
  │    ├─ 2D Low-Data Mode: Lightweight SVG map (<90 KB gzipped shell, zero Mapbox JS loaded)
  │    └─ Overlays: Dynamic risk grid (`risk-grid.json`), lazy drains (`drains.geojson`), report pins
  ├─ Risk Engine (`src/engine/riskEngine.ts` + `src/config/risk.config.ts`)
  │    └─ Evaluates 1.5 km neighbourhood next-3-hour forecast OR What-if slider (0–120 mm/hr)
  ├─ Routing Engine (`src/engine/routeRiskEngine.ts` + `src/config/routing.config.ts`)
  │    └─ Ranks Mapbox Directions + Dijkstra road-graph alternatives by vehicle clearance & risk penalties
  ├─ RWH Engine (`src/engine/rwhCalculator.ts`)
  │    └─ Property annual/storm runoff yield, sump/pit guide, BWSSB surcharge check, ward N% impact
  ├─ Authority Engine (`src/engine/authorityEngine.ts`)
  │    └─ Aggregates `risk-grid.json` by 124 Bengaluru zones + confirmed/drain report counts + CSV export
  └─ UI Kit (`src/components/ui/`: `LiquidMetalButton`, `GlassPanel`, `MetalButtonSecondary`,
             `GlassSlider`, `GlassChip`, `GlassTabs`, `GlassTable`, `GlassToast`, `RiskBadge`, `Legend`)
           │
           ▼  HTTPS (same-origin `/api/*` on Vercel; Vite `localApiMiddlewarePlugin` in dev)
Serverless API (`frontend/api/`)
  ├─ GET  /api/rain           → Cached Open-Meteo proxy (`81`-cell ~3.5 km grid, 20m/45m TTL, quota guard)
  ├─ GET  /api/reports        → Active non-expired unquarantined reports (respects `REPORTS_ENABLED`)
  ├─ POST /api/reports        → Create / confirm / clear (HMAC device cookie, IP/device/cell/city caps, honeypot)
  └─ GET/POST /api/admin/reports → Secret-protected (`ADMIN_SECRET`): quarantine, kill-switch, CSV export
           │
           ▼
Free-Tier Persistence & Caching
  ├─ Supabase Postgres (`backend/supabase/migrations/003_v2_citizen_reports.sql`): `citizen_reports` + `report_actions`
  └─ In-memory fallback inside serverless instance when `SUPABASE_SERVICE_ROLE_KEY` is unset

Precomputed Static Assets (`frontend/public/data/`, built by `scripts/build-static.mjs` & `scripts/build-grid.mjs`)
  ├─ `risk-grid.json`         (280x280 = 78,400 cells across Bengaluru with SRTM 30m DEM, drains, hotspots, zones)
  ├─ `drains.geojson`         (6,839 simplified KML stormwater drain features)
  ├─ `hotspots.json`          (398 deduplicated flood-vulnerable points with attribution)
  ├─ `rain-grid.json`         (81 sample coordinates at ~3.5 km spacing)
  └─ `validation-summary.json` (Outputs from `scripts/validate.mjs`)
```

---

## 2. Key V2 Engineering Upgrades

1. **Zero direct browser Open-Meteo calls:** `/api/rain` proxies Open-Meteo behind `SlidingWindowRateLimiter` (`60 req/min/IP`) and a 20-minute cache (`45` min above 80% of 10k/day budget, stale-only `delayed: true` at 95%).
2. **No blocking initial Login gate:** Users open directly to Bengaluru's map and `"Check my area"` CTA.
3. **Static asset split:** 3.93 MB drain JS & hotspot modules are kept out of the initial JS bundle; `drains.geojson` loads only when toggled, and Mapbox GL loads only in 3D Mode.
4. **Unified What-if Engine:** Removed the separate `"Simulate flood"` toy UI; the **What-if rainfall** slider drives the same `riskEngine` used by live 3-hour forecasts, routing, and Authority ranking.
5. **Server-enforced Report Abuse Controls:** Replaced open client DB writes with signed HMAC device tokens, per-device (`3/hr`, `10/day`), per-IP (`20/hr`), per-cell (`5 min` cooldown, `5` active cap), city (`2,000` active cap), optional `300 m` GPS proximity verification, 2-device confirmation gate, 2-device clear removal, `6h` auto-expiry, and `REPORTS_ENABLED` kill-switch.

---

## 3. Multi-City Scaling Story

Every runtime module (`riskEngine.ts`, `routeRiskEngine.ts`, `rwhCalculator.ts`, `authorityEngine.ts`, `api/rain.ts`, `api/reports.ts`) and UI component is city-agnostic. Onboarding Chennai, Mumbai, or Hyderabad requires only running `scripts/build-static.mjs` and `scripts/build-grid.mjs` with four inputs for the target city bounding box:
1. SRTM 30m DEM lattice (`elevation`, `lowness`)
2. Municipal stormwater drain GeoJSON (`drainDist`, `drainDensity`)
3. OSM water-body + arterial road extract
4. Published historical waterlogging hotspot list

Zero changes to UI components, serverless API routes, or scoring formulas are required.
