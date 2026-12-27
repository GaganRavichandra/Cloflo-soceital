import { useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowLeft,
  ArrowUp,
  Bike,
  Car,
  ChevronDown,
  ChevronUp,
  Clock,
  CloudRain,
  CornerUpLeft,
  CornerUpRight,
  Flag,
  List,
  LocateFixed,
  Navigation,
  RefreshCw,
  ShieldCheck,
  Siren,
  Square,
  Truck,
  X,
} from "lucide-react";
import {
  GlassChip,
  GlassPanel,
  LiquidMetalButton,
  MetalButtonSecondary,
  PlaceAutocompleteInput,
  RiskBadge,
  type PlaceSuggestion,
  type RiskLevel,
} from "@/components/ui";
import { VEHICLE_ROUTING_CONFIG } from "@/config/routing.config";
import type { RouteHazardMarker, RouteStep } from "@/engine/routeRiskEngine";
import {
  formatNavDistance,
  type DynamicRerouteSuggestion,
  type NavigationProgress,
  type RouteWeatherStatus,
  type UpcomingRouteWarning,
} from "@/engine/navigationEngine";

export type VehicleKind = "two_wheeler" | "car" | "suv_bus" | "ambulance";

export interface RouteComparisonCard {
  id: string;
  label: string;
  durationMin: number;
  distanceKm: number;
  riskLevel: RiskLevel;
  floodExposurePct?: number;
  passable?: boolean;
  reason: string;
  hazards?: RouteHazardMarker[];
  steps?: RouteStep[];
}

export interface RouteScreenProps {
  lowDataMode: boolean;
  originName: string;
  destName: string;
  vehicle: VehicleKind;
  isRouting: boolean;
  routes: RouteComparisonCard[];
  selectedRouteId: string | null;
  activeRainMmHr?: number;
  hasPinOrigin?: boolean;
  isNavigating?: boolean;
  navProgress?: NavigationProgress | null;
  gpsStatus?: "idle" | "acquiring" | "active" | "denied" | "unavailable";
  gpsError?: string | null;
  isRecalculatingOffRoute?: boolean;
  weatherStatus?: RouteWeatherStatus | null;
  upcomingWarnings?: UpcomingRouteWarning[];
  rerouteSuggestion?: DynamicRerouteSuggestion | null;
  onOriginChange: (v: string) => void;
  onDestChange: (v: string) => void;
  onSelectOriginPlace?: (p: PlaceSuggestion) => void;
  onSelectDestPlace?: (p: PlaceSuggestion) => void;
  onUsePinAsOrigin?: () => void;
  onVehicleChange: (v: VehicleKind) => void;
  onFindRoutes: () => void;
  onSelectRoute: (id: string) => void;
  onCancelRoute?: () => void;
  onGoBack?: () => void;
  onStartNavigation?: () => void;
  onEndNavigation?: () => void;
  onAcceptReroute?: () => void;
  onKeepCurrentRoute?: () => void;
}

const VEHICLES: Array<{ id: VehicleKind; label: string; Icon: typeof Car }> = [
  { id: "two_wheeler", label: "Two-wheeler", Icon: Bike },
  { id: "car", label: "Car", Icon: Car },
  { id: "suv_bus", label: "SUV / Bus", Icon: Truck },
  { id: "ambulance", label: "Ambulance", Icon: Siren },
];

function renderStepIcon(type?: string, modifier?: string) {
  if (type === "arrive") return <Flag size={14} aria-hidden="true" />;
  const mod = (modifier || "").toLowerCase();
  if (mod.includes("left")) return <CornerUpLeft size={14} aria-hidden="true" />;
  if (mod.includes("right")) return <CornerUpRight size={14} aria-hidden="true" />;
  if (type === "depart") return <Navigation size={13} aria-hidden="true" />;
  return <ArrowUp size={14} aria-hidden="true" />;
}

function weatherSourceBadge(source: RouteWeatherStatus["source"]): { label: string; cls: string } {
  switch (source) {
    case "live":
      return {
        label: "Live Open-Meteo",
        cls: "border-[#38bdf8]/45 bg-[#38bdf8]/15 text-[#7dd3fc]",
      };
    case "forecast":
      return {
        label: "Forecast (model)",
        cls: "border-white/20 bg-white/[0.08] text-[#d1d5db]",
      };
    case "simulated":
      return {
        label: "Simulated (What-if)",
        cls: "border-[#f59e0b]/45 bg-[#f59e0b]/15 text-[#fde68a]",
      };
    default:
      return {
        label: "Unavailable",
        cls: "border-[#f59e0b]/40 bg-[#f59e0b]/10 text-[#fbbf24]",
      };
  }
}

export function RouteScreen({
  lowDataMode,
  originName,
  destName,
  vehicle,
  isRouting,
  routes,
  selectedRouteId,
  activeRainMmHr = 0,
  hasPinOrigin = false,
  isNavigating = false,
  navProgress = null,
  gpsStatus = "idle",
  gpsError = null,
  isRecalculatingOffRoute = false,
  weatherStatus = null,
  upcomingWarnings = [],
  rerouteSuggestion = null,
  onOriginChange,
  onDestChange,
  onSelectOriginPlace,
  onSelectDestPlace,
  onUsePinAsOrigin,
  onVehicleChange,
  onFindRoutes,
  onSelectRoute,
  onCancelRoute,
  onGoBack,
  onStartNavigation,
  onEndNavigation,
  onAcceptReroute,
  onKeepCurrentRoute,
}: RouteScreenProps) {
  const [showAllSteps, setShowAllSteps] = useState(false);
  const activeVehCfg = VEHICLE_ROUTING_CONFIG[vehicle];
  const selectedRoute = routes.find((r) => r.id === selectedRouteId) || routes[0] || null;

  if (isNavigating && selectedRoute) {
    const steps = selectedRoute.steps || [];
    const currentIdx = navProgress?.currentStepIndex ?? 0;
    const currentStep = navProgress?.currentStep ?? steps[0] ?? null;
    const remainingDist = formatNavDistance(
      navProgress?.remainingDistanceM ?? selectedRoute.distanceKm * 1000,
    );
    const remainingMin = navProgress?.remainingDurationMin ?? selectedRoute.durationMin;
    const etaText = navProgress?.etaText || "--:--";
    const srcMeta = weatherStatus ? weatherSourceBadge(weatherStatus.source) : null;
    const isDryWeather =
      weatherStatus?.available && !weatherStatus.classification.isRaining;

    return (
      <GlassPanel className="flex flex-col gap-3 p-4 sm:p-5">
        {/* Active Navigation Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#38bdf8]/50 bg-[#0a84ff]/25 text-[#7dd3fc]">
              <Navigation size={15} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate font-display text-sm font-semibold text-[#f5f5f7]">
                Active navigation
              </h2>
              <div className="flex items-center gap-1.5 text-[10px] text-[#d1d5db]">
                <span>{activeVehCfg.label}</span>
                <span>·</span>
                <span
                  className={
                    gpsStatus === "active"
                      ? "text-[#7dd3fc]"
                      : gpsStatus === "acquiring"
                        ? "text-[#d1d5db]"
                        : "text-[#fbbf24]"
                  }
                >
                  {gpsStatus === "active"
                    ? "GPS live"
                    : gpsStatus === "acquiring"
                      ? "Acquiring GPS…"
                      : "GPS fallback"}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onEndNavigation}
            className="lm-focus-ring inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#ef4444]/55 bg-[#ef4444]/20 px-3 py-1.5 text-xs font-semibold text-[#fecaca] backdrop-blur-md transition-colors hover:bg-[#ef4444]/35"
          >
            <Square size={11} fill="currentColor" aria-hidden="true" />
            <span>End</span>
          </button>
        </div>

        {/* Off-route / Wrong-way / GPS status alert */}
        {(isRecalculatingOffRoute || navProgress?.isWrongWay || navProgress?.isOffRoute || gpsError) && (
          <div
            role="status"
            className={`flex items-center gap-2 rounded-2xl border px-3 py-2 text-[11px] ${
              navProgress?.isWrongWay
                ? "border-[#f97316]/60 bg-[#f97316]/15 text-[#ffedd5]"
                : "border-[#38bdf8]/40 bg-[#0a84ff]/15 text-[#e0f2fe]"
            }`}
          >
            <RefreshCw
              size={13}
              className={
                isRecalculatingOffRoute || navProgress?.isWrongWay
                  ? "animate-spin text-[#7dd3fc]"
                  : "text-[#7dd3fc]"
              }
              aria-hidden="true"
            />
            <span>
              {isRecalculatingOffRoute
                ? "Recalculating optimal route forward…"
                : navProgress?.isWrongWay
                  ? "Wrong way detected — make a U-turn when safe."
                  : gpsError || `Off route (${navProgress?.offRouteDistanceM ?? 0} m) — monitoring position…`}
            </span>
          </div>
        )}

        {/* ETA / Remaining Distance / Time + Recenter */}
        <div className="grid grid-cols-3 gap-2 rounded-2xl border border-white/15 bg-white/[0.04] p-2.5 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
          <div className="flex flex-col">
            <span className="text-[10px] text-[#9ca3af]">ETA</span>
            <span className="text-sm font-semibold tabular-nums text-[#f5f5f7]">{etaText}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-[#9ca3af]">Remaining</span>
            <span className="text-sm font-semibold tabular-nums text-[#7dd3fc]">
              {remainingMin} min
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-[#9ca3af]">Distance</span>
            <span className="text-sm font-semibold tabular-nums text-[#f5f5f7]">
              {remainingDist}
            </span>
          </div>
        </div>

        {/* Turn-by-turn current instruction + expand full steps */}
        <div className="rounded-2xl border border-white/15 bg-white/[0.05] p-3 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#38bdf8]/45 bg-[#0a84ff]/20 text-[#7dd3fc]">
                {renderStepIcon(currentStep?.maneuverType, currentStep?.maneuverModifier)}
              </span>
              <div className="min-w-0">
                <div className="text-[11px] font-medium tabular-nums text-[#7dd3fc]">
                  In {formatNavDistance(navProgress?.distanceToNextTurnM ?? currentStep?.distanceM ?? 0)}
                </div>
                <div className="truncate text-xs font-semibold text-[#f5f5f7]">
                  {currentStep?.instruction || "Continue along selected route"}
                </div>
              </div>
            </div>
            {steps.length > 1 && (
              <button
                type="button"
                onClick={() => setShowAllSteps((v) => !v)}
                aria-expanded={showAllSteps}
                className="lm-focus-ring inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[10px] text-[#d1d5db] hover:bg-white/12"
              >
                <List size={11} aria-hidden="true" />
                <span>Steps</span>
                {showAllSteps ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
              </button>
            )}
          </div>

          {showAllSteps && steps.length > 0 && (
            <ol className="mt-2.5 max-h-40 space-y-1.5 overflow-y-auto border-t border-white/10 pt-2 text-[11px]">
              {steps.slice(currentIdx).map((st, offset) => {
                const isCurr = offset === 0;
                return (
                  <li
                    key={`${currentIdx + offset}-${st.instruction}`}
                    className={`flex items-center justify-between gap-2 rounded-xl px-2 py-1.5 ${
                      isCurr
                        ? "border border-[#38bdf8]/40 bg-[#0a84ff]/15 text-[#f5f5f7]"
                        : "text-[#d1d5db]"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      {renderStepIcon(st.maneuverType, st.maneuverModifier)}
                      <span className="truncate">{st.instruction}</span>
                    </span>
                    {st.distanceM > 0 && (
                      <span className="shrink-0 tabular-nums text-[10px] text-[#9ca3af]">
                        {formatNavDistance(st.distanceM)}
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        {/* Live Rainfall Monitoring Bar (truthful source attribution + dry state handling) */}
        <div className="flex flex-col gap-1.5 rounded-2xl border border-white/15 bg-white/[0.04] p-3 backdrop-blur-xl">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#f5f5f7]">
              <CloudRain size={14} className="text-[#38bdf8]" aria-hidden="true" />
              <span>Corridor rainfall</span>
            </span>
            {srcMeta && (
              <span className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${srcMeta.cls}`}>
                {srcMeta.label}
              </span>
            )}
          </div>

          {!weatherStatus || !weatherStatus.available ? (
            <p className="text-[11px] text-[#fbbf24]">
              Rainfall telemetry unavailable — missing data is not treated as zero flood risk.
            </p>
          ) : isDryWeather ? (
            <div className="flex items-center justify-between text-[11px] text-[#d1d5db]">
              <span>0.0 mm/hr · No active rainfall warning</span>
              <span className="text-[10px] text-[#9ca3af]">As of {weatherStatus.asOfTime}</span>
            </div>
          ) : (
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-[#7dd3fc]">
                {(weatherStatus.routePeakMmHr ?? 0).toFixed(1)} mm/hr · {weatherStatus.classification.label}
              </span>
              <span className="text-[10px] text-[#9ca3af]">As of {weatherStatus.asOfTime}</span>
            </div>
          )}
        </div>

        {/* Dynamic Reroute Suggestion Banner inside drawer */}
        {rerouteSuggestion && (
          <div
            role="status"
            className={`flex flex-col gap-2 rounded-2xl border p-3 backdrop-blur-xl ${
              rerouteSuggestion.isUrgentClosure
                ? "border-[#ef4444]/65 bg-[#ef4444]/14"
                : "border-[#38bdf8]/55 bg-[#0a84ff]/14"
            }`}
          >
            <div className="flex items-start gap-2">
              <ShieldCheck size={16} className="mt-0.5 shrink-0 text-[#7dd3fc]" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#f5f5f7]">
                  {rerouteSuggestion.headline}
                </div>
                <div className="text-[11px] text-[#d1d5db]">{rerouteSuggestion.reason}</div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onKeepCurrentRoute}
                className="lm-focus-ring rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[11px] text-[#d1d5db] hover:bg-white/12"
              >
                Keep current route
              </button>
              <button
                type="button"
                onClick={onAcceptReroute}
                className="lm-focus-ring rounded-full border border-[#38bdf8]/65 bg-[#0a84ff]/30 px-3.5 py-1.5 text-[11px] font-semibold text-[#f5f5f7] hover:bg-[#0a84ff]/45"
              >
                Accept
              </button>
            </div>
          </div>
        )}

        {/* Quick Alternate Route Switcher (tap alternate line on map OR chip here mid-navigation) */}
        {routes.length > 1 && (
          <div className="flex flex-col gap-1.5 rounded-2xl border border-white/12 bg-white/[0.03] p-2.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#9ca3af]">
              Switch route (also tappable on map)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {routes
                .filter((r) => r.id !== selectedRoute.id)
                .map((alt) => {
                  const delta = alt.durationMin - selectedRoute.durationMin;
                  const deltaText =
                    delta === 0 ? "Same ETA" : delta > 0 ? `+${delta} min` : `${delta} min`;
                  return (
                    <button
                      key={alt.id}
                      type="button"
                      onClick={() => onSelectRoute(alt.id)}
                      className="lm-focus-ring inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-[#e5e7eb] transition-colors hover:border-[#38bdf8]/60 hover:bg-[#0a84ff]/20"
                    >
                      <span>{deltaText}</span>
                      <span className="text-[#9ca3af]">·</span>
                      <span>{alt.distanceKm.toFixed(1)} km</span>
                      <RiskBadge level={alt.riskLevel} compact />
                    </button>
                  );
                })}
            </div>
          </div>
        )}

        {/* Upcoming Hazards / Predictive Flood Warnings (Distinct predicted vs confirmed) */}
        {upcomingWarnings.length > 0 && (
          <div className="flex flex-col gap-1.5 rounded-2xl border border-white/15 bg-white/[0.04] p-3">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#9ca3af]">
              Upcoming corridor alerts
            </span>
            <ul className="space-y-1.5 text-[11px]">
              {upcomingWarnings.slice(0, 3).map((w) => {
                const isConfirmed =
                  w.category === "confirmed_closure" || w.category === "confirmed_hazard";
                return (
                  <li
                    key={w.key}
                    className={`flex items-start gap-2 rounded-xl border p-2 ${
                      isConfirmed
                        ? "border-[#ef4444]/45 bg-[#ef4444]/10 text-[#fecaca]"
                        : "border-[#f59e0b]/40 bg-[#f59e0b]/10 text-[#fde68a]"
                    }`}
                  >
                    {isConfirmed ? (
                      <AlertOctagon size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <AlertTriangle size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
                    )}
                    <div className="min-w-0">
                      <div className="font-semibold">{w.headline}</div>
                      <div className="text-[10px] opacity-85">{w.detail}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <p className="text-[10px] text-[#9ca3af]">
          Estimated risk combines terrain, drain proximity & forecast; rainfall never guarantees or precludes flooding.
        </p>
      </GlassPanel>
    );
  }

  return (
    <GlassPanel className="flex flex-col gap-3 p-4 sm:p-5">
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {onGoBack && (
              <button
                type="button"
                onClick={onGoBack}
                title="Back"
                aria-label="Go back from directions"
                className="lm-focus-ring flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-[#d1d5db] backdrop-blur-md transition-colors hover:border-[#38bdf8]/60 hover:bg-white/12 hover:text-[#f5f5f7]"
              >
                <ArrowLeft size={16} aria-hidden="true" />
              </button>
            )}
            <h2 className="truncate font-display text-base font-semibold text-[#f5f5f7]">
              Lower-predicted-risk route
            </h2>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <span className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-[10px] text-[#d1d5db] backdrop-blur-md">
              Rain: {activeRainMmHr.toFixed(1)} mm/hr
            </span>
            {onGoBack && (
              <button
                type="button"
                onClick={onGoBack}
                title="Close directions"
                aria-label="Close directions"
                className="lm-focus-ring flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-[#d1d5db] backdrop-blur-md transition-colors hover:border-[#38bdf8]/60 hover:bg-white/12 hover:text-[#f5f5f7]"
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
        <p className="mt-1 text-[11px] text-[#d1d5db]">
          Choose any route card or line on the map, then tap Start for turn-by-turn navigation.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#d1d5db]">Origin</span>
            {hasPinOrigin && onUsePinAsOrigin && (
              <button
                type="button"
                onClick={onUsePinAsOrigin}
                className="inline-flex items-center gap-1 rounded-full border border-[#38bdf8]/35 bg-[#0a84ff]/15 px-2.5 py-0.5 text-[10px] font-medium text-[#7dd3fc] hover:bg-[#0a84ff]/25"
              >
                <LocateFixed size={10} aria-hidden="true" />
                <span>Use selected pin</span>
              </button>
            )}
          </div>
          <PlaceAutocompleteInput
            compact
            ariaLabel="Origin location"
            value={originName}
            placeholder="Search origin"
            onChange={onOriginChange}
            onSelectPlace={(p) => {
              onOriginChange(p.name);
              onSelectOriginPlace?.(p);
            }}
          />
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-medium text-[#d1d5db]">Destination</span>
          <PlaceAutocompleteInput
            compact
            ariaLabel="Destination location"
            value={destName}
            placeholder="Search destination"
            onChange={onDestChange}
            onSelectPlace={(p) => {
              onDestChange(p.name);
              onSelectDestPlace?.(p);
            }}
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-medium text-[#d1d5db]">Vehicle type</span>
        <div className="grid grid-cols-2 gap-1.5">
          {VEHICLES.map(({ id, label, Icon }) => (
            <GlassChip
              key={id}
              selected={vehicle === id}
              onClick={() => onVehicleChange(id)}
            >
              <Icon size={13} aria-hidden="true" />
              <span>{label}</span>
            </GlassChip>
          ))}
        </div>
        <span className="text-[11px] text-[#9ca3af]">{activeVehCfg.assumptionNote}</span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <LiquidMetalButton
          label={isRouting ? "Checking..." : "Find routes"}
          loading={isRouting}
          width={168}
          labelColor="#D1D5DB"
          lowData={lowDataMode}
          onClick={onFindRoutes}
        />
        {routes.length > 0 && selectedRoute && onStartNavigation && (
          <button
            type="button"
            onClick={onStartNavigation}
            className="lm-focus-ring inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-full border border-[#38bdf8]/70 bg-gradient-to-b from-[#0a84ff] to-[#0066cc] px-5 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_8px_20px_rgba(10,132,255,0.35)] transition-all hover:brightness-110 active:scale-[0.98]"
          >
            <Navigation size={14} aria-hidden="true" />
            <span>Start</span>
          </button>
        )}
        {routes.length > 0 && onCancelRoute && (
          <MetalButtonSecondary
            type="button"
            onClick={onCancelRoute}
            className="min-h-[46px] px-4 text-xs"
          >
            Cancel route
          </MetalButtonSecondary>
        )}
      </div>

      {routes.length > 0 && (
        <div className="flex flex-col gap-2 border-t border-white/10 pt-3">
          {routes.map((rt) => {
            const selected = rt.id === (selectedRoute?.id ?? null);
            const issueCount = rt.hazards?.length ?? 0;
            return (
              <button
                key={rt.id}
                type="button"
                aria-pressed={selected}
                onClick={() => onSelectRoute(rt.id)}
                className={`lm-focus-ring flex flex-col gap-1 rounded-2xl border p-3.5 text-left backdrop-blur-xl transition-all duration-200 ${
                  selected
                    ? "border-[#38bdf8]/75 bg-gradient-to-b from-[#0a84ff]/20 to-[#0a84ff]/08 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_10px_22px_rgba(0,0,0,0.35)]"
                    : "border-white/15 bg-white/[0.04] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] hover:border-white/30 hover:bg-white/[0.08]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#f5f5f7]">{rt.label}</span>
                  <RiskBadge level={rt.riskLevel} compact />
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#d1d5db]">
                  <span className="inline-flex items-center gap-1">
                    <Clock size={11} className="text-[#64d2ff]" aria-hidden="true" />
                    <span>{rt.durationMin} min</span>
                  </span>
                  <span>{rt.distanceKm.toFixed(1)} km</span>
                  {rt.floodExposurePct !== undefined && (
                    <span className="text-[#9ca3af]">{rt.floodExposurePct}% exposed</span>
                  )}
                  {issueCount > 0 && (
                    <span className="inline-flex items-center gap-1 text-[#fbbf24]">
                      <AlertTriangle size={11} aria-hidden="true" />
                      <span>{issueCount} issue(s)</span>
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#9ca3af]">{rt.reason}</p>
              </button>
            );
          })}

          {selectedRoute?.hazards && selectedRoute.hazards.length > 0 && (
            <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-3 text-[11px] backdrop-blur-xl">
              <div className="mb-1.5 font-semibold text-[#f5f5f7]">
                Issues highlighted on selected route
              </div>
              <ul className="space-y-1 text-[#d1d5db]">
                {selectedRoute.hazards.slice(0, 4).map((h, i) => (
                  <li key={`${h.lng}-${h.lat}-${i}`} className="flex items-center justify-between gap-2">
                    <span className="truncate">{h.label}</span>
                    <RiskBadge level={h.level} compact />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <p className="text-[11px] text-[#9ca3af]">
        Never guaranteed safe — always verify road conditions locally.
      </p>
    </GlassPanel>
  );
}
