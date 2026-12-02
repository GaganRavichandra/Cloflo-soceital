# bits2wave v2 — Demo & Pitch Notes

## 60-Second Storyline: "Rain → Risk → Action"

1. **The Problem:** Bengaluru waterlogs in intense 30–60 min cloudbursts, yet citizens get no street-level 3-hour outlook, commuters ride scooters into flooded underpasses, and civic teams lack a clean priority list.
2. **Next 3 Hours for My Area (Home → My Area):**
   - Zero login wall. Tap **"Check my area"** (or select a Bengaluru locality).
   - App queries our cached `/api/rain` proxy (`20 min` cache across `81` Bengaluru grid cells, keeping Open-Meteo well under its `10k/day` free limit) and combines **Forecast (model)** with precomputed **SRTM 30m DEM terrain lowness**, **6,839 simplified stormwater drains**, and **398 published flood hotspots**.
   - Validated against known Bengaluru hotspots at `40 mm/hr`: captures **`57.8%` (`230/398`)** of hotspots in `High/Severe` cells while flagging only **`8.9%`** of the city (`7,011/78,400` cells) — avoiding citywide panic.
3. **Vehicle-Aware Lower-Risk Routing (Route):**
   - Switch **What-if rainfall** to `80 mm/hr` and test **Silk Board Junction → Marathahalli Bridge** on a **Two-wheeler**.
   - Fastest ORR route cuts through low-lying Bellandur/Agara zones (`16 min`, high penalty); **Lower predicted risk** detours via Koramangala–Domlur–HAL ridge (`+2 min`, avoids Severe segments). Never over-claims any route is "safe".
4. **Abuse-Resistant Citizen Reports (Report):**
   - Drop a pin -> starts **Unverified (grey)** until **2 separate devices** confirm it within 300 m, expires automatically in **6 hours**, and rejects spam via HMAC device cookies + device/IP/cell caps (`scripts/abuse-test.mjs` verifies HTTP `429`).
5. **Preventive & Civic Action (Harvest + Authority):**
   - **Harvest:** Shows annual + single-storm roof runoff held back alongside BWSSB compliance & surcharge rules, plus ward-wide N% impact (`If 25% of homes harvest in a 50 mm storm...`).
   - **Authority:** Ranks 124 Bengaluru zones highest-to-lowest priority under any scenario with clogged-drain report counts and one-click CSV export.
6. **Honest Limits:** Explicitly labelled **Forecast (model)** and **Estimated risk, not an official warning** (112 / BBMP 1533 emergency callout). Drain files indicate mapped locations only (not depth or siltation).
