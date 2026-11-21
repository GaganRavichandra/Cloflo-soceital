import { RouteOption, RouteAssessmentResult, VehicleProfile } from '../types/routing';
import { Hotspot } from '../types/hydrology';
import { AwarenessAlert } from '../types/board';
import { assessRouteOptions, RouteAssessmentOptions } from './routeAssessment';

export interface RerouteTriggerReason {
  type:
    | 'FLOOD_DEPTH_INCREASE'
    | 'CONFIRMED_ROAD_CLOSURE'
    | 'VEHICLE_RESTRICTION_TRIGGER'
    | 'SIMULATION_UPDATE'
    | 'MANUAL_REEVALUATION';
  description: string;
  affectedHotspots?: string[];
  affectedClosures?: string[];
}

export interface DynamicRerouteState {
  version: number;
  lastEvaluationTimestamp: number;
  activeRouteId: string | null;
  activeAssessment: RouteAssessmentResult | null;
  pendingTrigger: RerouteTriggerReason | null;
  isEvaluating: boolean;
  cooldownMs: number;
  hysteresisThresholdPct: number;
}

export class DynamicRerouteManager {
  private version: number = 0;
  private lastEvaluationTimestamp: number = 0;
  private activeRouteId: string | null = null;
  private activeAssessment: RouteAssessmentResult | null = null;
  private cooldownMs: number = 3000; // 3 second cooldown to avoid route flapping
  private hysteresisThresholdPct: number = 15; // 15% improvement required to reroute unless active is impassable
  private activeRequestId: number = 0;

  constructor(cooldownMs = 3000, hysteresisThresholdPct = 15) {
    this.cooldownMs = cooldownMs;
    this.hysteresisThresholdPct = hysteresisThresholdPct;
  }

  /**
   * Evaluates whether changing flood conditions or newly confirmed road closures
   * warrant a dynamic reroute of the currently active route.
   */
  shouldTriggerReroute(
    newHotspots: Hotspot[],
    newAlerts: AwarenessAlert[],
    newDepthGrid: Float32Array | null,
    vehicleProfile: VehicleProfile
  ): { shouldReroute: boolean; reason: RerouteTriggerReason | null } {
    if (!this.activeAssessment || !this.activeRouteId) {
      return { shouldReroute: true, reason: { type: 'MANUAL_REEVALUATION', description: 'Initial route calculation' } };
    }

    const now = Date.now();
    if (now - this.lastEvaluationTimestamp < this.cooldownMs) {
      return { shouldReroute: false, reason: null }; // Suppressed by cooldown
    }

    const currentRoute =
      this.activeAssessment.primary_route.id === this.activeRouteId
        ? this.activeAssessment.primary_route
        : this.activeAssessment.safe_alternate_route.id === this.activeRouteId
        ? this.activeAssessment.safe_alternate_route
        : (this.activeAssessment.candidate_routes || []).find((r) => r.id === this.activeRouteId) ||
          this.activeAssessment.primary_route;

    // 1. Check for newly confirmed road closures affecting the active route
    for (const alert of newAlerts) {
      if (alert.status === 'ACTIVE') {
        const isClosed =
          alert.water_depth_cm >= 30 ||
          alert.is_stranded ||
          alert.title.toLowerCase().includes('blocked') ||
          alert.title.toLowerCase().includes('closed');

        if (isClosed) {
          // Check if alert lies within buffer of active route
          const intersectsActive = currentRoute.coordinates.some((coord) => {
            const dLon = coord[0] - alert.coordinates[0];
            const dLat = coord[1] - alert.coordinates[1];
            return dLon * dLon + dLat * dLat < 0.003 * 0.003; // ~300m
          });

          if (intersectsActive && !currentRoute.has_confirmed_closure) {
            return {
              shouldReroute: true,
              reason: {
                type: 'CONFIRMED_ROAD_CLOSURE',
                description: `Confirmed Road Closure detected along active corridor: ${alert.title}`,
                affectedClosures: [alert.id],
              },
            };
          }
        }
      }
    }

    // 2. Check for significant water depth increase on active path (>10 cm increase)
    for (const hotspot of newHotspots) {
      if (hotspot.water_depth_cm >= 15) {
        const matchingHazard = currentRoute.hazard_points.find((h) => h.hotspot.id === hotspot.id);
        const previousDepth = matchingHazard ? matchingHazard.water_depth_cm : 0;
        const depthIncrease = hotspot.water_depth_cm - previousDepth;

        if (depthIncrease >= 10 || (previousDepth < 30 && hotspot.water_depth_cm >= 30)) {
          return {
            shouldReroute: true,
            reason: {
              type: 'FLOOD_DEPTH_INCREASE',
              description: `Critical water depth increase (+${Math.round(depthIncrease)} cm) at ${hotspot.name}`,
              affectedHotspots: [hotspot.id],
            },
          };
        }
      }
    }

    // 3. Check if active route exceeds vehicle clearance
    if (currentRoute.max_water_depth_cm >= vehicleProfile.advisoryMaxDepthCm && currentRoute.passability !== 'IMPASSABLE') {
      return {
        shouldReroute: true,
        reason: {
          type: 'VEHICLE_RESTRICTION_TRIGGER',
          description: `Water depth exceeds advisory limit for selected vehicle (${vehicleProfile.label})`,
        },
      };
    }

    return { shouldReroute: false, reason: null };
  }

  /**
   * Executes dynamic rerouting with hysteresis and returns the new assessment result.
   */
  async executeReroute(
    origin: RouteAssessmentResult['origin'],
    destination: RouteAssessmentResult['destination'],
    hotspots: Hotspot[],
    options: RouteAssessmentOptions = {}
  ): Promise<{
    assessment: RouteAssessmentResult;
    hasSwitchedRoute: boolean;
    switchedReason: string | null;
    version: number;
  }> {
    const requestId = ++this.activeRequestId;
    this.version++;
    this.lastEvaluationTimestamp = Date.now();

    const assessment = assessRouteOptions(origin, destination, hotspots, options);

    let hasSwitchedRoute = false;
    let switchedReason: string | null = null;

    if (!this.activeRouteId) {
      this.activeRouteId = assessment.recommended_route_id;
      this.activeAssessment = assessment;
      return {
        assessment,
        hasSwitchedRoute: false,
        switchedReason: null,
        version: this.version,
      };
    }

    // Apply Hysteresis:
    // Only switch the recommended route away from the user's active route if:
    // a) Active route is newly IMPASSABLE or CLOSED
    // b) The alternative route has >= hysteresisThresholdPct (15%) lower composite score
    const currentActive =
      this.activeRouteId === assessment.primary_route.id
        ? assessment.primary_route
        : assessment.safe_alternate_route;

    const recommended =
      assessment.recommended_route_id === assessment.primary_route.id
        ? assessment.primary_route
        : assessment.safe_alternate_route;

    if (currentActive && currentActive.passability === 'IMPASSABLE') {
      hasSwitchedRoute = true;
      switchedReason = `Active corridor became impassable (${currentActive.max_water_depth_cm} cm). Diverting to ${recommended.name}.`;
      this.activeRouteId = assessment.recommended_route_id;
    } else if (
      currentActive &&
      recommended &&
      recommended.id !== currentActive.id &&
      currentActive.composite_score &&
      recommended.composite_score
    ) {
      const scoreDiff = currentActive.composite_score - recommended.composite_score;
      const pctImprovement = (scoreDiff / currentActive.composite_score) * 100;

      if (pctImprovement >= this.hysteresisThresholdPct) {
        hasSwitchedRoute = true;
        switchedReason = `Alternative corridor offers ${Math.round(pctImprovement)}% lower flood exposure. Rerouting recommended.`;
        this.activeRouteId = assessment.recommended_route_id;
      }
    }

    this.activeAssessment = assessment;
    return {
      assessment,
      hasSwitchedRoute,
      switchedReason,
      version: this.version,
    };
  }

  getActiveRouteId(): string | null {
    return this.activeRouteId;
  }

  setActiveRouteId(routeId: string | null) {
    this.activeRouteId = routeId;
  }

  getVersion(): number {
    return this.version;
  }

  reset() {
    this.version = 0;
    this.lastEvaluationTimestamp = 0;
    this.activeRouteId = null;
    this.activeAssessment = null;
    this.activeRequestId = 0;
  }
}
