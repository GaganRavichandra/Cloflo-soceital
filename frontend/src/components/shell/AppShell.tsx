import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  BarChart3,
  BookOpen,
  Compass,
  Droplets,
  Flag,
  Home,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { GlassPanel, GlassToast, Legend, PlaceAutocompleteInput, type TabOption } from "@/components/ui";
import {
  BengaluruMapView,
  type BlockSimulationStats,
  type HarvestFootprintStats,
} from "@/components/map/BengaluruMapView";
import { NavigationDynamicIsland } from "@/components/routing/NavigationDynamicIsland";
import { HomeScreen } from "@/components/screens/HomeScreen";
import { MyAreaScreen } from "@/components/screens/MyAreaScreen";
import { RouteScreen, type VehicleKind } from "@/components/screens/RouteScreen";
import {
  ReportScreen,
  type CommunityReportItem,
  type DepthBucket,
  type ReportKind,
} from "@/components/screens/ReportScreen";
import { HarvestScreen, type RoofMaterialKind } from "@/components/screens/HarvestScreen";
import { AuthorityScreen } from "@/components/screens/AuthorityScreen";
import { AboutScreen } from "@/components/screens/AboutScreen";
import {
  buildRiskOverlayGeoJson,
  evaluateAreaNext3Hours,
  type HotspotItem,
  type RiskGridData,
} from "@/engine/riskEngine";
import {
  planAndRankRoutes,
  resolvePlaceByName,
  type EvaluatedRouteOption,
  type RouteEndpoint,
} from "@/engine/routeRiskEngine";
import {
  assessUpcomingRouteHazards,
  evaluateDynamicRerouteSuggestion,
  evaluateNavigationProgress,
  resolveNavigationPose,
  selectDynamicIslandState,
  computeBearingDeg,
  type DynamicRerouteSuggestion,
  type RouteWeatherStatus,
} from "@/engine/navigationEngine";
import { haversineMeters } from "@/engine/riskEngine";
import { calculatePropertyRwh, calculateWardRwhImpact } from "@/engine/rwhCalculator";
import { formatAuthorityCsv, rankZonesForAuthority } from "@/engine/authorityEngine";
import { fetchRainForCell, snapToNearestRainCell, type RainGridCellInfo } from "@/services/rainClient";
import { fetchRouteWeatherMonitor } from "@/services/liveRainfall";
import {
  clearCitizenReport,
  confirmCitizenReport,
  fetchActiveReports,
  submitCitizenReport,
  toConfirmedReportSignals,
} from "@/services/reportsClient";
import type { RainApiResponse } from "../../../api/rain";
import type { GeoJsonFeatureCollection } from "@/types/geo";

export type ScreenId =
  | "home"
  | "my-area"
  | "route"
  | "report"
  | "harvest"
  | "authority"
  | "about";

const TABS: Array<TabOption<ScreenId> & { shortLabel: string }> = [
  { id: "home", label: "Home", shortLabel: "Home", icon: <Home size={16} aria-hidden="true" /> },
  { id: "my-area", label: "My area", shortLabel: "Area", icon: <Activity size={16} aria-hidden="true" /> },
  { id: "route", label: "Route", shortLabel: "Routes", icon: <Compass size={16} aria-hidden="true" /> },
  { id: "report", label: "Report", shortLabel: "Report", icon: <Flag size={16} aria-hidden="true" /> },
  { id: "harvest", label: "Harvest", shortLabel: "Harvest", icon: <Droplets size={16} aria-hidden="true" /> },
  { id: "authority", label: "Authority", shortLabel: "Zones", icon: <BarChart3 size={16} aria-hidden="true" /> },
  { id: "about", label: "About", shortLabel: "About", icon: <BookOpen size={16} aria-hidden="true" /> },
];

function currentHhMm() {
  const d = new Date();
  return d.toTimeString().slice(0, 5);
}

export function AppShell() {
  const [activeScreen, setActiveScreen] = useState<ScreenId>("home");
  const [previousScreen, setPreviousScreen] = useState<ScreenId>("home");
  const [panelOpen, setPanelOpen] = useState(true);
  const [selectedCoords, setSelectedCoords] = useState<[number, number] | null>(null);
  const [areaLabel, setAreaLabel] = useState("Bengaluru (MG Road / Central)");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [selectedHourIdx, setSelectedHourIdx] = useState<number | "peak">("peak");
  const [blockSimStats, setBlockSimStats] = useState<BlockSimulationStats | null>(null);
  const [harvestFootprints, setHarvestFootprints] = useState<HarvestFootprintStats | null>(null);

  const [riskGrid, setRiskGrid] = useState<RiskGridData | null>(null);
  const [hotspots, setHotspots] = useState<HotspotItem[]>([]);
  const [rainCells, setRainCells] = useState<RainGridCellInfo[]>([]);
  const [validationSummary, setValidationSummary] = useState<{
    hotspotCapturePct?: number;
    cityHighSeverePct?: number;
  } | null>(null);
  const [drainsGeoJson, setDrainsGeoJson] = useState<GeoJsonFeatureCollection | null>(null);

  const [rainData, setRainData] = useState<RainApiResponse | null>(null);
  const [whatIfMmHr, setWhatIfMmHr] = useState<number>(0);
  const [hasWhatIfOverride, setHasWhatIfOverride] = useState(false);
  const [authorityDemoMm, setAuthorityDemoMm] = useState<number | null>(null);

  const [showDrains, setShowDrains] = useState(true);
  const [showReports, setShowReports] = useState(true);

  const [originName, setOriginName] = useState("");
  const [destName, setDestName] = useState("");
  const [originEndpoint, setOriginEndpoint] = useState<RouteEndpoint | null>(null);
  const [destEndpoint, setDestEndpoint] = useState<RouteEndpoint | null>(null);
  const [vehicle, setVehicle] = useState<VehicleKind>("car");
  const [routeOptions, setRouteOptions] = useState<EvaluatedRouteOption[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [isRouting, setIsRouting] = useState(false);

  const [isNavigating, setIsNavigating] = useState(false);
  const [navFollowUser, setNavFollowUser] = useState(true);
  const [navHeadingUp, setNavHeadingUp] = useState(true);
  const [userGpsLocation, setUserGpsLocation] = useState<[number, number] | null>(null);
  const [prevRawGpsLocation, setPrevRawGpsLocation] = useState<[number, number] | null>(null);
  const [userGpsHeading, setUserGpsHeading] = useState<number | null>(null);
  const [userGpsSpeedMs, setUserGpsSpeedMs] = useState<number | null>(null);
  const [userGpsAccuracyM, setUserGpsAccuracyM] = useState<number | null>(null);
  const [compassHeading, setCompassHeading] = useState<number | null>(null);
  const [gpsStatus, setGpsStatus] = useState<"idle" | "acquiring" | "active" | "denied" | "unavailable">("idle");
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [isRecalculatingOffRoute, setIsRecalculatingOffRoute] = useState(false);
  const [navWeatherStatus, setNavWeatherStatus] = useState<RouteWeatherStatus | null>(null);
  const [rerouteSuggestion, setRerouteSuggestion] = useState<DynamicRerouteSuggestion | null>(null);
  const [dismissedRerouteFingerprint, setDismissedRerouteFingerprint] = useState<string | null>(null);

  const gpsWatchIdRef = useRef<number | null>(null);
  const lastRawGpsRef = useRef<[number, number] | null>(null);
  const maxTraveledDistanceRef = useRef<number>(0);
  const lastOffRouteRecalcAtRef = useRef<number>(0);
  const lastDynamicEvalKeyRef = useRef<string>("");

  const [reportType, setReportType] = useState<ReportKind>("waterlogging");
  const [depthBucket, setDepthBucket] = useState<DepthBucket>("10_30");
  const [vehicleStuck, setVehicleStuck] = useState(false);
  const [reportsEnabled, setReportsEnabled] = useState(true);
  const [reportsList, setReportsList] = useState<CommunityReportItem[]>([]);
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportStatusMessage, setReportStatusMessage] = useState<string | null>(null);
  const [gpsCoords, setGpsCoords] = useState<[number, number] | null>(null);

  const [roofAreaSqM, setRoofAreaSqM] = useState(120);
  const [hasManualRoofOverride, setHasManualRoofOverride] = useState(false);
  const [roofType, setRoofType] = useState<RoofMaterialKind>("rcc");
  const [harvestDemoMm, setHarvestDemoMm] = useState<number | null>(null);
  const [adoptionPct, setAdoptionPct] = useState(25);

  const [fallbackTime] = useState(currentHhMm);

  // Lazy-fetch compact static JSONs + live central rain forecast on client mount
  useEffect(() => {
    if (typeof fetch !== "function") return undefined;
    let active = true;

    Promise.all([
      fetch("/data/rain-grid.json").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/data/hotspots.json").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/data/risk-grid.json").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/data/validation-summary.json").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetchActiveReports().catch(() => null),
      fetchRainForCell("r4_c4").catch(() => null),
    ]).then(([rg, hs, grid, val, reps, rain]) => {
      if (!active) return;
      if (rg?.cells) setRainCells(rg.cells);
      if (Array.isArray(hs)) setHotspots(hs);
      if (grid?.elev) setRiskGrid(grid);
      if (val) setValidationSummary(val);
      if (reps) {
        setReportsEnabled(reps.enabled);
        setReportsList(reps.reports || []);
      }
      if (rain) {
        setRainData(rain);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  // Lazy-fetch drains GeoJSON only when toggled on
  useEffect(() => {
    if (!showDrains || drainsGeoJson || typeof fetch !== "function") return undefined;
    let active = true;
    fetch("/data/drains.geojson")
      .then((r) => (r.ok ? r.json() : null))
      .then((gj) => {
        if (active && gj) setDrainsGeoJson(gj);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [showDrains, drainsGeoJson]);

  const loadAreaForecast = useCallback(
    async (coords: [number, number], label: string) => {
      setSelectedCoords(coords);
      setAreaLabel(label);
      setLocationError(null);
      setHasWhatIfOverride(false);
      setHasManualRoofOverride(false);

      const cell = snapToNearestRainCell(rainCells, coords[0], coords[1]);
      const cellId = cell?.id || "r4_c4";
      try {
        const res = await fetchRainForCell(cellId);
        setRainData(res);
        const peak = Math.max(0, ...res.hourly.map((h) => h.mmHr));
        setWhatIfMmHr(Math.round(peak / 5) * 5);
      } catch (err) {
        setToastMsg(err instanceof Error ? err.message : "Could not load rain forecast.");
      }
      setActiveScreen("my-area");
    },
    [rainCells],
  );

  const handleCheckMyArea = useCallback(() => {
    setLocationError(null);
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationError(
        "Geolocation is not available in this browser. Pick a locality below or click on the map.",
      );
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: [number, number] = [
          Number(pos.coords.longitude.toFixed(5)),
          Number(pos.coords.latitude.toFixed(5)),
        ];
        setGpsCoords(coords);
        setIsLocating(false);
        void loadAreaForecast(
          coords,
          `Your area (${coords[1].toFixed(3)}°N, ${coords[0].toFixed(3)}°E)`,
        );
      },
      () => {
        setIsLocating(false);
        setLocationError(
          "Location permission denied or timed out. Choose a Bengaluru locality below or click on the map.",
        );
      },
      { enableHighAccuracy: false, timeout: 8000 },
    );
  }, [loadAreaForecast]);

  const handleSelectPresetArea = useCallback(
    (name: string, coords: [number, number]) => {
      void loadAreaForecast(coords, name);
    },
    [loadAreaForecast],
  );

  const handleMapClick = useCallback(
    (coords: [number, number]) => {
      if (activeScreen === "report") {
        setSelectedCoords(coords);
        setToastMsg(`Pin set at ${coords[1].toFixed(4)}°N, ${coords[0].toFixed(4)}°E`);
        return;
      }
      if (activeScreen === "harvest") {
        setSelectedCoords(coords);
        setToastMsg(`Scanning rooftop footprints around ${coords[1].toFixed(4)}°N, ${coords[0].toFixed(4)}°E`);
        return;
      }
      void loadAreaForecast(
        coords,
        `Map pin (${coords[1].toFixed(3)}°N, ${coords[0].toFixed(3)}°E)`,
      );
    },
    [activeScreen, loadAreaForecast],
  );

  const forecastPeakMmHr = useMemo(() => {
    if (!rainData?.hourly?.length) return 0;
    return Math.max(0, ...rainData.hourly.map((h) => h.mmHr));
  }, [rainData]);

  const activeRainMmHr = useMemo(() => {
    if (activeScreen === "authority" && authorityDemoMm !== null) return authorityDemoMm;
    if (hasWhatIfOverride) return whatIfMmHr;
    if (selectedHourIdx !== "peak" && rainData?.hourly?.[selectedHourIdx]) {
      return rainData.hourly[selectedHourIdx].mmHr;
    }
    return forecastPeakMmHr;
  }, [activeScreen, authorityDemoMm, hasWhatIfOverride, whatIfMmHr, selectedHourIdx, rainData, forecastPeakMmHr]);
  const confirmedSignals = useMemo(
    () => toConfirmedReportSignals(reportsList),
    [reportsList],
  );

  const selectedRoute = useMemo(
    () => routeOptions.find((r) => r.id === selectedRouteId) || routeOptions[0] || null,
    [routeOptions, selectedRouteId],
  );

  const stopNavigationCleanup = useCallback(() => {
    if (
      typeof navigator !== "undefined" &&
      navigator.geolocation &&
      gpsWatchIdRef.current !== null
    ) {
      navigator.geolocation.clearWatch(gpsWatchIdRef.current);
      gpsWatchIdRef.current = null;
    }
    setIsNavigating(false);
    setNavFollowUser(true);
    setNavHeadingUp(true);
    setGpsStatus("idle");
    setGpsError(null);
    setIsRecalculatingOffRoute(false);
    setRerouteSuggestion(null);
    setDismissedRerouteFingerprint(null);
    setNavWeatherStatus(null);
    setCompassHeading(null);
    setUserGpsSpeedMs(null);
    setUserGpsAccuracyM(null);
    setPrevRawGpsLocation(null);
    lastRawGpsRef.current = null;
    maxTraveledDistanceRef.current = 0;
    lastDynamicEvalKeyRef.current = "";
  }, []);

  useEffect(() => () => stopNavigationCleanup(), [stopNavigationCleanup]);

  // Device compass listener so arrow turns smoothly when stationary on supported mobile devices
  useEffect(() => {
    if (!isNavigating || typeof window === "undefined") return undefined;
    const handleOrientation = (evt: DeviceOrientationEvent) => {
      const webkitEvt = evt as DeviceOrientationEvent & { webkitCompassHeading?: number };
      if (typeof webkitEvt.webkitCompassHeading === "number" && Number.isFinite(webkitEvt.webkitCompassHeading)) {
        setCompassHeading(webkitEvt.webkitCompassHeading);
        return;
      }
      if (evt.absolute && typeof evt.alpha === "number" && Number.isFinite(evt.alpha)) {
        setCompassHeading((360 - evt.alpha) % 360);
      }
    };
    window.addEventListener("deviceorientationabsolute", handleOrientation as EventListener, true);
    window.addEventListener("deviceorientation", handleOrientation as EventListener, true);
    return () => {
      window.removeEventListener("deviceorientationabsolute", handleOrientation as EventListener, true);
      window.removeEventListener("deviceorientation", handleOrientation as EventListener, true);
    };
  }, [isNavigating]);

  const handleStartNavigation = useCallback(() => {
    if (!selectedRoute) return;
    setIsNavigating(true);
    setNavFollowUser(true);
    setNavHeadingUp(true);
    setGpsError(null);
    setRerouteSuggestion(null);
    setDismissedRerouteFingerprint(null);
    setActiveScreen("route");
    setPanelOpen(true);

    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsStatus("unavailable");
      setGpsError("GPS not supported in this browser — showing route guidance.");
      return;
    }

    if (gpsWatchIdRef.current !== null) {
      navigator.geolocation.clearWatch(gpsWatchIdRef.current);
      gpsWatchIdRef.current = null;
    }

    setGpsStatus("acquiring");
    gpsWatchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const coords: [number, number] = [
          Number(pos.coords.longitude.toFixed(6)),
          Number(pos.coords.latitude.toFixed(6)),
        ];
        if (lastRawGpsRef.current) {
          const movedM = haversineMeters(
            lastRawGpsRef.current[0],
            lastRawGpsRef.current[1],
            coords[0],
            coords[1],
          );
          if (movedM >= 4) {
            setPrevRawGpsLocation(lastRawGpsRef.current);
            lastRawGpsRef.current = coords;
          }
        } else {
          lastRawGpsRef.current = coords;
        }
        setUserGpsLocation(coords);
        setGpsCoords(coords);
        setUserGpsHeading(
          typeof pos.coords.heading === "number" && Number.isFinite(pos.coords.heading)
            ? pos.coords.heading
            : null,
        );
        setUserGpsSpeedMs(
          typeof pos.coords.speed === "number" && Number.isFinite(pos.coords.speed)
            ? pos.coords.speed
            : null,
        );
        setUserGpsAccuracyM(
          typeof pos.coords.accuracy === "number" && Number.isFinite(pos.coords.accuracy)
            ? pos.coords.accuracy
            : null,
        );
        setGpsStatus("active");
        setGpsError(null);
      },
      (err) => {
        setGpsStatus(err?.code === 1 ? "denied" : "unavailable");
        setGpsError(
          err?.code === 1
            ? "Location permission denied — monitoring route forecast without live GPS."
            : "GPS signal unavailable — monitoring route telemetry.",
        );
      },
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 12000 },
    );
  }, [selectedRoute]);

  useEffect(() => {
    maxTraveledDistanceRef.current = 0;
  }, [selectedRouteId]);

  const navProgress = useMemo(() => {
    if (!isNavigating || !selectedRoute) return null;
    const hardwareHeading =
      typeof userGpsHeading === "number" &&
      Number.isFinite(userGpsHeading) &&
      (userGpsSpeedMs === null || userGpsSpeedMs >= 1.2)
        ? userGpsHeading
        : null;
    const movementHeading =
      userGpsLocation &&
      prevRawGpsLocation &&
      haversineMeters(
        prevRawGpsLocation[0],
        prevRawGpsLocation[1],
        userGpsLocation[0],
        userGpsLocation[1],
      ) >= 8
        ? computeBearingDeg(prevRawGpsLocation, userGpsLocation)
        : null;
    const progress = evaluateNavigationProgress(userGpsLocation, selectedRoute, Date.now(), {
      travelHeadingDeg: hardwareHeading ?? movementHeading,
      previousMaxTraveledM: maxTraveledDistanceRef.current,
    });
    return progress;
  }, [
    isNavigating,
    selectedRoute,
    userGpsLocation,
    prevRawGpsLocation,
    userGpsHeading,
    userGpsSpeedMs,
  ]);

  useEffect(() => {
    if (navProgress && !navProgress.isWrongWay && navProgress.traveledDistanceM > maxTraveledDistanceRef.current) {
      maxTraveledDistanceRef.current = navProgress.traveledDistanceM;
    }
  }, [navProgress]);

  const navPose = useMemo(() => {
    if (!isNavigating || !selectedRoute || !navProgress) return null;
    return resolveNavigationPose({
      rawGpsCoord: userGpsLocation,
      previousRawCoord: prevRawGpsLocation,
      gpsHeading: userGpsHeading,
      gpsSpeedMs: userGpsSpeedMs,
      compassHeading,
      route: selectedRoute,
      progress: navProgress,
    });
  }, [
    isNavigating,
    selectedRoute,
    navProgress,
    userGpsLocation,
    prevRawGpsLocation,
    userGpsHeading,
    userGpsSpeedMs,
    compassHeading,
  ]);

  // Monitor live rainfall & forecast at user's position and along active route
  useEffect(() => {
    if (!isNavigating || !selectedRoute) return undefined;
    const ctrl = new AbortController();
    let active = true;

    const refreshWeather = () => {
      void fetchRouteWeatherMonitor({
        userCoords: userGpsLocation || selectedRoute.coordinates[0],
        routeCoordinates: selectedRoute.coordinates,
        existingForecastHourly: rainData?.hourly || [],
        overrideMmHr: hasWhatIfOverride ? whatIfMmHr : null,
        signal: ctrl.signal,
      })
        .then((status) => {
          if (active) setNavWeatherStatus(status as RouteWeatherStatus);
        })
        .catch(() => {});
    };

    refreshWeather();
    const timer = window.setInterval(refreshWeather, 90000);
    return () => {
      active = false;
      ctrl.abort();
      window.clearInterval(timer);
    };
  }, [
    isNavigating,
    selectedRoute,
    userGpsLocation,
    rainData?.hourly,
    hasWhatIfOverride,
    whatIfMmHr,
  ]);

  // Off-route & wrong-way detection -> automatic route recalculation from live GPS coordinates
  useEffect(() => {
    const needsRecalc = Boolean(navProgress?.isOffRoute || navProgress?.isWrongWay);
    if (!isNavigating || !needsRecalc || !userGpsLocation || !destName.trim()) {
      return;
    }
    const now = Date.now();
    if (now - lastOffRouteRecalcAtRef.current < 10000 || isRecalculatingOffRoute) {
      return;
    }
    lastOffRouteRecalcAtRef.current = now;
    setIsRecalculatingOffRoute(true);

    const dest = destEndpoint ?? resolvePlaceByName(destName);
    const monitorRain =
      navWeatherStatus?.available && navWeatherStatus.routePeakMmHr !== null
        ? navWeatherStatus.routePeakMmHr
        : activeRainMmHr;

    void planAndRankRoutes({
      origin: { name: "Current GPS location", coordinates: userGpsLocation },
      destination: dest,
      vehicle,
      rainfallMmHr: monitorRain,
      grid: riskGrid,
      confirmedReports: confirmedSignals,
      hotspots,
      originHeadingDeg:
        typeof userGpsHeading === "number" &&
        Number.isFinite(userGpsHeading) &&
        (userGpsSpeedMs === null || userGpsSpeedMs >= 0.8)
          ? userGpsHeading
          : null,
    })
      .then((recalculated) => {
        if (recalculated.length > 0) {
          // Never replace a real road-following Mapbox route with a synthetic straight-line fallback
          if (selectedRoute?.isRealRoad && recalculated.every((r) => !r.isRealRoad)) {
            return;
          }
          maxTraveledDistanceRef.current = 0;
          setRouteOptions(recalculated);
          setSelectedRouteId(recalculated[0].id);
          if (!navProgress?.isWrongWay) {
            setToastMsg("Recalculated route from your current position.");
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        setIsRecalculatingOffRoute(false);
      });
  }, [
    isNavigating,
    navProgress?.isOffRoute,
    navProgress?.isWrongWay,
    userGpsLocation,
    destName,
    destEndpoint,
    navWeatherStatus,
    activeRainMmHr,
    vehicle,
    riskGrid,
    confirmedSignals,
    hotspots,
    isRecalculatingOffRoute,
    selectedRoute?.isRealRoad,
    userGpsHeading,
    userGpsSpeedMs,
  ]);

  // Dynamic rerouting when rainfall, hazard reports, or vehicle clearance risk changes
  useEffect(() => {
    if (!isNavigating || !selectedRoute || !destName.trim()) return undefined;
    const effectiveRain =
      navWeatherStatus?.available && navWeatherStatus.routePeakMmHr !== null
        ? navWeatherStatus.routePeakMmHr
        : activeRainMmHr;
    const evalKey = `${selectedRoute.id}|${Math.round(effectiveRain)}|${confirmedSignals.length}|${vehicle}`;
    if (lastDynamicEvalKeyRef.current === evalKey) return undefined;
    lastDynamicEvalKeyRef.current = evalKey;

    let active = true;
    const originCoord = userGpsLocation || selectedRoute.coordinates[0];
    const dest = destEndpoint ?? resolvePlaceByName(destName);

    void planAndRankRoutes({
      origin: { name: originName || "Current corridor", coordinates: originCoord },
      destination: dest,
      vehicle,
      rainfallMmHr: effectiveRain,
      grid: riskGrid,
      confirmedReports: confirmedSignals,
      hotspots,
    })
      .then((candidates) => {
        if (!active) return;
        // Never suggest a synthetic straight-line graph chord over a real road route
        const filtered = selectedRoute.isRealRoad
          ? candidates.filter((c) => c.isRealRoad)
          : candidates;
        const suggestion = evaluateDynamicRerouteSuggestion({
          activeRoute: selectedRoute,
          candidates: filtered,
          dismissedFingerprint: dismissedRerouteFingerprint,
        });
        setRerouteSuggestion(suggestion);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [
    isNavigating,
    selectedRoute,
    destName,
    destEndpoint,
    originName,
    userGpsLocation,
    navWeatherStatus,
    activeRainMmHr,
    confirmedSignals,
    vehicle,
    riskGrid,
    hotspots,
    dismissedRerouteFingerprint,
  ]);

  const upcomingWarnings = useMemo(() => {
    if (!isNavigating || !selectedRoute || !navProgress || !navWeatherStatus) return [];
    return assessUpcomingRouteHazards({
      route: selectedRoute,
      traveledDistanceM: navProgress.traveledDistanceM,
      weather: navWeatherStatus,
      overrideMmHr: hasWhatIfOverride ? whatIfMmHr : null,
      grid: riskGrid,
      hotspots,
      confirmedReports: confirmedSignals,
    });
  }, [
    isNavigating,
    selectedRoute,
    navProgress,
    navWeatherStatus,
    hasWhatIfOverride,
    whatIfMmHr,
    riskGrid,
    hotspots,
    confirmedSignals,
  ]);

  const fallbackWeatherStatus: RouteWeatherStatus = useMemo(
    () => ({
      source: hasWhatIfOverride ? "simulated" : rainData ? "forecast" : "unavailable",
      asOfTime: rainData?.asOfTime || fallbackTime,
      userMmHr: hasWhatIfOverride ? whatIfMmHr : null,
      routePeakMmHr: hasWhatIfOverride ? whatIfMmHr : rainData ? activeRainMmHr : null,
      forecastHourly: rainData?.hourly || [],
      forecastPeakMmHr: rainData ? forecastPeakMmHr : null,
      classification:
        hasWhatIfOverride || rainData
          ? {
              tier:
                activeRainMmHr < 0.1
                  ? "dry"
                  : activeRainMmHr < 7.5
                    ? "light"
                    : activeRainMmHr < 35.5
                      ? "moderate"
                      : activeRainMmHr < 64.5
                        ? "heavy"
                        : "very_heavy",
              label:
                activeRainMmHr < 0.1
                  ? "Dry"
                  : activeRainMmHr < 7.5
                    ? "Light"
                    : activeRainMmHr < 35.5
                      ? "Moderate"
                      : activeRainMmHr < 64.5
                        ? "Heavy"
                        : "Very Heavy",
              isRaining: activeRainMmHr >= 0.1,
            }
          : { tier: "unavailable", label: "Unavailable", isRaining: false },
      available: Boolean(hasWhatIfOverride || rainData),
    }),
    [hasWhatIfOverride, whatIfMmHr, rainData, activeRainMmHr, forecastPeakMmHr, fallbackTime],
  );

  const effectiveWeatherStatus = navWeatherStatus || fallbackWeatherStatus;

  const dynamicIslandState = useMemo(() => {
    if (!isNavigating || !navProgress) return null;
    return selectDynamicIslandState({
      progress: navProgress,
      weather: effectiveWeatherStatus,
      warnings: upcomingWarnings,
    });
  }, [isNavigating, navProgress, effectiveWeatherStatus, upcomingWarnings]);

  const handleAcceptReroute = useCallback(() => {
    if (!rerouteSuggestion) return;
    const alt = rerouteSuggestion.candidate;
    setRouteOptions((prev) => {
      const rest = prev.filter((r) => r.id !== alt.id);
      return [alt, ...rest];
    });
    setSelectedRouteId(alt.id);
    setRerouteSuggestion(null);
    setToastMsg("Switched to lower-risk route.");
  }, [rerouteSuggestion]);

  const handleKeepCurrentRoute = useCallback(() => {
    if (!rerouteSuggestion) return;
    setDismissedRerouteFingerprint(rerouteSuggestion.fingerprint);
    setRerouteSuggestion(null);
  }, [rerouteSuggestion]);

  const handleUseGpsForReport = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setReportStatusMessage("Geolocation not available — click directly on the map to place your pin.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: [number, number] = [
          Number(pos.coords.longitude.toFixed(5)),
          Number(pos.coords.latitude.toFixed(5)),
        ];
        setGpsCoords(coords);
        setSelectedCoords(coords);
        setReportStatusMessage(`GPS pin set at ${coords[1].toFixed(4)}°N, ${coords[0].toFixed(4)}°E.`);
      },
      () => {
        setReportStatusMessage("GPS permission denied or timed out — click the map to drop a pin.");
      },
      { enableHighAccuracy: false, timeout: 8000 },
    );
  }, []);

  const handleSubmitReport = useCallback(async () => {
    if (!selectedCoords) return;
    setIsSubmittingReport(true);
    setReportStatusMessage(null);
    try {
      const created = await submitCitizenReport({
        lng: selectedCoords[0],
        lat: selectedCoords[1],
        type: reportType,
        depthBucket,
        vehicleStuck,
        ...(gpsCoords ? { userLng: gpsCoords[0], userLat: gpsCoords[1] } : {}),
      });
      setReportsList((prev) => [created, ...prev.filter((r) => r.id !== created.id)]);
      setReportStatusMessage(
        "Unverified signal added. Needs 1 more confirmation from a separate device before influencing risk/routing.",
      );
      setToastMsg("Report recorded (unverified until 2nd device confirms).");
    } catch (err) {
      setReportStatusMessage(err instanceof Error ? err.message : "Could not submit report.");
    } finally {
      setIsSubmittingReport(false);
    }
  }, [selectedCoords, reportType, depthBucket, vehicleStuck, gpsCoords]);

  const handleConfirmReport = useCallback(
    async (reportId: string) => {
      try {
        const updated = await confirmCitizenReport(reportId, gpsCoords);
        setReportsList((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
        setToastMsg(
          updated.confirmed
            ? "Signal confirmed by 2+ devices — active in risk & routing."
            : "Confirmation recorded.",
        );
      } catch (err) {
        setToastMsg(err instanceof Error ? err.message : "Could not confirm report.");
      }
    },
    [gpsCoords],
  );

  const handleClearReport = useCallback(
    async (reportId: string) => {
      try {
        const res = await clearCitizenReport(reportId, gpsCoords);
        if (res.removed) {
          setReportsList((prev) => prev.filter((r) => r.id !== reportId));
          setToastMsg("Report marked cleared by 2 devices and removed.");
        } else if (res.report) {
          const updated = res.report;
          setReportsList((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
          setToastMsg("Cleared vote recorded (1 more needed to remove).");
        }
      } catch (err) {
        setToastMsg(err instanceof Error ? err.message : "Could not mark cleared.");
      }
    },
    [gpsCoords],
  );

  const handleFindRoutes = useCallback(async () => {
    if (!originName.trim() || !destName.trim()) {
      setToastMsg("Choose both origin and destination using search.");
      return;
    }
    setIsRouting(true);
    try {
      const o = originEndpoint ?? resolvePlaceByName(originName);
      const d = destEndpoint ?? resolvePlaceByName(destName);
      const ranked = await planAndRankRoutes({
        origin: o,
        destination: d,
        vehicle,
        rainfallMmHr: activeRainMmHr,
        grid: riskGrid,
        confirmedReports: confirmedSignals,
        hotspots,
      });
      setRouteOptions(ranked);
      setSelectedRouteId(ranked[0]?.id ?? null);
    } finally {
      setIsRouting(false);
    }
  }, [
    originEndpoint,
    destEndpoint,
    originName,
    destName,
    vehicle,
    activeRainMmHr,
    riskGrid,
    confirmedSignals,
    hotspots,
  ]);

  const areaSummary = useMemo(() => {
    const [lng, lat] = selectedCoords || [77.5946, 12.9716];
    const hourly = (rainData?.hourly || [
      { timeIso: "", mmHr: 0 },
      { timeIso: "", mmHr: 0 },
      { timeIso: "", mmHr: 0 },
    ]).map((h) => ({ timeIso: h.timeIso, mmHr: h.mmHr }));

    return evaluateAreaNext3Hours({
      grid: riskGrid,
      hotspots,
      lng,
      lat,
      hourlyMmHr: hourly,
      overrideMmHr: hasWhatIfOverride ? whatIfMmHr : null,
      confirmedReports: confirmedSignals,
    });
  }, [selectedCoords, rainData, riskGrid, hotspots, hasWhatIfOverride, whatIfMmHr, confirmedSignals]);

  const { geoJson: riskGeoJson } = useMemo(
    () => buildRiskOverlayGeoJson(riskGrid, activeRainMmHr, 3),
    [riskGrid, activeRainMmHr],
  );

  const asOfTime = rainData?.asOfTime || fallbackTime;
  const effectiveHarvestMm = harvestDemoMm !== null ? harvestDemoMm : forecastPeakMmHr;
  const effectiveRoofAreaSqM =
    !hasManualRoofOverride && harvestFootprints && harvestFootprints.totalRoofAreaSqM > 0
      ? harvestFootprints.totalRoofAreaSqM
      : roofAreaSqM;
  const propertyRwh = useMemo(
    () =>
      calculatePropertyRwh({
        roofAreaSqM: effectiveRoofAreaSqM,
        roofType,
        stormMm: effectiveHarvestMm,
      }),
    [effectiveRoofAreaSqM, roofType, effectiveHarvestMm],
  );
  const wardRwh = useMemo(
    () =>
      calculateWardRwhImpact({
        stormLitersPerProperty: propertyRwh.stormLiters,
        overflowLitersPerProperty: propertyRwh.overflowRunoffLiters,
        adoptionPct,
      }),
    [propertyRwh.stormLiters, propertyRwh.overflowRunoffLiters, adoptionPct],
  );
  const effectiveAuthorityMm = authorityDemoMm !== null ? authorityDemoMm : forecastPeakMmHr;
  const authorityRows = useMemo(
    () =>
      rankZonesForAuthority({
        grid: riskGrid,
        whatIfMmHr: effectiveAuthorityMm,
        reports: reportsList,
      }),
    [riskGrid, effectiveAuthorityMm, reportsList],
  );
  const handleExportAuthorityCsv = useCallback(() => {
    const csv = formatAuthorityCsv(authorityRows, effectiveAuthorityMm);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bits2wave-authority-${Math.round(effectiveAuthorityMm)}mm.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setToastMsg("Downloaded zone priority ranking CSV.");
  }, [authorityRows, effectiveAuthorityMm]);

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden bg-[#0a0a0d] text-[#f5f5f7]">
      {/* Full-bleed Mapbox 3D/2D map */}
      <div className="absolute inset-0">
        <BengaluruMapView
          activeScreen={activeScreen}
          center={selectedCoords}
          blockCenter={selectedCoords}
          riskGrid={riskGrid}
          riskGeoJson={riskGeoJson}
          drainsGeoJson={drainsGeoJson}
          hotspots={hotspots}
          showDrains={showDrains}
          showReports={showReports}
          activeRainMmHr={activeRainMmHr}
          isLocating={isLocating}
          locateNotice={locationError}
          onDismissLocateNotice={() => setLocationError(null)}
          onLocateMe={handleCheckMyArea}
          onBlockSimStats={setBlockSimStats}
          onHarvestFootprintsChange={setHarvestFootprints}
          onSelectRoute={setSelectedRouteId}
          isNavigating={isNavigating}
          navFollowUser={navFollowUser}
          navHeadingUp={navHeadingUp}
          userGpsLocation={navPose?.displayCoord ?? userGpsLocation}
          userGpsHeading={navPose?.bearing ?? userGpsHeading}
          userGpsAccuracyM={userGpsAccuracyM}
          onMapUserDrag={() => setNavFollowUser(false)}
          onRecenterNav={() => {
            setNavFollowUser(true);
            setNavHeadingUp(true);
          }}
          onToggleNavHeading={() => setNavHeadingUp((prev) => !prev)}
          routes={routeOptions.map((r) => ({
            id: r.id,
            coordinates: r.coordinates,
            color: r.color,
            selected: r.id === selectedRouteId,
            durationMin: r.durationMin,
            riskLevel: r.riskLevel,
            label: r.label,
            hazards: r.hazards,
          }))}
          pins={[
            ...(selectedCoords
              ? [{ id: "user-pin", lng: selectedCoords[0], lat: selectedCoords[1], color: "#64d2ff" }]
              : []),
            ...reportsList.map((r) => ({
              id: r.id,
              lng: r.lng,
              lat: r.lat,
              label: r.confirmed ? "Confirmed report" : "Unverified report",
              color: r.confirmed
                ? r.depthBucket === "gt_30" || r.vehicleStuck
                  ? "#ef4444"
                  : "#f97316"
                : "#9ca3af",
              unverified: !r.confirmed,
            })),
          ]}
          onMapClick={handleMapClick}
        />
      </div>

      {/* Leftmost Google Maps Style Rail (Flush Left Edge: Logo + Icon/Caption Tabs + Panel Toggle) */}
      <aside
        aria-label="Primary sections"
        className="pointer-events-auto absolute left-2 right-2 top-2 z-40 flex flex-row items-center justify-between gap-1 rounded-2xl border border-white/15 bg-[#0c0c10]/95 p-1.5 shadow-[0_14px_30px_rgba(0,0,0,0.75)] backdrop-blur-2xl md:inset-y-0 md:left-0 md:right-auto md:w-[66px] md:flex-col md:rounded-none md:border-y-0 md:border-l-0 md:border-r md:border-white/10 md:px-1 md:py-3"
      >
        <div className="flex flex-row items-center gap-1 md:flex-col md:gap-3">
          <button
            type="button"
            title="bits2wave · Home"
            onClick={() => {
              if (activeScreen !== "home") {
                setPreviousScreen(activeScreen);
              }
              setActiveScreen("home");
              setPanelOpen(true);
            }}
            className="lm-focus-ring flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#64d2ff]/40 bg-[#122634] text-[#64d2ff] shadow-inner hover:bg-[#193549]"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 13c2.5-3.5 5-3.5 7.5 0s5 3.5 7.5 0c1.4-2 2.8-2.6 5-2.2" />
              <path d="M2 18c2.5-2.5 5-2.5 7.5 0s5 2.5 7.5 0c1.4-1.4 2.8-1.8 5-1.5" opacity="0.65" />
            </svg>
            <span className="sr-only">bits2wave</span>
          </button>

          <nav role="tablist" aria-label="Primary sections" className="flex flex-row items-center gap-0.5 md:flex-col md:gap-1">
            {TABS.map((tab) => {
              const selected = tab.id === activeScreen;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  title={tab.label}
                  aria-label={tab.label}
                  onClick={() => {
                    if (selected) {
                      setPanelOpen((p) => !p);
                    } else {
                      if (activeScreen !== tab.id) {
                        setPreviousScreen(activeScreen);
                      }
                      setActiveScreen(tab.id);
                      setPanelOpen(true);
                    }
                  }}
                  className={`lm-focus-ring flex h-9 w-9 shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl border transition-colors md:h-auto md:w-14 md:py-1.5 ${
                    selected
                      ? "border-[#64d2ff]/70 bg-[#162d3d] text-[#64d2ff]"
                      : "border-transparent bg-transparent text-[#9ca3af] hover:bg-white/10 hover:text-[#f5f5f7]"
                  }`}
                >
                  {tab.icon}
                  <span className="hidden text-[9.5px] font-medium leading-none tracking-tight md:block">
                    {tab.shortLabel}
                  </span>
                  <span className="sr-only">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={() => setPanelOpen((prev) => !prev)}
          aria-expanded={panelOpen}
          title={panelOpen ? "Collapse left panel" : "Expand left panel"}
          aria-label={panelOpen ? "Collapse left panel" : "Expand left panel"}
          className="lm-focus-ring flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-[#16161d] text-[#d1d5db] hover:border-[#64d2ff]/60 hover:text-[#f5f5f7] md:h-10 md:w-12"
        >
          {panelOpen ? (
            <PanelLeftClose size={16} className="text-[#64d2ff]" aria-hidden="true" />
          ) : (
            <PanelLeftOpen size={16} className="text-[#64d2ff]" aria-hidden="true" />
          )}
        </button>
      </aside>

      {/* Google Maps Style Floating Top-Left Search Bar (hidden during active navigation so Dynamic Island stays unobstructed) */}
      {!isNavigating && (
        <div className="pointer-events-auto absolute left-2 right-2 top-[62px] z-50 md:left-[80px] md:right-auto md:top-3 md:w-[368px]">
          <PlaceAutocompleteInput
            ariaLabel="Search Bengaluru address or area"
            value={searchQuery}
            placeholder="Search Bengaluru location"
            onChange={setSearchQuery}
            onSelectPlace={(place) => {
              void loadAreaForecast(place.coordinates, place.name);
              setPanelOpen(true);
            }}
            onClear={() => setSearchQuery("")}
          />
        </div>
      )}

      {/* Apple Dynamic Island-style active navigation alert pill */}
      {isNavigating && dynamicIslandState && (
        <NavigationDynamicIsland
          state={dynamicIslandState}
          rerouteSuggestion={rerouteSuggestion}
          onAcceptReroute={handleAcceptReroute}
          onKeepCurrentRoute={handleKeepCurrentRoute}
        />
      )}

      {/* Toast notification */}
      {toastMsg && (
        <div className="pointer-events-none fixed left-1/2 top-20 z-50 -translate-x-1/2">
          <div className="pointer-events-auto">
            <GlassToast message={toastMsg} onDismiss={() => setToastMsg(null)} />
          </div>
        </div>
      )}

      {/* Main Responsive Drawer anchored cleanly below Top-Left Search Bar */}
      {panelOpen && (
        <main
          className={`pointer-events-none absolute inset-x-2 bottom-2 z-30 flex flex-col gap-2 md:inset-x-auto md:left-[80px] md:top-[68px] md:bottom-4 ${
            activeScreen === "authority"
              ? "md:w-[548px] max-w-[calc(100vw-96px)]"
              : "md:w-[368px]"
          }`}
        >
          <div className="pointer-events-auto max-h-[42dvh] overflow-y-auto pr-0.5 md:max-h-full">
            {activeScreen === "home" && (
              <HomeScreen
                lowDataMode={false}
                isLocating={isLocating}
                locationError={locationError}
                asOfTime={asOfTime}
                searchQuery={searchQuery}
                onSearchQueryChange={setSearchQuery}
                onCheckMyArea={handleCheckMyArea}
                onSelectPresetArea={handleSelectPresetArea}
                onOpenRoute={() => {
                  setPreviousScreen("home");
                  setActiveScreen("route");
                }}
              />
            )}

            {activeScreen === "my-area" && (
              <MyAreaScreen
                areaLabel={areaLabel}
                asOfTime={asOfTime}
                isDelayed={rainData?.delayed}
                whatIfMmHr={whatIfMmHr}
                forecastPeakMmHr={forecastPeakMmHr}
                selectedHourIdx={selectedHourIdx}
                onSelectHourIdx={(idx) => {
                  setHasWhatIfOverride(false);
                  setSelectedHourIdx(idx);
                }}
                blockSimStats={blockSimStats}
                onWhatIfChange={(mm) => {
                  setWhatIfMmHr(mm);
                  setHasWhatIfOverride(true);
                }}
                onResetToForecast={() => {
                  setWhatIfMmHr(Math.round(forecastPeakMmHr / 5) * 5);
                  setHasWhatIfOverride(false);
                  setSelectedHourIdx("peak");
                }}
                overallLevel={areaSummary.overallLevel}
                peakWindow={areaSummary.peakWindow}
                hourlyStrip={areaSummary.hourly.map((h) => ({
                  label: h.label,
                  mmHr: h.mmHr,
                  level: h.level,
                }))}
                topSpots={areaSummary.topSpots}
                actionLine={areaSummary.actionLine}
                onPlanRouteFromHere={() => {
                  setPreviousScreen("my-area");
                  setActiveScreen("route");
                }}
              />
            )}

            {activeScreen === "route" && (
              <RouteScreen
                lowDataMode={false}
                originName={originName}
                destName={destName}
                vehicle={vehicle}
                isRouting={isRouting}
                routes={routeOptions.map((r) => ({
                  id: r.id,
                  label: r.label,
                  durationMin: r.durationMin,
                  distanceKm: r.distanceKm,
                  riskLevel: r.riskLevel,
                  floodExposurePct: r.floodExposurePct,
                  passable: r.passable,
                  reason: r.reason,
                  hazards: r.hazards,
                  steps: r.steps,
                }))}
                selectedRouteId={selectedRouteId}
                activeRainMmHr={activeRainMmHr}
                hasPinOrigin={Boolean(selectedCoords)}
                isNavigating={isNavigating}
                navProgress={navProgress}
                gpsStatus={gpsStatus}
                gpsError={gpsError}
                isRecalculatingOffRoute={isRecalculatingOffRoute}
                weatherStatus={effectiveWeatherStatus}
                upcomingWarnings={upcomingWarnings}
                onOriginChange={(name) => {
                  setOriginName(name);
                  setOriginEndpoint(null);
                }}
                onDestChange={(name) => {
                  setDestName(name);
                  setDestEndpoint(null);
                }}
                onUsePinAsOrigin={() => {
                  if (!selectedCoords) return;
                  setOriginName(areaLabel);
                  setOriginEndpoint({ name: areaLabel, coordinates: selectedCoords });
                }}
                onSelectOriginPlace={(p) => {
                  setOriginName(p.name);
                  setOriginEndpoint({ name: p.name, coordinates: p.coordinates });
                }}
                onSelectDestPlace={(p) => {
                  setDestName(p.name);
                  setDestEndpoint({ name: p.name, coordinates: p.coordinates });
                }}
                onVehicleChange={setVehicle}
                onFindRoutes={() => void handleFindRoutes()}
                onSelectRoute={setSelectedRouteId}
                onStartNavigation={handleStartNavigation}
                onEndNavigation={stopNavigationCleanup}
                onAcceptReroute={handleAcceptReroute}
                onKeepCurrentRoute={handleKeepCurrentRoute}
                onCancelRoute={() => {
                  stopNavigationCleanup();
                  setRouteOptions([]);
                  setSelectedRouteId(null);
                }}
                onGoBack={() => {
                  stopNavigationCleanup();
                  setRouteOptions([]);
                  setSelectedRouteId(null);
                  setActiveScreen(previousScreen !== "route" ? previousScreen : "home");
                }}
              />
            )}

            {activeScreen === "report" && (
              <ReportScreen
                enabled={reportsEnabled}
                lowDataMode={false}
                pinCoords={selectedCoords}
                reportType={reportType}
                depthBucket={depthBucket}
                vehicleStuck={vehicleStuck}
                isSubmitting={isSubmittingReport}
                statusMessage={reportStatusMessage}
                reports={reportsList}
                onTypeChange={setReportType}
                onDepthChange={setDepthBucket}
                onVehicleStuckChange={setVehicleStuck}
                onUseGpsPin={handleUseGpsForReport}
                onSubmit={() => void handleSubmitReport()}
                onConfirmReport={(id) => void handleConfirmReport(id)}
                onClearReport={(id) => void handleClearReport(id)}
              />
            )}

            {activeScreen === "harvest" && (
              <HarvestScreen
                roofAreaSqM={effectiveRoofAreaSqM}
                roofType={roofType}
                stormMm={effectiveHarvestMm}
                liveRainMmHr={forecastPeakMmHr}
                asOfTime={asOfTime}
                isDemoPreset={harvestDemoMm !== null}
                isRoofFrom3DBuildings={
                  !hasManualRoofOverride && Boolean(harvestFootprints?.totalRoofAreaSqM)
                }
                adoptionPct={adoptionPct}
                annualLiters={propertyRwh.annualLiters}
                stormLiters={propertyRwh.stormLiters}
                overflowRunoffLiters={propertyRwh.overflowRunoffLiters}
                isOverflowing={propertyRwh.isOverflowing}
                wardHeldLiters={wardRwh.wardHeldLiters}
                tankLiters={propertyRwh.recommendedTankLiters}
                rechargePitsSuggested={propertyRwh.rechargePitsSuggested}
                bwssbRuleSummary={propertyRwh.bwssbRuleSummary}
                illustrativePenalty50={propertyRwh.illustrativePenalty50PctInr}
                illustrativePenalty100={propertyRwh.illustrativePenalty100PctInr}
                tankerEquivalents6kL={wardRwh.tankerEquivalents6kL}
                harvestFootprints={harvestFootprints}
                onRoofAreaChange={(area) => {
                  setRoofAreaSqM(area);
                  setHasManualRoofOverride(true);
                }}
                onRevertRoofTo3D={() => setHasManualRoofOverride(false)}
                onRoofTypeChange={setRoofType}
                onSelectDemoPreset={(mm) => setHarvestDemoMm(mm)}
                onRevertToLive={() => setHarvestDemoMm(null)}
                onStormMmChange={(mm) => setHarvestDemoMm(mm)}
                onAdoptionPctChange={setAdoptionPct}
              />
            )}

            {activeScreen === "authority" && (
              <AuthorityScreen
                whatIfMmHr={effectiveAuthorityMm}
                liveRainMmHr={forecastPeakMmHr}
                asOfTime={asOfTime}
                isDemoPreset={authorityDemoMm !== null}
                onRevertToLive={() => setAuthorityDemoMm(null)}
                onWhatIfChange={(mm) => setAuthorityDemoMm(mm)}
                rows={authorityRows}
                onExportCsv={handleExportAuthorityCsv}
              />
            )}

            {activeScreen === "about" && (
              <AboutScreen
                hotspotCapturePct={validationSummary?.hotspotCapturePct ?? null}
                cityHighSeverePct={validationSummary?.cityHighSeverePct ?? null}
              />
            )}
          </div>
        </main>
      )}

      {/* Bottom-right Legend perched neatly above MapControlStack (desktop) */}
      <div className="pointer-events-none absolute bottom-[92px] right-4 z-20 hidden md:flex md:flex-col md:items-end md:gap-1.5">
        <div className="pointer-events-auto">
          <Legend
            showDrains={showDrains}
            showReports={showReports}
            onToggleDrains={() => setShowDrains((v) => !v)}
            onToggleReports={() => setShowReports((v) => !v)}
          />
        </div>
      </div>

      {/* Bottom-right Open-Meteo / OSM attribution */}
      <span className="pointer-events-none absolute bottom-2 right-4 z-20 hidden rounded-full bg-black/75 px-2.5 py-0.5 text-[10px] text-[#9ca3af] md:inline-block">
        Weather data by Open-Meteo.com · © OpenStreetMap contributors
      </span>
    </div>
  );
}
