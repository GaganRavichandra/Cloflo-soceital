import { Hotspot, SeverityLevel, TrafficPassability } from './hydrology';

export type VehicleProfileType =
  | 'STANDARD_CAR'
  | 'SUV_HIGH_CLEARANCE'
  | 'TWO_WHEELER'
  | 'EMERGENCY_VEHICLE';

export interface VehicleProfile {
  id: VehicleProfileType;
  label: string;
  advisoryMaxDepthCm: number;
  cautionThresholdCm: number;
  description: string;
}

export const VEHICLE_PROFILES: Record<VehicleProfileType, VehicleProfile> = {
  STANDARD_CAR: {
    id: 'STANDARD_CAR',
    label: 'Standard Sedan / Hatchback',
    advisoryMaxDepthCm: 30.0,
    cautionThresholdCm: 15.0,
    description: 'Standard road clearance. Hydrolock hazard above 30 cm.',
  },
  SUV_HIGH_CLEARANCE: {
    id: 'SUV_HIGH_CLEARANCE',
    label: 'High-Clearance SUV / 4x4',
    advisoryMaxDepthCm: 45.0,
    cautionThresholdCm: 12.0,
    description: 'Elevated air intake & clearance. Caution advised above 12 cm.',
  },
  TWO_WHEELER: {
    id: 'TWO_WHEELER',
    label: 'Two-Wheeler / Scooter',
    advisoryMaxDepthCm: 12.0,
    cautionThresholdCm: 6.0,
    description: 'High loss-of-traction risk in standing water. Caution above 6 cm.',
  },
  EMERGENCY_VEHICLE: {
    id: 'EMERGENCY_VEHICLE',
    label: 'Emergency Responder / Heavy Rescue',
    advisoryMaxDepthCm: 60.0,
    cautionThresholdCm: 35.0,
    description: 'High chassis heavy rescue vehicle. Bypasses standard caution limits.',
  },
};

export type DataSourceType =
  | 'SIMULATED_GRID'
  | 'CONFIRMED_OBSERVATION'
  | 'HISTORICAL_HOTSPOT'
  | 'UNKNOWN';

export type RoadRestrictionType =
  | 'CONFIRMED_CLOSURE'
  | 'WATERLOGGED_IMPASSABLE'
  | 'ACCESS_RESTRICTED'
  | 'NONE';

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
  dataSource?: DataSourceType;
}

export interface RoadSegmentExposure {
  segmentIndex: number;
  coordinates: [number, number][];
  lengthKm: number;
  maxDepthCm: number;
  meanDepthCm: number;
  passability: TrafficPassability;
  dataSource: DataSourceType;
  restriction: RoadRestrictionType;
  restrictionReason?: string;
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
  mean_water_depth_cm?: number;
  flood_exposed_distance_km?: number;
  flood_exposed_pct?: number;
  unknown_coverage_pct?: number;
  confirmed_closures_count?: number;
  passability: TrafficPassability;
  risk_score: number; // 0 (safe) to 100 (impassable)
  composite_score?: number;
  score_breakdown?: {
    timeScore: number;
    distScore: number;
    floodScore: number;
    uncertaintyScore: number;
  };
  coordinates: [number, number][]; // LineString coords
  segments?: RoadSegmentExposure[];
  elevation_profile: { distance_km: number; elevation_m: number; water_depth_cm: number }[];
  hazard_points: HazardPoint[];
  summary: string;
  recommendation_reason?: string;
  has_confirmed_closure?: boolean;
}

export interface RouteAssessmentResult {
  origin: RouteWaypoint;
  destination: RouteWaypoint;
  primary_route: RouteOption;
  safe_alternate_route: RouteOption;
  candidate_routes?: RouteOption[];
  recommended_route_id: string | null;
  has_safe_route: boolean;
  flood_avoidance_advisory: string;
  evaluation_timestamp?: string;
  vehicle_profile?: VehicleProfile;
  simulation_provenance?: {
    rainfall_mm_hr: number;
    clogging_pct: number;
    source: 'SCS_CN_GRID_SIMULATION' | 'LOCAL_CACHE' | 'CITY_GRID_MODEL';
    active_closures_count: number;
    rainfall_source?: string;
    routing_source?: string;
    terrain_source?: string;
  };
}
