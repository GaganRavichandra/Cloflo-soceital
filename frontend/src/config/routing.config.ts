import type { RiskLevel } from "../components/ui/RiskBadge.tsx";
import type { VehicleKind } from "../components/screens/RouteScreen.tsx";

export interface VehicleRoutingAssumption {
  id: VehicleKind;
  label: string;
  /** Risk level at which this vehicle incurs caution delay */
  cautionLevel: RiskLevel;
  /** Risk level at which segments are heavily penalized / flagged high-risk */
  avoidLevel: RiskLevel;
  /** Speed multiplier relative to nominal car travel time */
  durationMultiplier: number;
  /** Penalty points per sampled cell at Moderate / High / Severe */
  penalties: Record<RiskLevel, number>;
  assumptionNote: string;
}

/**
 * Vehicle clearance & routing thresholds (ASSUMPTIONS, labelled as such in the UI).
 */
export const VEHICLE_ROUTING_CONFIG: Record<VehicleKind, VehicleRoutingAssumption> = {
  two_wheeler: {
    id: "two_wheeler",
    label: "Two-wheeler",
    cautionLevel: "Moderate",
    avoidLevel: "High",
    durationMultiplier: 0.92,
    penalties: { Low: 0, Moderate: 4, High: 22, Severe: 60 },
    assumptionNote: "Assumption: avoids High/Severe waterlogging cells; caution in Moderate (>6 cm).",
  },
  car: {
    id: "car",
    label: "Car",
    cautionLevel: "High",
    avoidLevel: "Severe",
    durationMultiplier: 1.0,
    penalties: { Low: 0, Moderate: 1, High: 14, Severe: 50 },
    assumptionNote: "Assumption: avoids Severe waterlogging cells; caution in High (>15 cm).",
  },
  suv_bus: {
    id: "suv_bus",
    label: "SUV / Bus",
    cautionLevel: "High",
    avoidLevel: "Severe",
    durationMultiplier: 1.08,
    penalties: { Low: 0, Moderate: 0, High: 6, Severe: 32 },
    assumptionNote: "Assumption: higher clearance profile; avoids Severe cells when detour exists.",
  },
  ambulance: {
    id: "ambulance",
    label: "Ambulance",
    cautionLevel: "Severe",
    avoidLevel: "Severe",
    durationMultiplier: 0.85,
    penalties: { Low: 0, Moderate: 0, High: 4, Severe: 28 },
    assumptionNote: "Assumption: priority transit; avoids Severe/confirmed-blocked sections where possible.",
  },
};

export const ROUTE_PRESET_PLACES: Array<{ name: string; coordinates: [number, number] }> = [
  { name: "Silk Board Junction", coordinates: [77.6238, 12.9177] },
  { name: "EcoSpace ORR, Bellandur", coordinates: [77.6848, 12.926] },
  { name: "Marathahalli Bridge", coordinates: [77.7011, 12.9562] },
  { name: "Koramangala Sony World", coordinates: [77.6265, 12.9345] },
  { name: "Indiranagar 100ft Rd", coordinates: [77.6408, 12.9784] },
  { name: "Hebbal Flyover", coordinates: [77.597, 13.0358] },
  { name: "Manyata Tech Park", coordinates: [77.6208, 13.0478] },
  { name: "MG Road / Vidhana Soudha", coordinates: [77.5946, 12.9716] },
  { name: "Rainbow Drive, Sarjapur Rd", coordinates: [77.7025, 12.9114] },
  { name: "Whitefield ITPL", coordinates: [77.731, 12.985] },
];
