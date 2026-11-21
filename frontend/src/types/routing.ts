import { Hotspot, SeverityLevel, TrafficPassability } from './hydrology';

export interface RouteWaypoint {
  name: string;
  coordinates: [number, number]; // [lon, lat]
}

export interface HazardPoint {
  hotspot: Hotspot;
  distance_from_origin_km: number;
  water_depth_cm: number;
  hazard_level: SeverityLevel;
  recommendation: string;
}

export interface RouteOption {
  id: string;
  name: string;
  is_flood_safe: boolean;
  distance_km: number;
  duration_mins: number;
  elevation_gain_m: number;
  elevation_min_m: number;
  elevation_max_m: number;
  max_water_depth_cm: number;
  passability: TrafficPassability;
  risk_score: number; // 0 (safe) to 100 (impassable)
  coordinates: [number, number][]; // LineString coords
  elevation_profile: { distance_km: number; elevation_m: number; water_depth_cm: number }[];
  hazard_points: HazardPoint[];
  summary: string;
}

export interface RouteAssessmentResult {
  origin: RouteWaypoint;
  destination: RouteWaypoint;
  primary_route: RouteOption;
  safe_alternate_route: RouteOption;
  recommended_route_id: string;
  flood_avoidance_advisory: string;
}
