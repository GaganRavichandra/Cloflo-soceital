import { BasinHydrologyState } from '../types/hydrology';
import { evaluateInstantaneousState } from '../utils/simulation24h';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

export interface HydrologyParams {
  basinId?: string;
  rainfallRateMmHr?: number;
  cloggingPercent?: number;
  simulationHour?: number;
  mitigationActive?: boolean;
}

export async function fetchHydrologySimulation(
  params: HydrologyParams = {}
): Promise<BasinHydrologyState> {
  const forceLocal = import.meta.env.VITE_USE_LOCAL_SIMULATION === 'true';
  const hour = params.simulationHour ?? 4;
  const rainfall = params.rainfallRateMmHr ?? 120;
  const clogging = params.cloggingPercent ?? 70;
  const isMitigated = params.mitigationActive ?? false;

  if (isSupabaseConfigured && !forceLocal && supabase) {
    try {
      const { data, error } = await supabase.functions.invoke('hydrology-engine', {
        body: {
          basin_id: params.basinId || 'bellandur_orr_basin',
          rainfall_rate_mm_hr: rainfall,
          clogging_percent: clogging,
          simulation_hour: hour,
          mitigation_active: isMitigated,
        },
      });

      if (!error && data && data.status === 'success') {
        return {
          basin_id: data.basin.id,
          name: data.basin.name,
          total_area_sqkm: data.basin.total_area_sqkm,
          composite_cn: data.basin.composite_cn,
          rainfall_rate_mm_hr: data.inputs.rainfall_rate_mm_hr,
          simulation_hour: data.inputs.simulation_hour,
          mitigation_active: data.inputs.mitigation_active,
          effective_runoff_mm: data.metrics.effective_runoff_mm,
          peak_discharge_m3_s: data.metrics.peak_discharge_m3_s,
          total_volume_million_liters: data.metrics.total_volume_million_liters,
          hotspots: data.hotspots,
        };
      }
    } catch {
      // Graceful fallback to client-side engine
    }
  }

  // Deterministic local simulation engine
  return evaluateInstantaneousState(hour, rainfall, isMitigated) as unknown as BasinHydrologyState;
}
