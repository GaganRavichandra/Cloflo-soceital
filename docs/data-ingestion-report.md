# Geospatial & Hydrologic Data Ingestion Report

## 1. Executive Summary

This report documents the inspection, extraction, validation, and normalization of the two provided datasets:
1. **`Bits2wave_Data.zip`**: Bengaluru Urban flooding locations (3 KML files) and 2022 Bengaluru Stormwater Drains network (4 KML files + 9 zone map PDFs).
2. **`Karnataka Taluk Drainage Data Sheet (with ESTIMATED values)` (PDF, 11 pages)**: Regional hydro-geomorphic and drainage parameters across **239 taluks** and **31 districts** in Karnataka.

All records were processed under the **Strict Grounding Rule**: zero synthetic coordinates or fabricated rows were introduced, and every anomaly or unlocated record is explicitly logged below.

---

## 2. Generated Project Modules

| Target File | Source Dataset(s) | Normalized Output Format | Valid Record Count |
| :--- | :--- | :--- | :--- |
| [frontend/src/data/bengaluruFloodLocations.js](file:///c:/Users/prane/OneDrive/Desktop/b2w/frontend/src/data/bengaluruFloodLocations.js) | `BBMP Low Lying Areas.kml`, `Flood Prone Locations Map.kml`, `Map of Locations Vulnerable to Flooding in....kml` | GeoJSON `FeatureCollection` (`Point`) + `BENGALURU_FLOOD_LOCATIONS_SKIPPED` | **398** valid (`1` skipped due to `nan,nan`) |
| [frontend/src/data/bengaluruStormDrains.js](file:///c:/Users/prane/OneDrive/Desktop/b2w/frontend/src/data/bengaluruStormDrains.js) | `Bengaluru Primary Stormwater Drains Map - 2022.kml`, `Bengaluru Secondary Stormwater Drains Map - 2022.kml`, `Bengaluru Tertiary Stormwater Drains Map 2022.kml` | GeoJSON `FeatureCollection` (`LineString` / `MultiLineString`) | **6,839** (`163` Primary, `870` Secondary, `5,806` Tertiary) |
| [frontend/src/data/karnatakaDrainageNetwork.js](file:///c:/Users/prane/OneDrive/Desktop/b2w/frontend/src/data/karnatakaDrainageNetwork.js) | `Karnataka Taluk Drainage Data Sheet` PDF (Pages 1–11) | Structured arrays (`KARNATAKA_TALUK_DRAINAGE_RECORDS`, `KARNATAKA_DRAINAGE_ZONES`, `KARNATAKA_DISTRICTS_SUMMARY`) + RFC 7946 `FeatureCollection` (`geometry: null`) | **239** taluks across **31** districts |
| [backend/supabase/seed_geospatial_data.sql](file:///c:/Users/prane/OneDrive/Desktop/b2w/backend/supabase/seed_geospatial_data.sql) | All above datasets | Idempotent PostgreSQL `CREATE TABLE IF NOT EXISTS` + `INSERT ... ON CONFLICT DO UPDATE` | **398** flood points + **1,033** Primary/Secondary drains + **239** Karnataka taluks |

---

## 3. Record Counts & Coordinate Bounds Verification

### 3.1 Bengaluru Urban Flooding Locations (`Bits2wave/Flooding Locations in Bengaluru Urban/`)
Expected Bengaluru coordinate envelope: `~77.4°E – 77.8°E`, `~12.8°N – 13.2°N`.

| Raw File | Category Tag | Raw Placemarks | Valid Features | Skipped | Longitude Bounds (°E) | Latitude Bounds (°N) | Within Bounds? |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `BBMP Low Lying Areas.kml` | `LOW_LYING_AREA` | 129 | **128** | 1 | `77.481959` – `77.763192` | `12.857844` – `13.107285` | Yes (100%) |
| `Flood Prone Locations Map.kml` | `FLOOD_PRONE_LOCATION` | 70 | **70** | 0 | `77.482736` – `77.682264` | `12.870970` – `13.048408` | Yes (100%) |
| `Map of Locations Vulnerable to Flooding in....kml` | `FLOOD_VULNERABLE_LOCATION` | 200 | **200** | 0 | `77.478080` – `77.746844` | `12.867499` – `13.110278` | Yes (100%) |
| **Combined Total** | — | **399** | **398** | **1** | **`77.478080` – `77.763192`** | **`12.857844` – `13.110278`** | **Yes (100%)** |

### 3.2 Bengaluru Stormwater Drains (`Bits2wave/Strom water drains/`)
Expected Bengaluru coordinate envelope: `~77.4°E – 77.8°E`, `~12.8°N – 13.2°N`.

| Raw File | Hierarchy | Raw Placemarks | Valid Features | Geometry Breakdown | Longitude Bounds (°E) | Latitude Bounds (°N) | Within Bounds? |
| :--- | :--- | :---: | :---: | :--- | :---: | :---: | :---: |
| `Bengaluru Primary Stormwater Drains Map - 2022.kml` | `PRIMARY` | 163 | **163** | 163 `LineString` (11,846 vertices, 100% retained) | `77.471200` – `77.778919` | `12.839695` – `13.142102` | Yes (100%) |
| `Bengaluru Secondary Stormwater Drains Map - 2022.kml` | `SECONDARY` | 870 | **870** | 870 `LineString` (20,404 vertices, 100% retained) | `77.473984` – `77.777591` | `12.839271` – `13.132984` | Yes (100%) |
| `Bengaluru Tertiary Stormwater Drains Map 2022.kml` | `TERTIARY` | 5,806 | **5,806** | 5,794 `LineString`, 8 `MultiLineString`, 4 `LinearRing`→`LineString` | `77.460677` – `77.781406` | `12.837784` – `13.138277` | Yes (100%) |
| `Bengaluru Stormwater Drains Map 2022.kml` | Merged (`Primary`+`Secondary`+`Tertiary`) | 6,839 | *(Deduplicated)* | Exact union of `163 + 870 + 5,806 = 6,839` | `77.460677` – `77.781406` | `12.837784` – `13.142102` | Yes (100%) |

### 3.3 Karnataka State-Wide Taluk Drainage (`Karnataka Taluk Drainage Data Sheet` PDF)
- **Total Districts:** `31`
- **Total Taluks:** `239` (numbered `#1` Bagalkote to `#239` Kotturu)
- **Documented Flood-Prone Taluks (`YES` in column 6):** `11` taluks (`Bagalkote`, `Jamkhandi`, `Mudhola`, `Bilagi`, `Rabkavi Banhatti`, `Belagavi`, `Gokak`, `Mudalgi`, `Hukkeri`, `Shivamogga`, `Bhadravathi`)
- **Hydro-Geomorphic Zones (`Z`):**
  - `C` (Coastal plain/lowland): density `2.8 km/sq km`, mean slope `10%`
  - `G` (Western Ghats / high-rainfall Malnad): density `3.0 km/sq km`, mean slope `20%`
  - `T` (Malnad-plateau transition / semi-Malnad): density `2.2 km/sq km`, mean slope `8%`
  - `S` (Southern plateau / Bayaluseeme): density `1.6 km/sq km`, mean slope `3.5%`
  - `D` (Central / interior semi-arid plateau): density `1.2 km/sq km`, mean slope `2.5%`
  - `P` (Northern plains and black-soil plateau): density `1.0 km/sq km`, mean slope `2.0%`

---

## 4. Skipped, Anomalous, or Unlocated Records Log

1. **Missing Coordinates (`nan,nan`) in `BBMP Low Lying Areas.kml` (1 Record Skipped):**
   - **Placemark ID:** `lowlying_locations.83` (`OBJECTID = 83`)
   - **Name:** `KARAMCHAND LAYOUT NEAR KARIYANNA PALYA`
   - **Raw Geometry:** `<Point><coordinates>nan,nan</coordinates></Point>`
   - **Action Taken:** Excluded from `BENGALURU_FLOOD_LOCATIONS.features` so Mapbox GL JS and spatial queries never encounter `NaN`, and preserved in `BENGALURU_FLOOD_LOCATIONS_SKIPPED` for auditability.
2. **`<LinearRing>` Polylines in `Bengaluru Tertiary Stormwater Drains Map 2022.kml` (4 Records Normalized):**
   - **Object IDs:** `1149`, `1264`, `3791`, `4499` (`Bengaluru_GIS_DBO_SWD_Tertiary_Entity = LWPolyline`)
   - **Raw Geometry:** Encoded with `<LinearRing><coordinates>...</coordinates></LinearRing>` instead of `<LineString>`.
   - **Action Taken:** Converted to standard GeoJSON `LineString` features using their exact KML coordinate sequences and tagged with `geometry_origin: "LinearRing"`.
3. **Duplicate Merged File `Bengaluru Stormwater Drains Map 2022.kml` (6,839 Records Deduplicated):**
   - **Observation:** Contains `6,839` features which are the exact concatenation of Primary (`163`), Secondary (`870`), and Tertiary (`5,806`).
   - **Action Taken:** Ingested from the three hierarchy-specific KML files so every feature retains its authoritative hierarchy classification without double-counting.
4. **Static Raster Zone Map PDFs in `Bits2wave/Strom water drains/` (9 Files Logged):**
   - **Files:** `Bommanahalli.pdf`, `Dasarahalli.pdf`, `East Zone storm water.pdf`, `Mahadevapura.pdf`, `Rajarajeshwari nagar.pdf`, `South zone - Jayanagar....pdf`, `South zone storm water.pdf`, `West Zone storm water'.pdf`, `Yalahanka.pdf`.
   - **Observation:** Flattened 1-page raster map plates (`1:20,000` scale) showing SWD work progress without selectable text or coordinate tables.
5. **Tabular Records Without Coordinates & Blank Drain Capacity in `Karnataka Taluk Drainage Data Sheet` PDF (239 Records):**
   - **Drain Capacity (`cu m/s`):** Intentionally blank across all 239 taluks per Page 1 (*"Not estimated. Left blank. Needs surveyed channel data or local-body records"*). Stored as `drain_capacity_cu_m_s: null`.
   - **Estimated Values (`~`):** All area, stream length, drainage density, slope, and rainfall values carry `is_estimated: true` per Page 1 instructions.
   - **Coordinates:** The PDF does not include latitude/longitude coordinates for the 239 taluks. Per the **Strict Grounding Rule**, no coordinates were fabricated (`geometry: null`, `has_coordinates: false`).
