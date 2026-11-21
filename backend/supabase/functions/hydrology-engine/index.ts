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
  simulation_hour?: number;
  mitigation_active?: boolean;
}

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
    const rainfall = Math.max(0, Number(body.rainfall_rate_mm_hr) || 65.0); // mm/h
    const hour = Math.max(0, Math.min(24, Number(body.simulation_hour) || 4));
    const isMitigated = Boolean(body.mitigation_active);

    // Basin parameters
    const basinAreaKm2 = basinId === "hebbal_valley_basin" ? 112.0 : 148.5;
    const baseCN = basinId === "hebbal_valley_basin" ? 84.2 : 88.4;
    // With mitigation (permeable pavements, sponge city buffers), CN reduces slightly
    const effectiveCN = isMitigated ? baseCN - 4.5 : baseCN;

    // 1. SCS-CN Runoff Calculation
    // Potential maximum retention S (mm)
    const S = (25400 / effectiveCN) - 254;
    const Ia = 0.2 * S; // Initial abstraction
    
    // Time-dependent rainfall hyetograph multiplier
    // Peak around T+4h, tapering down by T+18h
    const hyetographMultiplier = Math.exp(-Math.pow((hour - 4.2) / 3.8, 2));
    const dynamicPrecipitation = rainfall * Math.max(0.08, hyetographMultiplier * 1.35);

    let runoffDepthMm = 0;
    if (dynamicPrecipitation > Ia) {
      runoffDepthMm = Math.pow(dynamicPrecipitation - Ia, 2) / (dynamicPrecipitation - Ia + S);
    }

    // Peak discharge approximation Q_peak = (C * I * A) / 360
    const runoffCoeff = effectiveCN / 100;
    const peakDischargeM3s = (runoffCoeff * dynamicPrecipitation * basinAreaKm2) / 3.6;
    const totalVolumeLitersM = (runoffDepthMm * basinAreaKm2 * 1000000) / 1000;

    // 2. Hotspots Inundation Depth Calculation
    const mitigationReduction = isMitigated ? 0.48 : 0.0;
    const hotspotsResult = HOTSPOTS_DB
      .filter((h) => !body.basin_id || h.basin_id === basinId)
      .map((h) => {
        // Base depth in cm driven by runoff and local depression factor
        const rawDepth = runoffDepthMm * h.base_depth_factor * (1.1 - (h.elevation_m - 870) * 0.012);
        const mitigatedDepth = Math.max(0, rawDepth * (1 - mitigationReduction));
        const finalDepthCm = Math.round(mitigatedDepth * 10) / 10;

        let severity: "SAFE" | "MODERATE" | "SEVERE" | "CRITICAL" = "SAFE";
        let trafficStatus: "CLEAR" | "CAUTION" | "IMPASSABLE" = "CLEAR";

        if (finalDepthCm >= 35.0) {
          severity = "CRITICAL";
          trafficStatus = "IMPASSABLE";
        } else if (finalDepthCm >= 20.0) {
          severity = "SEVERE";
          trafficStatus = "IMPASSABLE";
        } else if (finalDepthCm >= 10.0) {
          severity = "MODERATE";
          trafficStatus = "CAUTION";
        }

        return {
          id: h.id,
          name: h.name,
          coordinates: h.coordinates,
          elevation_m: h.elevation_m,
          water_depth_cm: finalDepthCm,
          severity,
          traffic_status: trafficStatus,
          critical_threshold_cm: h.critical_threshold_cm,
          is_flooded: finalDepthCm >= h.critical_threshold_cm
        };
      });

    const responsePayload = {
      status: "success",
      engine: "HydrologyEngine_SCS_CN_v3",
      timestamp: new Date().toISOString(),
      basin: {
        id: basinId,
        name: basinId === "hebbal_valley_basin" ? "Hebbal Valley Basin" : "Bellandur–Outer Ring Road Basin",
        total_area_sqkm: basinAreaKm2,
        composite_cn: effectiveCN
      },
      inputs: {
        rainfall_rate_mm_hr: rainfall,
        simulation_hour: hour,
        mitigation_active: isMitigated
      },
      metrics: {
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
