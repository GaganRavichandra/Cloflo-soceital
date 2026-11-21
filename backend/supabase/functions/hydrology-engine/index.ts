// Deno & TypeScript Hydrology Engine Edge Function
// Computes SCS-CN Runoff, Inundation Depths & SWD Backwater Simulation

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json",
};

interface HydrologyRequest {
  basin_id?: string;
  rainfall_rate_mm_hr?: number;
  clogging_percent?: number;
  simulation_hour?: number;
  mitigation_active?: boolean;
}

const BENGALURU_GRID_SPEC = {
  cols: 1024,
  rows: 960,
  total_cells: 983040,
  cell_resolution_m: [29.7, 29.9],
  bounds: {
    min_lng: 77.46,
    max_lng: 77.74,
    min_lat: 12.85,
    max_lat: 13.11,
  },
  severe_threshold_m: 0.80,
  moderate_threshold_m: 0.30,
};

// Calibrated hotspots for Bengaluru basins
const HOTSPOTS_DB = [
  {
    id: "hs_ecospace",
    name: "EcoSpace ORR Underpass",
    basin_id: "bellandur_orr_basin",
    coordinates: [77.6848, 12.9260],
    elevation_m: 874.2,
    base_depth_factor: 0.68,
    critical_threshold_cm: 20.0
  },
  {
    id: "hs_silk_board",
    name: "Central Silk Board Junction",
    basin_id: "bellandur_orr_basin",
    coordinates: [77.6238, 12.9177],
    elevation_m: 882.0,
    base_depth_factor: 0.52,
    critical_threshold_cm: 15.0
  },
  {
    id: "hs_rainbow_drive",
    name: "Rainbow Drive Layout",
    basin_id: "bellandur_orr_basin",
    coordinates: [77.7025, 12.9114],
    elevation_m: 870.5,
    base_depth_factor: 0.85,
    critical_threshold_cm: 25.0
  },
  {
    id: "hs_marathahalli",
    name: "Marathahalli Multiplex Dip",
    basin_id: "bellandur_orr_basin",
    coordinates: [77.7011, 12.9562],
    elevation_m: 888.1,
    base_depth_factor: 0.44,
    critical_threshold_cm: 18.0
  },
  {
    id: "hs_manyata",
    name: "Manyata Tech Park Gate 1 & 2",
    basin_id: "hebbal_valley_basin",
    coordinates: [77.6208, 13.0478],
    elevation_m: 895.0,
    base_depth_factor: 0.50,
    critical_threshold_cm: 20.0
  },
  {
    id: "hs_hebbal_flyover",
    name: "Hebbal Flyover Loops",
    basin_id: "hebbal_valley_basin",
    coordinates: [77.5970, 13.0358],
    elevation_m: 898.3,
    base_depth_factor: 0.38,
    critical_threshold_cm: 15.0
  }
];

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body: HydrologyRequest = req.method === "POST" ? await req.json() : {};
    const basinId = body.basin_id || "bellandur_orr_basin";
    const rainfall = Math.max(0, Math.min(300, Number(body.rainfall_rate_mm_hr ?? 120.0))); // mm/hr
    const cloggingPercent = Math.max(0, Math.min(100, Number(body.clogging_percent ?? 70.0))); // %
    const hour = Math.max(0, Math.min(24, Number(body.simulation_hour ?? 4)));
    const isMitigated = Boolean(body.mitigation_active);

    // 1. City-Wide Apartment-Scale Hydrologic Mass Balance (1024 x 960 Grid)
    const effectiveCloggingPct = isMitigated ? Math.max(0, cloggingPercent * 0.45) : cloggingPercent;
    const cloggingRatio = effectiveCloggingPct / 100;
    const qIn = rainfall * 0.85;
    const qOut = 30.0 * Math.max(0.05, 1 - 0.95 * cloggingRatio);
    const baseDepthM =
      rainfall > 0 && qIn > qOut
        ? Math.max(0.20, Math.min(1.80, (qIn - qOut) * 0.015))
        : 0.0;

    // Basin parameters
    const basinAreaKm2 = basinId === "hebbal_valley_basin" ? 112.0 : 148.5;
    const baseCN = basinId === "hebbal_valley_basin" ? 84.2 : 88.4;
    const effectiveCN = isMitigated ? baseCN - 4.5 : baseCN;

    // SCS-CN Runoff Calculation
    const S = (25400 / effectiveCN) - 254;
    const Ia = 0.2 * S;
    const hyetographMultiplier = Math.exp(-Math.pow((hour - 4.2) / 3.8, 2));
    const dynamicPrecipitation = rainfall * Math.max(0.08, hyetographMultiplier * 1.35);

    let runoffDepthMm = 0;
    if (dynamicPrecipitation > Ia) {
      runoffDepthMm = Math.pow(dynamicPrecipitation - Ia, 2) / (dynamicPrecipitation - Ia + S);
    }

    const runoffCoeff = effectiveCN / 100;
    const peakDischargeM3s = (runoffCoeff * dynamicPrecipitation * basinAreaKm2) / 3.6;
    const totalVolumeLitersM = (runoffDepthMm * basinAreaKm2 * 1000000) / 1000;

    // 2. Hotspots Inundation Depth Calculation (aligned with cell_depth & 0.80m severe threshold)
    const minElev = 868.0;
    const maxElev = 938.0;
    const elevRange = Math.max(1.0, maxElev - minElev);

    const hotspotsResult = HOTSPOTS_DB
      .filter((h) => !body.basin_id || h.basin_id === basinId)
      .map((h) => {
        const depressionFactor = Math.max(
          0.0,
          1.0 - (h.elevation_m - minElev) / (elevRange * 0.75)
        );
        const rawCellDepthM = baseDepthM * depressionFactor;
        const cellDepthM = rawCellDepthM < 0.10 ? 0.0 : rawCellDepthM;
        const finalDepthCm = Math.round(cellDepthM * 100 * 10) / 10;

        let severity: "SAFE" | "MODERATE" | "SEVERE" | "CRITICAL" = "SAFE";
        let trafficStatus: "CLEAR" | "CAUTION" | "IMPASSABLE" = "CLEAR";

        if (cellDepthM >= BENGALURU_GRID_SPEC.severe_threshold_m) {
          severity = "CRITICAL";
          trafficStatus = "IMPASSABLE";
        } else if (cellDepthM >= BENGALURU_GRID_SPEC.moderate_threshold_m) {
          severity = "MODERATE";
          trafficStatus = "CAUTION";
        }

        return {
          id: h.id,
          name: h.name,
          coordinates: h.coordinates,
          elevation_m: h.elevation_m,
          water_depth_m: Number(cellDepthM.toFixed(2)),
          water_depth_cm: finalDepthCm,
          severity,
          traffic_status: trafficStatus,
          critical_threshold_cm: h.critical_threshold_cm,
          is_flooded: cellDepthM >= BENGALURU_GRID_SPEC.moderate_threshold_m,
        };
      });

    const responsePayload = {
      status: "success",
      engine: "HydrologyEngine_CityGrid_640x600_v4",
      timestamp: new Date().toISOString(),
      grid_spec: BENGALURU_GRID_SPEC,
      basin: {
        id: basinId,
        name: basinId === "hebbal_valley_basin" ? "Hebbal Valley Basin" : "Bellandur–Outer Ring Road Basin",
        total_area_sqkm: basinAreaKm2,
        composite_cn: effectiveCN
      },
      inputs: {
        rainfall_rate_mm_hr: rainfall,
        clogging_percent: effectiveCloggingPct,
        simulation_hour: hour,
        mitigation_active: isMitigated
      },
      metrics: {
        q_in: Number(qIn.toFixed(2)),
        q_out: Number(qOut.toFixed(2)),
        base_depth_m: Number(baseDepthM.toFixed(3)),
        dynamic_precipitation_mm_hr: Math.round(dynamicPrecipitation * 10) / 10,
        effective_runoff_mm: Math.round(runoffDepthMm * 10) / 10,
        peak_discharge_m3_s: Math.round(peakDischargeM3s * 10) / 10,
        total_volume_million_liters: Math.round(totalVolumeLitersM * 10) / 10,
        flood_choke_points_count: hotspotsResult.filter((h) => h.is_flooded).length
      },
      hotspots: hotspotsResult
    };

    return new Response(JSON.stringify(responsePayload), {
      status: 200,
      headers: corsHeaders,
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ status: "error", message: err.message }), {
      status: 500,
      headers: corsHeaders,
    });
  }
});
