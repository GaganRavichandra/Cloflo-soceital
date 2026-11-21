# Bengaluru 3D Waterlogging Digital Twin & Situational Awareness Platform
## API Contract & Data Specification

This document defines the REST/RPC and Realtime contracts between the Frontend and the Supabase Edge Functions / Postgres backend.

---

### 1. Hydrology Engine Edge Function
- **Endpoint**: `POST /functions/v1/hydrology-engine`
- **Purpose**: Computes instantaneous and 24-hour time-stepped runoff, drain discharge, backwater elevation, and waterlogging depth using the calibrated SCS Curve Number (SCS-CN) & Manning's equation for the Bellandur-ORR basin and Karnataka SWDs.

#### Request Body:
```json
{
  "basin_id": "bellandur_orr_basin",
  "rainfall_rate_mm_hr": 78.5,
  "simulation_hour": 4,
  "mitigation_active": false,
  "soil_moisture_antecedent": "AMC_III",
  "bounding_box": [77.6200, 12.8900, 77.7200, 12.9600]
}
```

#### Response Body:
```json
{
  "status": "success",
  "timestamp": "2026-11-21T04:52:00Z",
  "basin": {
    "id": "bellandur_orr_basin",
    "name": "Bellandur–Outer Ring Road Basin",
    "total_area_sqkm": 148.5,
    "composite_cn": 88.4
  },
  "metrics": {
    "rainfall_rate_mm_hr": 78.5,
    "effective_runoff_mm": 54.2,
    "peak_discharge_m3_s": 242.8,
    "total_volume_million_liters": 8048.7,
    "flood_choke_points_count": 7
  },
  "hotspots": [
    {
      "id": "hs_ecospace",
      "name": "EcoSpace ORR Underpass",
      "coordinates": [77.6848, 12.9260],
      "water_depth_cm": 52.4,
      "severity": "CRITICAL",
      "evacuation_recommended": true,
      "traffic_status": "IMPASSABLE"
    }
  ],
  "drains": [
    {
      "id": "swd_primary_k_and_c",
      "name": "Koramangala-Challaghatta Primary SWD",
      "capacity_m3_s": 120.0,
      "current_flow_m3_s": 138.4,
      "siltation_ratio": 0.42,
      "utilization_pct": 115.3,
      "overflow_risk": "HIGH"
    }
  ]
}
```

---

### 2. Weather & Open-Meteo Edge Function Proxy
- **Endpoint**: `GET /functions/v1/weather-proxy?lat=12.9260&lon=77.6848&forecast_days=3`
- **Purpose**: Proxies weather forecasts from Open-Meteo, with high-resolution hourly precipitation, rain probability, wind gust speed, and IMD Doppler radar overlay references for Karnataka.

#### Response Body:
```json
{
  "latitude": 12.926,
  "longitude": 77.685,
  "elevation": 882.0,
  "current_weather": {
    "temperature": 23.4,
    "precipitation": 14.8,
    "weathercode": 65,
    "windspeed": 18.2
  },
  "hourly": {
    "time": ["2026-11-21T00:00", "2026-11-21T01:00"],
    "precipitation": [0.0, 4.2],
    "precipitation_probability": [20, 85]
  }
}
```

---

### 3. Route Flood Assessment Contract
- **Module**: `src/services/routeAssessment.ts`
- **Input**:
  - `origin`: `[lon, lat]`
  - `destination`: `[lon, lat]`
  - `waterloggingHotspots`: Array of active waterlogged polygons/points with `water_depth_cm` and radius.
- **Output**:
  - `primaryRoute`: Distance, Duration, Hazard Segments, Max Water Depth, Feasibility (`SAFE`, `CAUTION`, `IMPASSABLE`).
  - `safeDetourRoute`: Alternative path routed through higher elevation ridges (e.g., Sarjapur Road / Old Airport Road ridges) circumventing underpass depression bowls.

---

### 4. Situational Awareness Board (Postgres & Realtime)
- **Table**: `awareness_alerts`
- **Fields**:
  - `id`: UUID (Primary Key)
  - `user_id`: UUID (Nullable for anonymous guest submissions)
  - `title`: String (e.g., "Severe waterlogging at Silk Board U-turn")
  - `description`: Text
  - `location_name`: String
  - `latitude`: Float
  - `longitude`: Float
  - `water_depth_cm`: Numeric
  - `severity`: String (`INFO`, `MODERATE`, `SEVERE`, `CRITICAL`)
  - `status`: String (`ACTIVE`, `VERIFYING`, `RESOLVED`)
  - `is_stranded`: Boolean
  - `upvotes`: Integer
  - `created_at`: Timestamptz
