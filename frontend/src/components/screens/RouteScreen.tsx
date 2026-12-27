import { AlertTriangle, ArrowLeft, Bike, Car, Clock, LocateFixed, Siren, Truck, X } from "lucide-react";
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
import type { RouteHazardMarker } from "@/engine/routeRiskEngine";

export type VehicleKind = "two_wheeler" | "car" | "suv_bus" | "ambulance";

export interface RouteComparisonCard {
  id: string;
  label: string;
  durationMin: number;
  distanceKm: number;
  riskLevel: RiskLevel;
  reason: string;
  hazards?: RouteHazardMarker[];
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
}

const VEHICLES: Array<{ id: VehicleKind; label: string; Icon: typeof Car }> = [
  { id: "two_wheeler", label: "Two-wheeler", Icon: Bike },
  { id: "car", label: "Car", Icon: Car },
  { id: "suv_bus", label: "SUV / Bus", Icon: Truck },
  { id: "ambulance", label: "Ambulance", Icon: Siren },
];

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
}: RouteScreenProps) {
  const activeVehCfg = VEHICLE_ROUTING_CONFIG[vehicle];
  const selectedRoute = routes.find((r) => r.id === selectedRouteId) || routes[0] || null;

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
                className="lm-focus-ring flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-[#16161d] text-[#d1d5db] transition-colors hover:border-[#64d2ff]/60 hover:bg-white/10 hover:text-[#f5f5f7]"
              >
                <ArrowLeft size={16} aria-hidden="true" />
              </button>
            )}
            <h2 className="truncate font-display text-base font-semibold text-[#f5f5f7]">
              Lower-predicted-risk route
            </h2>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <span className="rounded-full border border-white/15 bg-[#16161d] px-2.5 py-0.5 text-[10px] text-[#d1d5db]">
              Rain: {activeRainMmHr.toFixed(1)} mm/hr
            </span>
            {onGoBack && (
              <button
                type="button"
                onClick={onGoBack}
                title="Close directions"
                aria-label="Close directions"
                className="lm-focus-ring flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-[#16161d] text-[#d1d5db] transition-colors hover:border-[#64d2ff]/60 hover:bg-white/10 hover:text-[#f5f5f7]"
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
        <p className="mt-1 text-[11px] text-[#d1d5db]">
          Choose any route card or line on the map to inspect flagged flood-prone stretches.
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
                className="inline-flex items-center gap-1 rounded-full bg-[#16161d] px-2 py-0.5 text-[10px] font-medium text-[#64d2ff] hover:bg-[#1e2d3b]"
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
          width={176}
          labelColor="#D1D5DB"
          lowData={lowDataMode}
          onClick={onFindRoutes}
        />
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
                className={`lm-focus-ring flex flex-col gap-1 rounded-xl border p-3 text-left transition-colors ${
                  selected
                    ? "border-[#64d2ff] bg-[#142938]"
                    : "border-white/15 bg-[#121217] hover:border-white/30 hover:bg-[#191922]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#f5f5f7]">{rt.label}</span>
                  <RiskBadge level={rt.riskLevel} compact />
                </div>
                <div className="flex items-center gap-3 text-[11px] text-[#d1d5db]">
                  <span className="inline-flex items-center gap-1">
                    <Clock size={11} aria-hidden="true" />
                    <span>{rt.durationMin} min</span>
                  </span>
                  <span>{rt.distanceKm.toFixed(1)} km</span>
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
            <div className="rounded-xl border border-white/10 bg-[#121217] p-2.5 text-[11px]">
              <div className="mb-1 font-semibold text-[#f5f5f7]">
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
