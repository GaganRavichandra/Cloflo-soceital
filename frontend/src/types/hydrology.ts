export type SeverityLevel = 'SAFE' | 'MODERATE' | 'SEVERE' | 'CRITICAL';
export type TrafficPassability = 'CLEAR' | 'CAUTION' | 'IMPASSABLE';

export interface Hotspot {
  id: string;
  name: string;
  locality: string;
  coordinates: [number, number]; // [lon, lat]
  elevation_m: number;
  water_depth_cm: number;
  severity: SeverityLevel;
  traffic_status: TrafficPassability;
  critical_threshold_cm: number;
  historical_peak_depth_cm?: number;
  drainage_link?: string;
  radius_m?: number;
  is_flooded?: boolean;
}

export interface StormwaterDrain {
  id: string;
  name: string;
  hierarchy: 'PRIMARY_VALLEY' | 'SECONDARY_ARTERIAL' | 'TERTIARY_FEEDER';
  length_km: number;
  design_capacity_m3_s: number;
  current_flow_m3_s?: number;
  current_silt_pct: number;
  slope_gradient_pct: number;
  backwater_susceptible: boolean;
  coordinates: [number, number][];
  overflow_risk?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export interface BasinHydrologyState {
  basin_id: string;
  name: string;
  total_area_sqkm: number;
  composite_cn: number;
  rainfall_rate_mm_hr: number;
  simulation_hour: number;
  mitigation_active: boolean;
  effective_runoff_mm: number;
  peak_discharge_m3_s: number;
  total_volume_million_liters: number;
  hotspots: Hotspot[];
  drains?: StormwaterDrain[];
}

export interface SensorTelemetry {
  id: string;
  station_id: string;
  station_name: string;
  coordinates: [number, number];
  water_level_cm: number;
  flow_velocity_m_s: number;
  discharge_m3_s: number;
  battery_pct: number;
  status: 'NORMAL' | 'WARNING' | 'CRITICAL' | 'OFFLINE';
  recorded_at: string;
}
