import {
  haversineMeters,
  lookupRiskAtCoord,
  type ConfirmedReportSignal,
  type HotspotItem,
  type RiskGridData,
} from "./riskEngine.ts";
import { classifyRainfallIntensity } from "../services/liveRainfall.js";
import type { RiskLevel } from "../components/ui/RiskBadge.tsx";
import type { EvaluatedRouteOption, RouteStep } from "./routeRiskEngine.ts";

export type RainfallDataSource = "live" | "forecast" | "simulated" | "unavailable";

export interface RouteWeatherStatus {
  source: RainfallDataSource;
  asOfTime: string;
  userMmHr: number | null;
  routePeakMmHr: number | null;
  forecastHourly: Array<{ timeIso: string; mmHr: number; precipProbPct?: number | null }>;
  forecastPeakMmHr: number | null;
  classification: {
    tier: "dry" | "light" | "moderate" | "heavy" | "very_heavy" | "unavailable";
    label: string;
    isRaining: boolean;
  };
  available: boolean;
}

export interface NavigationProgress {
  traveledDistanceM: number;
  remainingDistanceM: number;
  remainingDurationMin: number;
  etaText: string;
  offRouteDistanceM: number;
  isOffRoute: boolean;
  isWrongWay: boolean;
  wrongWayAngleDeg: number;
  hasArrived: boolean;
  currentStepIndex: number;
  distanceToNextTurnM: number;
  currentStep: RouteStep | null;
  nextStep: RouteStep | null;
  snappedCoord: [number, number];
}

export interface UpcomingRouteWarning {
  key: string;
  category: "confirmed_closure" | "confirmed_hazard" | "predictive_risk" | "rain";
  severity: RiskLevel;
  headline: string;
  detail: string;
  distanceAheadM: number;
  estimatedArrivalMin: number;
  predictedMmHr?: number;
  coordinates?: [number, number];
}

export type DynamicIslandMode = "normal" | "rain" | "predictive_risk" | "confirmed_hazard";

export interface DynamicIslandState {
  mode: DynamicIslandMode;
  alertKey: string;
  title: string;
  subtitle: string;
  badgeText?: string;
  accentColor: "neutral" | "cyan" | "amber" | "orange" | "red";
  maneuverType?: string;
  maneuverModifier?: string;
  distanceText: string;
  weatherSourceLabel?: string;
  weatherUnavailableNotice?: string;
  disclaimer?: string;
  upcomingStep?: RouteStep | null;
}

export interface DynamicRerouteSuggestion {
  fingerprint: string;
  candidate: EvaluatedRouteOption;
  headline: string;
  reason: string;
  timeDeltaMin: number;
  distanceDeltaKm: number;
  exposureDropPct: number;
  isUrgentClosure: boolean;
}

const OFF_ROUTE_THRESHOLD_M = 65;

export interface NavigationPose {
  /** Coordinate to draw puck (route-snapped within 30 m, raw GPS otherwise) */
  displayCoord: [number, number];
  /** True directional heading in degrees [0, 360) */
  bearing: number;
  /** Where the bearing came from */
  headingSource: "gps" | "movement" | "compass" | "route";
  /** Whether the puck is snapped onto the active route centerline */
  isSnapped: boolean;
}

export function computeBearingDeg(a: [number, number], b: [number, number]): number {
  const lat1 = (a[1] * Math.PI) / 180;
  const lat2 = (b[1] * Math.PI) / 180;
  const dLng = ((b[0] - a[0]) * Math.PI) / 180;
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

function normalizeBearing(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function lookAheadRouteBearing(
  coords: [number, number][],
  traveledDistanceM: number,
  lookAheadM = 32,
): number | null {
  if (!coords || coords.length < 2) return null;
  const sampleAt = (targetM: number): [number, number] => {
    let cum = 0;
    for (let i = 0; i < coords.length - 1; i++) {
      const segM = haversineMeters(coords[i][0], coords[i][1], coords[i + 1][0], coords[i + 1][1]);
      if (cum + segM >= targetM || i === coords.length - 2) {
        const t = segM > 0.5 ? Math.max(0, Math.min(1, (targetM - cum) / segM)) : 0;
        return [
          coords[i][0] + (coords[i + 1][0] - coords[i][0]) * t,
          coords[i][1] + (coords[i + 1][1] - coords[i][1]) * t,
        ];
      }
      cum += segM;
    }
    return coords[coords.length - 1];
  };
  const p0 = sampleAt(Math.max(0, traveledDistanceM));
  const p1 = sampleAt(Math.max(0, traveledDistanceM) + lookAheadM);
  if (haversineMeters(p0[0], p0[1], p1[0], p1[1]) < 2) return null;
  return computeBearingDeg(p0, p1);
}

/**
 * Resolves a Google Maps-grade snapped puck coordinate and directional heading.
 * Priority: GPS hardware heading (when moving) -> movement displacement -> device compass -> route ahead.
 */
export function resolveNavigationPose(params: {
  rawGpsCoord: [number, number] | null;
  previousRawCoord?: [number, number] | null;
  gpsHeading?: number | null;
  gpsSpeedMs?: number | null;
  compassHeading?: number | null;
  route: EvaluatedRouteOption;
  progress: NavigationProgress;
}): NavigationPose {
  const {
    rawGpsCoord,
    previousRawCoord = null,
    gpsHeading = null,
    gpsSpeedMs = null,
    compassHeading = null,
    route,
    progress,
  } = params;

  const isSnapped = Boolean(rawGpsCoord && progress.offRouteDistanceM <= 30);
  const displayCoord: [number, number] = rawGpsCoord
    ? isSnapped
      ? progress.snappedCoord
      : rawGpsCoord
    : progress.snappedCoord;

  // 1. GPS hardware heading when actually moving (>= ~0.8 m/s)
  if (
    typeof gpsHeading === "number" &&
    Number.isFinite(gpsHeading) &&
    (gpsSpeedMs === null || gpsSpeedMs >= 0.8)
  ) {
    return {
      displayCoord,
      bearing: normalizeBearing(gpsHeading),
      headingSource: "gps",
      isSnapped,
    };
  }

  // 2. Movement displacement heading between consecutive raw fixes (>= 4 m)
  if (
    rawGpsCoord &&
    previousRawCoord &&
    haversineMeters(previousRawCoord[0], previousRawCoord[1], rawGpsCoord[0], rawGpsCoord[1]) >= 4
  ) {
    return {
      displayCoord,
      bearing: computeBearingDeg(previousRawCoord, rawGpsCoord),
      headingSource: "movement",
      isSnapped,
    };
  }

  // 3. Device compass heading when stationary (if available & not snapped away from user direction)
  if (typeof compassHeading === "number" && Number.isFinite(compassHeading)) {
    return {
      displayCoord,
      bearing: normalizeBearing(compassHeading),
      headingSource: "compass",
      isSnapped,
    };
  }

  // 4. Route-ahead bearing so camera & arrow align cleanly with upcoming directions
  const routeBearing = lookAheadRouteBearing(route.coordinates, progress.traveledDistanceM, 32);
  return {
    displayCoord,
    bearing: routeBearing ?? 0,
    headingSource: "route",
    isSnapped,
  };
}

export function formatNavDistance(meters: number): string {
  const m = Math.max(0, Number(meters) || 0);
  if (m < 1000) {
    const rounded = m < 50 ? Math.round(m) : Math.round(m / 10) * 10;
    return `${rounded} m`;
  }
  return `${(m / 1000).toFixed(1)} km`;
}

export function formatEtaTime(remainingMinutes: number, nowMs = Date.now()): string {
  const arrivalMs = nowMs + Math.max(1, remainingMinutes) * 60 * 1000;
  try {
    return new Date(arrivalMs).toLocaleTimeString("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  } catch {
    return new Date(arrivalMs).toISOString().slice(11, 16);
  }
}

function projectCoordOnSegment(
  pt: [number, number],
  a: [number, number],
  b: [number, number],
): { proj: [number, number]; t: number; distM: number } {
  const cosLat = Math.cos((a[1] * Math.PI) / 180);
  const ax = a[0] * cosLat;
  const ay = a[1];
  const bx = b[0] * cosLat;
  const by = b[1];
  const px = pt[0] * cosLat;
  const py = pt[1];
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  const t = lenSq > 1e-12 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq)) : 0;
  const proj: [number, number] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const distM = haversineMeters(pt[0], pt[1], proj[0], proj[1]);
  return { proj, t, distM };
}

export function evaluateNavigationProgress(
  userCoords: [number, number] | null,
  route: EvaluatedRouteOption,
  nowMs = Date.now(),
  motion?: {
    travelHeadingDeg?: number | null;
    previousMaxTraveledM?: number;
  },
): NavigationProgress {
  const coords = route.coordinates;
  if (!coords || coords.length < 2) {
    return {
      traveledDistanceM: 0,
      remainingDistanceM: Math.round(route.distanceKm * 1000),
      remainingDurationMin: route.durationMin,
      etaText: formatEtaTime(route.durationMin, nowMs),
      offRouteDistanceM: 0,
      isOffRoute: false,
      isWrongWay: false,
      wrongWayAngleDeg: 0,
      hasArrived: false,
      currentStepIndex: 0,
      distanceToNextTurnM: 0,
      currentStep: route.steps[0] || null,
      nextStep: route.steps[1] || null,
      snappedCoord: coords[0] || [77.5946, 12.9716],
    };
  }

  let totalRouteM = 0;
  const segLengths: number[] = [];
  for (let i = 0; i < coords.length - 1; i++) {
    const segM = haversineMeters(coords[i][0], coords[i][1], coords[i + 1][0], coords[i + 1][1]);
    segLengths.push(segM);
    totalRouteM += segM;
  }
  totalRouteM = Math.max(100, totalRouteM);

  const probe = userCoords || coords[0];
  let bestDistM = Infinity;
  let bestTraveledM = 0;
  let bestSnapped = coords[0];
  let cumM = 0;

  for (let i = 0; i < coords.length - 1; i++) {
    const { proj, t, distM } = projectCoordOnSegment(probe, coords[i], coords[i + 1]);
    if (distM < bestDistM) {
      bestDistM = distM;
      bestTraveledM = cumM + segLengths[i] * t;
      bestSnapped = proj;
    }
    cumM += segLengths[i];
  }

  const remainingDistanceM = Math.max(0, Math.round(totalRouteM - bestTraveledM));
  const fractionRem = remainingDistanceM / totalRouteM;
  const remainingDurationMin =
    remainingDistanceM <= 45 ? 0 : Math.max(1, Math.round(route.durationMin * fractionRem));
  const hasArrived = Boolean(userCoords && remainingDistanceM <= 45);
  const offRouteDistanceM = userCoords ? Math.round(bestDistM) : 0;
  const isOffRoute = Boolean(userCoords && offRouteDistanceM > OFF_ROUTE_THRESHOLD_M && !hasArrived);

  // Wrong-way detection: opposite heading (>= 120 deg vs route ahead) OR moving backward >= 25 m
  let wrongWayAngleDeg = 0;
  let isOppositeHeading = false;
  const forwardBearing = lookAheadRouteBearing(coords, bestTraveledM, 30);
  if (
    userCoords &&
    !hasArrived &&
    forwardBearing !== null &&
    typeof motion?.travelHeadingDeg === "number" &&
    Number.isFinite(motion.travelHeadingDeg)
  ) {
    let diff = Math.abs(normalizeBearing(motion.travelHeadingDeg) - forwardBearing);
    if (diff > 180) diff = 360 - diff;
    wrongWayAngleDeg = Math.round(diff);
    isOppositeHeading = diff >= 120;
  }
  const movedBackward =
    Boolean(userCoords) &&
    !hasArrived &&
    typeof motion?.previousMaxTraveledM === "number" &&
    motion.previousMaxTraveledM - bestTraveledM >= 25;
  const isWrongWay = Boolean(!hasArrived && (isOppositeHeading || movedBackward));

  // Locate current turn step cleanly along cumulative route steps
  const steps = route.steps || [];
  let currentStepIndex = 0;
  let distanceToNextTurnM = steps[0]?.distanceM ?? remainingDistanceM;

  if (steps.length > 0) {
    let stepCumEnd = 0;
    for (let i = 0; i < steps.length; i++) {
      stepCumEnd += Math.max(0, steps[i].distanceM);
      if (bestTraveledM <= stepCumEnd || i === steps.length - 1) {
        currentStepIndex = i;
        distanceToNextTurnM = Math.max(0, Math.round(stepCumEnd - bestTraveledM));
        break;
      }
    }
    if (hasArrived) {
      currentStepIndex = steps.length - 1;
      distanceToNextTurnM = 0;
    }
  }

  return {
    traveledDistanceM: Math.round(bestTraveledM),
    remainingDistanceM,
    remainingDurationMin,
    etaText: formatEtaTime(remainingDurationMin, nowMs),
    offRouteDistanceM,
    isOffRoute,
    isWrongWay,
    wrongWayAngleDeg,
    hasArrived,
    currentStepIndex,
    distanceToNextTurnM,
    currentStep: steps[currentStepIndex] || null,
    nextStep: steps[currentStepIndex + 1] || null,
    snappedCoord: bestSnapped,
  };
}

export function assessUpcomingRouteHazards(params: {
  route: EvaluatedRouteOption;
  traveledDistanceM: number;
  weather: RouteWeatherStatus;
  overrideMmHr?: number | null;
  grid: RiskGridData | null;
  hotspots: HotspotItem[];
  confirmedReports: ConfirmedReportSignal[];
}): UpcomingRouteWarning[] {
  const { route, traveledDistanceM, weather, overrideMmHr, grid, hotspots, confirmedReports } = params;
  const coords = route.coordinates;
  if (!coords || coords.length < 2) return [];

  const totalDistKm = Math.max(0.5, route.distanceKm);
  const avgSpeedMPerMin = (totalDistKm * 1000) / Math.max(1, route.durationMin);
  const warnings: UpcomingRouteWarning[] = [];
  const seenKeys = new Set<string>();

  const pushUnique = (w: UpcomingRouteWarning) => {
    if (seenKeys.has(w.key)) return;
    seenKeys.add(w.key);
    warnings.push(w);
  };

  let cumM = 0;
  for (let i = 0; i < coords.length - 1; i++) {
    const [ax, ay] = coords[i];
    const [bx, by] = coords[i + 1];
    const segM = haversineMeters(ax, ay, bx, by);
    const subSteps = Math.max(1, Math.min(10, Math.ceil(segM / 200)));

    for (let s = i === 0 ? 0 : 1; s <= subSteps; s++) {
      const sampleDistM = cumM + segM * (s / subSteps);
      const aheadM = sampleDistM - traveledDistanceM;
      if (aheadM < 50 || aheadM > 6000) continue;

      const lng = ax + (bx - ax) * (s / subSteps);
      const lat = ay + (by - ay) * (s / subSteps);
      const etaMin = Math.max(1, Math.round(aheadM / Math.max(120, avgSpeedMPerMin)));
      const hourSlot = Math.min(2, Math.floor(etaMin / 60));

      let arrivalMmHr: number | null = null;
      if (overrideMmHr != null) {
        arrivalMmHr = Math.max(0, overrideMmHr);
      } else if (weather.forecastHourly[hourSlot]) {
        const forecastSlotMm = Number(weather.forecastHourly[hourSlot].mmHr) || 0;
        const liveVal = weather.userMmHr ?? weather.routePeakMmHr ?? 0;
        arrivalMmHr = etaMin <= 35 ? Math.max(liveVal, forecastSlotMm) : forecastSlotMm;
      } else if (weather.available) {
        arrivalMmHr = weather.routePeakMmHr ?? weather.userMmHr ?? 0;
      }

      // 1. Confirmed citizen reports / closures ahead
      const rep = confirmedReports.find(
        (r) => r.confirmed && haversineMeters(lng, lat, r.lng, r.lat) <= 250,
      );
      if (rep) {
        const isClosure = Boolean(rep.vehicleStuck || rep.depthBucket === "gt_30");
        pushUnique({
          key: `report-${rep.id}`,
          category: isClosure ? "confirmed_closure" : "confirmed_hazard",
          severity: isClosure ? "Severe" : "High",
          headline: isClosure
            ? "Road closure confirmed."
            : rep.type === "blocked_drain"
              ? `Blocked drain reported — ${formatNavDistance(aheadM)} ahead.`
              : `Waterlogging reported — ${formatNavDistance(aheadM)} ahead.`,
          detail: isClosure
            ? `Confirmed obstruction or deep water (>30 cm) ${formatNavDistance(aheadM)} ahead (~${etaMin} min).`
            : `Confirmed community report ${formatNavDistance(aheadM)} ahead (~${etaMin} min).`,
          distanceAheadM: Math.round(aheadM),
          estimatedArrivalMin: etaMin,
          coordinates: [rep.lng, rep.lat],
        });
        continue;
      }

      // 2. Predictive flood risk along upcoming segment using arrival rain + terrain + drains + hotspots
      const evalMm = arrivalMmHr ?? 0;
      if (evalMm > 0 && grid) {
        const { level } = lookupRiskAtCoord(grid, lng, lat, evalMm, []);
        if (level === "Severe" || level === "High") {
          const hs = hotspots.find((h) => haversineMeters(lng, lat, h.lng, h.lat) <= 300);
          const spotTag = hs ? hs.id : `${Math.round(lng * 200)}_${Math.round(lat * 200)}`;
          const rainClass = classifyRainfallIntensity(evalMm);
          pushUnique({
            key: `pred-${spotTag}`,
            category: "predictive_risk",
            severity: level,
            headline: `Waterlogging risk ahead — ${formatNavDistance(aheadM)}.`,
            detail: `${hs ? `${hs.name}: ` : ""}${level} predicted waterlogging (~${etaMin} min ETA) combining terrain, drains, and ${rainClass.label.toLowerCase()} rainfall (${evalMm.toFixed(1)} mm/hr). Forecast estimate, not guaranteed.`,
            distanceAheadM: Math.round(aheadM),
            estimatedArrivalMin: etaMin,
            predictedMmHr: evalMm,
            coordinates: [lng, lat],
          });
        }
      }
    }
    cumM += segM;
  }

  // 3. Heavy rain forecast ahead even if corridor terrain wasn't flagged Severe/High
  if (
    warnings.every((w) => w.category !== "predictive_risk") &&
    overrideMmHr == null &&
    weather.forecastPeakMmHr !== null &&
    weather.forecastPeakMmHr >= 35.5 &&
    (weather.userMmHr === null || weather.userMmHr < 35.5)
  ) {
    const heavyClass = classifyRainfallIntensity(weather.forecastPeakMmHr);
    pushUnique({
      key: `heavy-rain-forecast-${Math.round(weather.forecastPeakMmHr)}`,
      category: "predictive_risk",
      severity: "High",
      headline: "Heavy rain expected ahead.",
      detail: `Model forecast peaks at ${weather.forecastPeakMmHr.toFixed(1)} mm/hr (${heavyClass.label}) along your arrival window.`,
      distanceAheadM: Math.min(2000, Math.round((totalDistKm * 1000) / 2)),
      estimatedArrivalMin: Math.max(5, Math.round(route.durationMin / 2)),
      predictedMmHr: weather.forecastPeakMmHr,
    });
  }

  warnings.sort((a, b) => a.distanceAheadM - b.distanceAheadM);
  return warnings;
}

export function selectDynamicIslandState(params: {
  progress: NavigationProgress;
  weather: RouteWeatherStatus;
  warnings: UpcomingRouteWarning[];
}): DynamicIslandState {
  const { progress, weather, warnings } = params;
  const sourceLabel =
    weather.source === "live"
      ? `Live · ${weather.asOfTime}`
      : weather.source === "forecast"
        ? `Forecast (model) · ${weather.asOfTime}`
        : weather.source === "simulated"
          ? "Simulated (What-if)"
          : "Weather unavailable";

  const unavailableNotice =
    weather.source === "unavailable"
      ? "Live rainfall unavailable — missing weather is not treated as zero risk."
      : undefined;

  const currentStep = progress.currentStep;
  const nextStep = progress.nextStep;
  const turnText = progress.hasArrived
    ? "Arrived at destination"
    : currentStep?.instruction || "Continue on route";
  const turnDistText = progress.hasArrived ? "0 m" : formatNavDistance(progress.distanceToNextTurnM);

  if (progress.isWrongWay) {
    return {
      mode: "predictive_risk",
      alertKey: "wrong-way-reroute",
      title: "Wrong way — make a U-turn when safe",
      subtitle: "Heading away from route direction; recalculating forward path.",
      badgeText: "Rerouting",
      accentColor: "orange",
      maneuverType: "turn",
      maneuverModifier: "uturn",
      distanceText: formatNavDistance(progress.offRouteDistanceM),
      weatherSourceLabel: sourceLabel,
      weatherUnavailableNotice: unavailableNotice,
      disclaimer: "Always obey local road signs and traffic rules.",
      upcomingStep: nextStep,
    };
  }

  const confirmedClosure = warnings.find((w) => w.category === "confirmed_closure");
  if (confirmedClosure) {
    return {
      mode: "confirmed_hazard",
      alertKey: confirmedClosure.key,
      title: confirmedClosure.headline,
      subtitle: confirmedClosure.detail,
      badgeText: "Confirmed",
      accentColor: "red",
      maneuverType: currentStep?.maneuverType,
      maneuverModifier: currentStep?.maneuverModifier,
      distanceText: formatNavDistance(confirmedClosure.distanceAheadM),
      weatherSourceLabel: sourceLabel,
      weatherUnavailableNotice: unavailableNotice,
      disclaimer: "Verified community signal · Exercise local caution.",
      upcomingStep: nextStep,
    };
  }

  const confirmedHazard = warnings.find((w) => w.category === "confirmed_hazard");
  if (confirmedHazard) {
    return {
      mode: "confirmed_hazard",
      alertKey: confirmedHazard.key,
      title: confirmedHazard.headline,
      subtitle: confirmedHazard.detail,
      badgeText: "Confirmed",
      accentColor: "red",
      maneuverType: currentStep?.maneuverType,
      maneuverModifier: currentStep?.maneuverModifier,
      distanceText: formatNavDistance(confirmedHazard.distanceAheadM),
      weatherSourceLabel: sourceLabel,
      weatherUnavailableNotice: unavailableNotice,
      disclaimer: "Confirmed report (2+ devices) · Verify locally.",
      upcomingStep: nextStep,
    };
  }

  const predictive = warnings.find((w) => w.category === "predictive_risk");
  if (predictive) {
    return {
      mode: "predictive_risk",
      alertKey: predictive.key,
      title: predictive.headline,
      subtitle: predictive.detail,
      badgeText: "Predicted risk",
      accentColor: predictive.severity === "Severe" ? "orange" : "amber",
      maneuverType: currentStep?.maneuverType,
      maneuverModifier: currentStep?.maneuverModifier,
      distanceText: formatNavDistance(predictive.distanceAheadM),
      weatherSourceLabel: sourceLabel,
      weatherUnavailableNotice: unavailableNotice,
      disclaimer: "Estimated risk (terrain + drains + forecast), not a guarantee.",
      upcomingStep: nextStep,
    };
  }

  if (weather.available && weather.classification.isRaining && weather.routePeakMmHr !== null) {
    return {
      mode: "rain",
      alertKey: `rain-${weather.classification.tier}-${Math.round(weather.routePeakMmHr)}`,
      title: `${weather.classification.label} rain · ${weather.routePeakMmHr.toFixed(1)} mm/hr`,
      subtitle: `${turnText} in ${turnDistText}`,
      badgeText: weather.classification.label,
      accentColor: "cyan",
      maneuverType: currentStep?.maneuverType,
      maneuverModifier: currentStep?.maneuverModifier,
      distanceText: turnDistText,
      weatherSourceLabel: sourceLabel,
      disclaimer: `Next turn: ${turnText} (${turnDistText}).`,
      upcomingStep: nextStep,
    };
  }

  return {
    mode: "normal",
    alertKey: `nav-${progress.currentStepIndex}-${progress.hasArrived ? "done" : "go"}`,
    title: turnText,
    subtitle: unavailableNotice || `Next: ${nextStep?.instruction || "Destination ahead"}`,
    accentColor: "neutral",
    maneuverType: currentStep?.maneuverType,
    maneuverModifier: currentStep?.maneuverModifier,
    distanceText: turnDistText,
    weatherSourceLabel: sourceLabel,
    weatherUnavailableNotice: unavailableNotice,
    upcomingStep: nextStep,
  };
}

export function evaluateDynamicRerouteSuggestion(params: {
  activeRoute: EvaluatedRouteOption;
  candidates: EvaluatedRouteOption[];
  dismissedFingerprint?: string | null;
}): DynamicRerouteSuggestion | null {
  const { activeRoute, candidates, dismissedFingerprint } = params;
  if (!candidates.length) return null;

  const currentEvaluated =
    candidates.find((c) => c.id === activeRoute.id) || activeRoute;

  const hasConfirmedClosure = (r: EvaluatedRouteOption) =>
    (r.hazards || []).some((h) => Boolean(h.confirmedClosure));

  const candidatePool = candidates.filter(
    (c) => c.id !== currentEvaluated.id && !hasConfirmedClosure(c),
  );
  const alt =
    candidatePool.find(
      (c) => c.passable && (c.riskPenalty < currentEvaluated.riskPenalty || !currentEvaluated.passable),
    ) ||
    candidatePool.find((c) => c.riskPenalty < currentEvaluated.riskPenalty || !currentEvaluated.passable);
  if (!alt) return null;

  const LEVEL_SCORE: Record<RiskLevel, number> = { Low: 0, Moderate: 1, High: 2, Severe: 3 };
  const activeImpassable = !currentEvaluated.passable || hasConfirmedClosure(currentEvaluated);
  const exposureDrop = Math.max(0, currentEvaluated.floodExposurePct - alt.floodExposurePct);
  const tierDrop = LEVEL_SCORE[currentEvaluated.riskLevel] > LEVEL_SCORE[alt.riskLevel];
  const penaltyImproveRatio =
    currentEvaluated.riskPenalty > 0
      ? (currentEvaluated.riskPenalty - alt.riskPenalty) / currentEvaluated.riskPenalty
      : 0;
  const timeDeltaMin = alt.durationMin - currentEvaluated.durationMin;
  const distanceDeltaKm = Number((alt.distanceKm - currentEvaluated.distanceKm).toFixed(1));

  const worthwhile =
    activeImpassable ||
    (penaltyImproveRatio >= 0.25 &&
      (exposureDrop >= 3 || tierDrop || currentEvaluated.zonesCrossed > alt.zonesCrossed) &&
      timeDeltaMin <= 25);

  if (!worthwhile) return null;

  const fingerprint = `${currentEvaluated.id}->${alt.id}:${alt.riskPenalty}:${currentEvaluated.riskPenalty}:${activeImpassable ? "imp" : "ok"}`;
  if (dismissedFingerprint && dismissedFingerprint === fingerprint) {
    return null;
  }

  return {
    fingerprint,
    candidate: alt,
    headline: activeImpassable ? "Closure ahead — Safer route available" : "Safer route available",
    reason: activeImpassable
      ? `Avoids impassable section · ${timeDeltaMin >= 0 ? `+${timeDeltaMin}` : timeDeltaMin} min (${alt.riskLevel} risk)`
      : `Cuts flood exposure by ${Math.max(1, exposureDrop)}% · ${timeDeltaMin >= 0 ? `+${timeDeltaMin}` : timeDeltaMin} min`,
    timeDeltaMin,
    distanceDeltaKm,
    exposureDropPct: exposureDrop,
    isUrgentClosure: activeImpassable,
  };
}
