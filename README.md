<<<<<<< HEAD
# bits2wave
=======
# Dark-Mode 3D Map Starter (Bengaluru)

A minimal, full-bleed dark-mode 3D map starter built with **React 18**, **Vite 5**, and **Mapbox GL JS v3** (`mapbox://styles/mapbox/dark-v11`), centered on Bengaluru (`[77.5946, 12.9716]`) with 3D terrain DEM and 3D extruded buildings.

---

## Screen & UI Layout

- **Full-Bleed Dark-Mode 3D Map (`100vw x 100vh`):** Uses `#1C1C1E` / `#2C2C2E` surfaces with `#0A84FF` accents.
- **Single Top-Left View Toggle (`top: 16px, left: 16px`):** Smoothly transitions (`map.easeTo`) between:
  1. **Angled 3D View (`3D View · 55°`):** Centered on Bengaluru (`[77.5946, 12.9716]`, `zoom: 14.5`, `pitch: 55`, `bearing: -15`) with 3D terrain DEM and 3D building extrusions enabled.
  2. **Top-Down 3D View (`Top View · 0°`):** Overhead view (`pitch: 0`, `bearing: 0`, `zoom: 14.5`) looking straight down while keeping the dark-mode map and 3D layers intact.

---

## Project Structure

```text
frontend/
├── .env
├── .env.example
├── package.json
├── index.html
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── index.css
    ├── config/
    │   └── apis.js
    └── components/
        └── Map3D.jsx
```

---

## Quickstart

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## API Configuration & Security Notes (`src/config/apis.js`)

1. **Mapbox GL JS (`VITE_MAPBOX_TOKEN`):**
   - Configured in `frontend/.env`. Uses `mapbox://styles/mapbox/dark-v11`, 3D terrain DEM (`mapbox://mapbox.mapbox-terrain-dem-v1` / `mapbox://mapbox-terrain-dem-v1`), and 3D building extrusions.
   - If `VITE_MAPBOX_TOKEN` is empty, an interactive 3D dark-mode preview canvas renders automatically with a non-crashing fallback notice.
2. **LocationIQ (`VITE_LOCATIONIQ_TOKEN`):**
   - Configured in `frontend/.env` and wired in `src/config/apis.js` (`searchLocationIQ`, `reverseGeocodeLocationIQ`).
   - **Security Note:** Always keep `.env` in `.gitignore` and restrict your LocationIQ token by allowed HTTP referrers in the LocationIQ dashboard.
3. **Open-Meteo (`VITE_OPEN_METEO_URL`):**
   - Ready-to-use client helper (`fetchOpenMeteoForecast`) using `https://api.open-meteo.com/v1/forecast` (no API key required).
4. **OpenWeather (`OPENWEATHER_API_KEY` / `VITE_OPENWEATHER_API_KEY`):**
   - Placeholder config and helper (`fetchOpenWeatherCurrent`) in `src/config/apis.js`.
   - **Security Note:** Keep secret API keys server-side (e.g., in backend Edge/Serverless functions) when deploying to production.
5. **ISRO Bhuvan (`VITE_BHUVAN_WMS_URL`):**
   - WMS tile URL helper (`buildBhuvanWmsTileUrl`) pointing to `https://bhuvan-vec1.nrsc.gov.in/bhuvan/wms` for future layer toggles.
>>>>>>> ac4f64e (Initial commit-bits2wave)
