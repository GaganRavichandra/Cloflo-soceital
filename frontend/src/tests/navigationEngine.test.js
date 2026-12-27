import { describe, it, expect, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { classifyRainfallIntensity } from "../services/liveRainfall.js";
import { fetchLiveWeather } from "../services/openMeteo.js";
import { planAndRankRoutes } from "../engine/routeRiskEngine.ts";
import * as directionsClient from "../services/directionsClient.js";
import {
  assessUpcomingRouteHazards,
  evaluateDynamicRerouteSuggestion,
  evaluateNavigationProgress,
  resolveNavigationPose,
  selectDynamicIslandState,
} from "../engine/navigationEngine.ts";
import { NavigationDynamicIsland } from "../components/routing/NavigationDynamicIsland.tsx";
import { RouteScreen } from "../components/screens/RouteScreen.tsx";

describe("Cloflo Navigation, Rainfall Monitoring, Dynamic Island & Rerouting", () => {
  it("classifies rainfall accurately and distinguishes unavailable from dry weather", () => {
    expect(classifyRainfallIntensity(0)).toEqual({ tier: "dry", label: "Dry", isRaining: false });
    expect(classifyRainfallIntensity(3.2)).toEqual({ tier: "light", label: "Light", isRaining: true });
    expect(classifyRainfallIntensity(14.0)).toEqual({ tier: "moderate", label: "Moderate", isRaining: true });
    expect(classifyRainfallIntensity(42.0)).toEqual({ tier: "heavy", label: "Heavy", isRaining: true });
    expect(classifyRainfallIntensity(72.0)).toEqual({ tier: "very_heavy", label: "Very Heavy", isRaining: true });
    expect(classifyRainfallIntensity(null)).toEqual({
      tier: "unavailable",
      label: "Unavailable",
      isRaining: false,
    });
  });

  it("never fabricates live weather from simulated offline fallback", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => {
      throw new Error("Network offline");
    };
    try {
      const res = await fetchLiveWeather(12.9716, 77.5946);
      expect(res.status).toBe("UNAVAILABLE");
      expect(res.precipitationRate).toBeNull();
      expect(res.hourlyPrecipitation).toEqual([]);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("computes route steps, turn-by-turn progress, ETA, off-route detection, predictive alerts & Dynamic Island priority", async () => {
    const dataDir = path.resolve(process.cwd(), "public/data");
    const grid = JSON.parse(fs.readFileSync(path.join(dataDir, "risk-grid.json"), "utf8"));
    const hotspots = JSON.parse(fs.readFileSync(path.join(dataDir, "hotspots.json"), "utf8"));

    const origin = { name: "Silk Board Junction", coordinates: [77.6238, 12.9177] };
    const destination = { name: "Marathahalli Bridge", coordinates: [77.7011, 12.9562] };

    const routes = await planAndRankRoutes({
      origin,
      destination,
      vehicle: "two_wheeler",
      rainfallMmHr: 80,
      grid,
      hotspots,
      useExternalDirections: false,
    });
    expect(routes.length).toBeGreaterThanOrEqual(2);
    const chosen = routes[1]; // fastest route through vulnerable corridor
    expect(chosen.steps.length).toBeGreaterThanOrEqual(2);

    // 1. On-route progress at origin
    const onRoute = evaluateNavigationProgress(origin.coordinates, chosen, Date.UTC(2026, 11, 27, 12, 0));
    expect(onRoute.isOffRoute).toBe(false);
    expect(onRoute.remainingDistanceM).toBeGreaterThan(500);
    expect(onRoute.remainingDurationMin).toBeGreaterThan(0);

    // 2. Off-route detection (> 65 m off polyline)
    const offRoute = evaluateNavigationProgress([77.55, 12.99], chosen);
    expect(offRoute.isOffRoute).toBe(true);
    expect(offRoute.offRouteDistanceM).toBeGreaterThan(1000);

    // 2b. Wrong-way detection (heading opposite route direction & backward movement)
    const wrongHeading = evaluateNavigationProgress(origin.coordinates, chosen, Date.UTC(2026, 11, 27, 12, 0), {
      travelHeadingDeg: 270, // heading west on an eastbound corridor
    });
    expect(wrongHeading.isWrongWay).toBe(true);
    expect(wrongHeading.wrongWayAngleDeg).toBeGreaterThanOrEqual(100);

    const movedBack = evaluateNavigationProgress(origin.coordinates, chosen, Date.UTC(2026, 11, 27, 12, 0), {
      previousMaxTraveledM: 120,
    });
    expect(movedBack.isWrongWay).toBe(true);

    // 3. Predictive vs confirmed hazards + single-prominence Dynamic Island
    const routeMid = chosen.coordinates[Math.floor(chosen.coordinates.length / 2)];
    const weatherRain = {
      source: "live",
      asOfTime: "18:00",
      userMmHr: 12.0,
      routePeakMmHr: 45.0,
      forecastHourly: [{ timeIso: "", mmHr: 45.0 }],
      forecastPeakMmHr: 45.0,
      classification: classifyRainfallIntensity(45.0),
      available: true,
    };

    const predictiveOnly = assessUpcomingRouteHazards({
      route: chosen,
      traveledDistanceM: 0,
      weather: weatherRain,
      overrideMmHr: null,
      grid,
      hotspots,
      confirmedReports: [],
    });
    const islandPred = selectDynamicIslandState({
      progress: onRoute,
      weather: weatherRain,
      warnings: predictiveOnly,
    });
    if (predictiveOnly.length > 0) {
      expect(islandPred.mode).toBe("predictive_risk");
    }

    const withClosure = assessUpcomingRouteHazards({
      route: chosen,
      traveledDistanceM: 0,
      weather: weatherRain,
      overrideMmHr: null,
      grid,
      hotspots,
      confirmedReports: [
        {
          id: "rep-1",
          lng: routeMid[0],
          lat: routeMid[1],
          depthBucket: "gt_30",
          type: "waterlogging",
          vehicleStuck: true,
          confirmed: true,
        },
      ],
    });
    const islandConfirmed = selectDynamicIslandState({
      progress: onRoute,
      weather: weatherRain,
      warnings: withClosure,
    });
    expect(islandConfirmed.mode).toBe("confirmed_hazard");
    expect(islandConfirmed.title).toContain("Road closure confirmed");

    // 4. Collapses automatically to normal when dry & no warnings
    const dryWeather = {
      source: "live",
      asOfTime: "18:00",
      userMmHr: 0,
      routePeakMmHr: 0,
      forecastHourly: [{ timeIso: "", mmHr: 0 }],
      forecastPeakMmHr: 0,
      classification: classifyRainfallIntensity(0),
      available: true,
    };
    const islandClear = selectDynamicIslandState({
      progress: onRoute,
      weather: dryWeather,
      warnings: [],
    });
    expect(islandClear.mode).toBe("normal");
    expect(islandClear.badgeText).toBeUndefined();

    // 5. Dynamic rerouting suggestion with dismiss hysteresis
    const reroute = evaluateDynamicRerouteSuggestion({
      activeRoute: chosen,
      candidates: routes,
    });
    expect(reroute).not.toBeNull();
    expect(reroute.headline).toContain("Safer route available");
    expect(
      evaluateDynamicRerouteSuggestion({
        activeRoute: chosen,
        candidates: routes,
        dismissedFingerprint: reroute.fingerprint,
      }),
    ).toBeNull();
  });

  it("renders Start button, active navigation HUD, and Dynamic Island UI cleanly", () => {
    const mockRoutes = [
      {
        id: "r1",
        label: "Lower predicted risk",
        durationMin: 18,
        distanceKm: 6.4,
        riskLevel: "Low",
        floodExposurePct: 0,
        passable: true,
        reason: "0 predicted waterlogging zones along this corridor.",
        hazards: [],
        steps: [
          {
            instruction: "Head east along ORR",
            distanceM: 1400,
            durationS: 240,
            maneuverType: "depart",
            maneuverModifier: "straight",
            location: [77.6238, 12.9177],
          },
        ],
      },
    ];

    const plannerHtml = renderToStaticMarkup(
      React.createElement(RouteScreen, {
        lowDataMode: true,
        originName: "Silk Board",
        destName: "Marathahalli",
        vehicle: "car",
        isRouting: false,
        routes: mockRoutes,
        selectedRouteId: "r1",
        onOriginChange: () => {},
        onDestChange: () => {},
        onVehicleChange: () => {},
        onFindRoutes: () => {},
        onSelectRoute: () => {},
        onStartNavigation: () => {},
      }),
    );
    expect(plannerHtml).toContain("Start");

    const navHtml = renderToStaticMarkup(
      React.createElement(RouteScreen, {
        lowDataMode: true,
        originName: "Silk Board",
        destName: "Marathahalli",
        vehicle: "car",
        isRouting: false,
        routes: mockRoutes,
        selectedRouteId: "r1",
        isNavigating: true,
        gpsStatus: "active",
        navProgress: {
          traveledDistanceM: 200,
          remainingDistanceM: 6200,
          remainingDurationMin: 17,
          etaText: "18:32",
          offRouteDistanceM: 8,
          isOffRoute: false,
          hasArrived: false,
          currentStepIndex: 0,
          distanceToNextTurnM: 1200,
          currentStep: mockRoutes[0].steps[0],
          nextStep: null,
          snappedCoord: [77.625, 12.918],
        },
        weatherStatus: {
          source: "live",
          asOfTime: "18:15",
          userMmHr: 0,
          routePeakMmHr: 0,
          forecastHourly: [],
          forecastPeakMmHr: 0,
          classification: classifyRainfallIntensity(0),
          available: true,
        },
        onOriginChange: () => {},
        onDestChange: () => {},
        onVehicleChange: () => {},
        onFindRoutes: () => {},
        onSelectRoute: () => {},
        onEndNavigation: () => {},
      }),
    );
    expect(navHtml).toContain("Active navigation");
    expect(navHtml).toContain("18:32");
    expect(navHtml).toContain("No active rainfall warning");
    expect(navHtml).toContain("End");
    expect(navHtml).not.toContain("Following position");

    const multiRouteNavHtml = renderToStaticMarkup(
      React.createElement(RouteScreen, {
        lowDataMode: true,
        originName: "Silk Board",
        destName: "Marathahalli",
        vehicle: "car",
        isRouting: false,
        routes: [
          mockRoutes[0],
          { ...mockRoutes[0], id: "r2", label: "Alternative", durationMin: 22, distanceKm: 7.1 },
        ],
        selectedRouteId: "r1",
        isNavigating: true,
        gpsStatus: "active",
        onOriginChange: () => {},
        onDestChange: () => {},
        onVehicleChange: () => {},
        onFindRoutes: () => {},
        onSelectRoute: () => {},
        onEndNavigation: () => {},
      }),
    );
    expect(multiRouteNavHtml).toContain("Switch route");
    expect(multiRouteNavHtml).toContain("+4 min");

    const poseFromRoute = resolveNavigationPose({
      rawGpsCoord: [77.6238, 12.9178],
      gpsHeading: null,
      gpsSpeedMs: 0,
      route: {
        ...mockRoutes[0],
        role: "lower_risk",
        riskPenalty: 0,
        zonesCrossed: 0,
        color: "#22c55e",
        coordinates: [
          [77.6238, 12.9177],
          [77.6258, 12.9177],
        ],
      },
      progress: {
        traveledDistanceM: 0,
        remainingDistanceM: 220,
        remainingDurationMin: 1,
        etaText: "18:32",
        offRouteDistanceM: 11,
        isOffRoute: false,
        hasArrived: false,
        currentStepIndex: 0,
        distanceToNextTurnM: 220,
        currentStep: mockRoutes[0].steps[0],
        nextStep: null,
        snappedCoord: [77.6238, 12.9177],
      },
    });
    expect(poseFromRoute.isSnapped).toBe(true);
    expect(poseFromRoute.headingSource).toBe("route");
    expect(poseFromRoute.bearing).toBeGreaterThan(80);
    expect(poseFromRoute.bearing).toBeLessThan(100);

    const poseFromMove = resolveNavigationPose({
      rawGpsCoord: [77.6238, 12.9181],
      previousRawCoord: [77.6238, 12.9177],
      gpsHeading: null,
      gpsSpeedMs: null,
      route: {
        ...mockRoutes[0],
        role: "lower_risk",
        riskPenalty: 0,
        zonesCrossed: 0,
        color: "#22c55e",
        coordinates: [
          [77.6238, 12.9177],
          [77.6258, 12.9177],
        ],
      },
      progress: {
        traveledDistanceM: 0,
        remainingDistanceM: 220,
        remainingDurationMin: 1,
        etaText: "18:32",
        offRouteDistanceM: 45,
        isOffRoute: false,
        hasArrived: false,
        currentStepIndex: 0,
        distanceToNextTurnM: 220,
        currentStep: mockRoutes[0].steps[0],
        nextStep: null,
        snappedCoord: [77.6238, 12.9177],
      },
    });
    expect(poseFromMove.isSnapped).toBe(false);
    expect(poseFromMove.headingSource).toBe("movement");
    expect(poseFromMove.bearing).toBeLessThan(5);

    const islandHtml = renderToStaticMarkup(
      React.createElement(NavigationDynamicIsland, {
        state: {
          mode: "confirmed_hazard",
          alertKey: "rep-1",
          title: "Waterlogging reported — 600 m ahead.",
          subtitle: "Confirmed community report 600 m ahead (~3 min).",
          badgeText: "Confirmed",
          accentColor: "red",
          distanceText: "600 m",
        },
        rerouteSuggestion: {
          fingerprint: "f1",
          candidate: mockRoutes[0],
          headline: "Safer route available",
          reason: "Cuts flood exposure by 35% · +4 min",
          timeDeltaMin: 4,
          distanceDeltaKm: 0.8,
          exposureDropPct: 35,
          isUrgentClosure: false,
        },
        onAcceptReroute: () => {},
        onKeepCurrentRoute: () => {},
      }),
    );
    expect(islandHtml).toContain("Waterlogging reported");
    expect(islandHtml).toContain("Safer route available");
    expect(islandHtml).toContain("Accept");
    expect(islandHtml).toContain("Keep current route");
  });

  it("never mixes synthetic straight-line graph chords when real road-following routes are returned", async () => {
    const spy = vi.spyOn(directionsClient, "fetchDirectionsRoutes").mockResolvedValue([
      {
        coordinates: [
          [77.52, 13.05],
          [77.525, 13.052],
          [77.53, 13.058],
          [77.54, 13.06],
        ],
        distance_km: 15.9,
        duration_mins: 28,
        steps: [
          {
            instruction: "Drive east on 6th A Cross Road.",
            distanceM: 320,
            durationS: 45,
            maneuverType: "depart",
            maneuverModifier: "straight",
            location: [77.52, 13.05],
            streetName: "6th A Cross Road",
          },
          {
            instruction: "Arrive at destination",
            distanceM: 0,
            durationS: 0,
            maneuverType: "arrive",
            maneuverModifier: "straight",
            location: [77.54, 13.06],
            streetName: "",
          },
        ],
        source: "MAPBOX_DIRECTIONS_TRAFFIC",
      },
      {
        coordinates: [
          [77.52, 13.05],
          [77.522, 13.048],
          [77.535, 13.054],
          [77.54, 13.06],
        ],
        distance_km: 17.4,
        duration_mins: 32,
        steps: [
          {
            instruction: "Turn right onto Pipeline Road.",
            distanceM: 600,
            durationS: 80,
            maneuverType: "depart",
            maneuverModifier: "right",
            location: [77.52, 13.05],
            streetName: "Pipeline Road",
          },
        ],
        source: "MAPBOX_DIRECTIONS_TRAFFIC",
      },
    ]);

    try {
      const results = await planAndRankRoutes({
        origin: { name: "Origin", coordinates: [77.52, 13.05] },
        destination: { name: "Dest", coordinates: [77.54, 13.06] },
        vehicle: "two_wheeler",
        rainfallMmHr: 0,
        grid: null,
        useExternalDirections: true,
      });
      expect(results.length).toBe(2);
      expect(results.every((r) => r.isRealRoad === true)).toBe(true);
      expect(results.every((r) => r.id.startsWith("ext_"))).toBe(true);
      expect(results[0].steps[0].instruction).toBe("Drive east on 6th A Cross Road.");
    } finally {
      spy.mockRestore();
    }
  });
});
