# Bengaluru Urban Flood Digital Twin

Browser-based 3D digital twin for exploring urban flood progression, flood-aware navigation, and rooftop rainwater harvesting potential across Bengaluru.

## Operational Modes & Features

- **Map Exploration (`IDLE`)**: Interactive Mapbox GL JS v3 (`dark-v11`) 3D map with terrain exaggeration, 3D building extrusions, LocationIQ place search (with local fallback results), View toggle (3D angled / 2D top view), Pan 360 free pan and rotate, Locate Me geolocation pin, zoom controls, and an account menu supporting Supabase Auth or Guest access.
- **Simulate (`Simulate`)**: Click any neighborhood on the map to lock a `1 km × 1 km` (`16 × 16` DEM cell) block, adjust **Peak Storm Rainfall** (`0–300 mm/hr`) and **Storm-Drain Clogging** (`0–100%`), run the 24-hour modelled flood progression (`0h–24h` playback timeline), inspect 3-tier building risk colouring on loaded map buildings, and review concise impact metrics (`Flooded area`, `Max depth`, `Buildings exposed`, `Roads affected`, `Jump to peak`) in the Block Analysis card.
- **Reroute (`Reroute`)**: Flood-aware `Flood Directions` planner using Mapbox Directions (`driving-traffic`), vehicle clearance profiles (`Car`, `SUV`, `Two-Wheeler`, `Emergency`), vehicle-based travel time adjustments, flood-exposure route cards with nearby essential services, Variable Message Sign (VMS) Billboard modal on affected routes, and built-in simulated demo corridors (`Demo 1` and `Demo 2`).
- **Harvest (`Harvest`)**: Area-Specific Rainwater Harvesting Engine for a selected block. Counts building rooftops from loaded vector tiles (or falls back to assumed coverage when no footprints are loaded), initializes rainfall from Open-Meteo (`Live` precipitation with `Manual` override, `Reset to live`, and a `50 mm` fallback when live weather is unavailable), and calculates modelled runoff, tank sizing, and yield by rooftop material (`RCC Concrete`, `Metal Sheet`, `Paved Terrace`).

## Tech Stack

- **Frontend (`frontend/`)**: React 18, Vite 5, Mapbox GL JS v3, Lucide React icons, `@supabase/supabase-js`, Vitest (`vitest`).
- **Backend (`backend/`)**: Supabase Postgres/PostGIS migrations and Edge Functions.

## Setup & Commands

1. Copy `frontend/.env.example` to `frontend/.env` and fill in your public client keys:

   | Variable | Purpose |
   | --- | --- |
   | `VITE_MAPBOX_TOKEN` | Mapbox GL JS public access token (renders a 3D canvas preview fallback if unset) |
   | `VITE_LOCATIONIQ_TOKEN` | LocationIQ token for place search & reverse geocoding (uses built-in locations fallback if unset) |
   | `VITE_OPEN_METEO_URL` | Open-Meteo forecast endpoint (`https://api.open-meteo.com/v1/forecast`) |
   | `VITE_BHUVAN_WMS_URL` | ISRO Bhuvan WMS endpoint |
   | `VITE_SUPABASE_URL` | Supabase project URL for sign-in / sign-up |
   | `VITE_SUPABASE_ANON_KEY` | Supabase public anon key (or `VITE_SUPABASE_PUBLISHABLE_KEY`; Guest mode remains available without it — never expose `service_role` in `frontend/.env`) |

2. Install dependencies, run tests, and build from the repository root:

```bash
npm --prefix frontend install
npm --prefix frontend run dev
npm --prefix frontend test -- --run
npm --prefix frontend run build
```

## Modelled Data & Caveats

- Simulated water depths, 24-hour flood curves, drain clogging impact, and rainwater harvesting yield/tank outputs are **modelled estimates**, not physical sensor measurements.
- Building counts in `Simulate` and `Harvest` reflect vector building features present in currently loaded Mapbox tiles (`HARVEST_QUERY_ZOOM = 15.8` in Harvest mode).
- `Demo 1` and `Demo 2` in `Reroute` display bundled `DEMO / SIMULATED` route scenarios rather than live routing calls.
