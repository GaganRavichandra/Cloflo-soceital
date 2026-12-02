import { AlertTriangle, Building2, Droplets, HelpCircle, RotateCcw } from "lucide-react";
import { GlassChip, GlassPanel, GlassSlider } from "@/components/ui";
import type { HarvestFootprintStats } from "@/components/map/BengaluruMapView";
import { MAX_STORABLE_RAIN_MM } from "@/engine/rwhCalculator";

export type RoofMaterialKind = "rcc" | "metal" | "tiles";

export interface HarvestScreenProps {
  roofAreaSqM: number;
  roofType: RoofMaterialKind;
  stormMm: number;
  liveRainMmHr?: number;
  asOfTime?: string;
  isDemoPreset?: boolean;
  isRoofFrom3DBuildings?: boolean;
  adoptionPct: number;
  annualLiters: number;
  stormLiters: number;
  overflowRunoffLiters?: number;
  isOverflowing?: boolean;
  wardHeldLiters: number;
  tankLiters: number;
  rechargePitsSuggested?: number;
  bwssbRuleSummary?: string;
  illustrativePenalty50?: number;
  illustrativePenalty100?: number;
  tankerEquivalents6kL?: number;
  harvestFootprints?: HarvestFootprintStats | null;
  onRoofAreaChange: (v: number) => void;
  onRevertRoofTo3D?: () => void;
  onRoofTypeChange: (t: RoofMaterialKind) => void;
  onSelectDemoPreset?: (mm: number) => void;
  onRevertToLive?: () => void;
  onStormMmChange: (v: number) => void;
  onAdoptionPctChange: (v: number) => void;
}

const MATERIALS: Array<{ id: RoofMaterialKind; label: string }> = [
  { id: "rcc", label: "RCC Concrete" },
  { id: "metal", label: "Metal Sheet" },
  { id: "tiles", label: "Clay Tiles" },
];

const DEMO_PRESETS = [
  { label: "Light 15 mm", mm: 15 },
  { label: "Moderate 35 mm", mm: 35 },
  { label: "Flood 75 mm", mm: 75 },
  { label: "Cloudburst 100 mm", mm: 100 },
];

export function HarvestScreen({
  roofAreaSqM,
  roofType,
  stormMm,
  liveRainMmHr = 0,
  asOfTime = "",
  isDemoPreset = false,
  isRoofFrom3DBuildings = false,
  adoptionPct,
  annualLiters,
  stormLiters,
  overflowRunoffLiters = 0,
  isOverflowing = false,
  wardHeldLiters,
  tankLiters,
  rechargePitsSuggested = 1,
  bwssbRuleSummary,
  illustrativePenalty50 = 400,
  illustrativePenalty100 = 800,
  tankerEquivalents6kL,
  harvestFootprints = null,
  onRoofAreaChange,
  onRevertRoofTo3D,
  onRoofTypeChange,
  onSelectDemoPreset,
  onRevertToLive,
  onAdoptionPctChange,
}: HarvestScreenProps) {
  const effectiveCoeff = roofType === "metal" ? 0.9 : roofType === "tiles" ? 0.75 : 0.85;
  const blockStorableMm = Math.min(stormMm, MAX_STORABLE_RAIN_MM);
  const blockOverflowMm = Math.max(0, stormMm - MAX_STORABLE_RAIN_MM);
  const blockRoofStoredL = harvestFootprints?.totalRoofAreaSqM
    ? Math.round(blockStorableMm * harvestFootprints.totalRoofAreaSqM * effectiveCoeff * 0.9)
    : null;
  const blockRoofOverflowL =
    harvestFootprints?.totalRoofAreaSqM && blockOverflowMm > 0
      ? Math.round(blockOverflowMm * harvestFootprints.totalRoofAreaSqM)
      : 0;

  return (
    <GlassPanel className="flex flex-col gap-3 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <Droplets size={16} className="shrink-0 text-[#64d2ff]" aria-hidden="true" />
          <div>
            <h2 className="font-display text-base font-semibold text-[#f5f5f7]">
              Rainwater Harvesting &amp; Runoff
            </h2>
            <p className="text-[11px] text-[#d1d5db]">
              {isDemoPreset
                ? `Demo preset active: ${stormMm} mm/hr`
                : `Live forecast: ${liveRainMmHr.toFixed(1)} mm/hr${asOfTime ? ` (as of ${asOfTime})` : ""}`}
            </p>
          </div>
        </div>
        {isDemoPreset && onRevertToLive && (
          <button
            type="button"
            onClick={onRevertToLive}
            className="lm-focus-ring inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-full border border-[#64d2ff]/50 bg-[#142634] px-2.5 text-[11px] font-medium text-[#64d2ff] hover:bg-[#193346]"
          >
            <RotateCcw size={11} aria-hidden="true" />
            <span>Revert to live</span>
          </button>
        )}
      </div>

      {/* Demo presets selector (only overrides live data when chosen) */}
      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-medium text-[#d1d5db]">
          Rainfall source (live by default · optional demo presets)
        </span>
        <div className="flex flex-wrap gap-1.5">
          {DEMO_PRESETS.map((p) => (
            <GlassChip
              key={p.label}
              selected={isDemoPreset && stormMm === p.mm}
              onClick={() => onSelectDemoPreset?.(p.mm)}
              className="!min-h-[34px] !px-2.5 !text-[11px]"
            >
              {p.label}
            </GlassChip>
          ))}
        </div>
      </div>

      {/* > 50 mm Flood Saturation & Un-storable Overflow Alert */}
      {isOverflowing && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-[#ef4444]/50 bg-[#ef4444]/15 p-3 text-xs text-[#fca5a5]"
        >
          <AlertTriangle size={15} className="mt-0.5 shrink-0 text-[#ef4444]" aria-hidden="true" />
          <div>
            <strong className="text-[#fef2f2]">
              Exceeds {MAX_STORABLE_RAIN_MM} mm storage limit — flood runoff cannot be stored
            </strong>
            <p className="mt-0.5 text-[11px] leading-relaxed">
              Filters and roof storage saturate above {MAX_STORABLE_RAIN_MM} mm. Only{" "}
              <strong className="text-[#f5f5f7]">{stormLiters.toLocaleString("en-IN")} L</strong>{" "}
              (first {MAX_STORABLE_RAIN_MM} mm) can be stored;{" "}
              <strong className="text-[#f5f5f7]">
                {overflowRunoffLiters.toLocaleString("en-IN")} L
              </strong>{" "}
              runs straight off the roof into street floodwaters.
            </p>
          </div>
        </div>
      )}

      {harvestFootprints && harvestFootprints.buildingCount > 0 && (
        <div className="rounded-xl border border-[#38bdf8]/40 bg-[#112432] p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#f5f5f7]">
              <Building2 size={14} className="text-[#38bdf8]" aria-hidden="true" />
              <span>
                1 km block: {harvestFootprints.buildingCount.toLocaleString("en-IN")} buildings
              </span>
            </span>
            <span className="text-[11px] font-medium text-[#64d2ff]">
              {harvestFootprints.totalRoofAreaSqM.toLocaleString("en-IN")} m²
            </span>
          </div>
          {blockRoofStoredL !== null && (
            <p className="mt-1 text-[11px] text-[#d1d5db]">
              Highlighted rooftops store{" "}
              <strong className="text-[#f5f5f7]">{blockRoofStoredL.toLocaleString("en-IN")} L</strong>
              {blockRoofOverflowL > 0
                ? ` (${blockRoofOverflowL.toLocaleString("en-IN")} L overflows >50 mm)`
                : " at current rainfall"}
              . Click anywhere on map to inspect another block.
            </p>
          )}
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-[#d1d5db]">
            {isRoofFrom3DBuildings
              ? "3D building roof area (measured)"
              : "Roof area / capacity (demo override)"}
          </span>
          {!isRoofFrom3DBuildings && harvestFootprints && harvestFootprints.totalRoofAreaSqM > 0 && onRevertRoofTo3D && (
            <button
              type="button"
              onClick={onRevertRoofTo3D}
              className="lm-focus-ring inline-flex items-center gap-1 rounded-full border border-[#38bdf8]/40 bg-[#112432] px-2 py-0.5 text-[10px] font-medium text-[#64d2ff] hover:bg-[#183448]"
            >
              <RotateCcw size={10} aria-hidden="true" />
              <span>Use 3D buildings ({harvestFootprints.totalRoofAreaSqM.toLocaleString("en-IN")} m²)</span>
            </button>
          )}
        </div>
        <GlassSlider
          label="Harvesting capacity area"
          value={roofAreaSqM}
          min={40}
          max={Math.max(
            2000,
            Math.ceil(Math.max(roofAreaSqM, harvestFootprints?.totalRoofAreaSqM || 0) * 1.5 / 500) * 500,
          )}
          step={
            Math.max(roofAreaSqM, harvestFootprints?.totalRoofAreaSqM || 0) > 4000 ? 100 : 20
          }
          unit="m²"
          onChange={onRoofAreaChange}
        />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {MATERIALS.map((m) => (
          <GlassChip
            key={m.id}
            selected={roofType === m.id}
            onClick={() => onRoofTypeChange(m.id)}
          >
            {m.label}
          </GlassChip>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-white/10 bg-black/40 p-2.5">
          <div className="text-[11px] text-[#9ca3af]">Annual yield</div>
          <div className="text-sm font-semibold tabular-nums text-[#f5f5f7]">
            {annualLiters.toLocaleString("en-IN")} L
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-black/40 p-2.5">
          <div className="text-[11px] text-[#9ca3af]">
            {isOverflowing ? "Stored (<=50 mm)" : "Stored now"}
          </div>
          <div className="text-sm font-semibold tabular-nums text-[#f5f5f7]">
            {stormLiters.toLocaleString("en-IN")} L
          </div>
          {isOverflowing && (
            <div className="text-[10px] text-[#fca5a5]">
              +{overflowRunoffLiters.toLocaleString("en-IN")} L runoff
            </div>
          )}
        </div>
        <div className="rounded-xl border border-white/10 bg-black/40 p-2.5">
          <div className="text-[11px] text-[#9ca3af]">Sump / pit guide</div>
          <div className="text-sm font-semibold tabular-nums text-[#f5f5f7]">
            {tankLiters.toLocaleString("en-IN")} L
          </div>
          <div className="text-[10px] text-[#9ca3af]">~{rechargePitsSuggested} recharge pit(s)</div>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-black/35 p-3 text-xs">
        <div className="mb-2 font-semibold text-[#f5f5f7]">Neighbourhood ward impact (estimate)</div>
        <GlassSlider
          label="Properties harvesting"
          value={adoptionPct}
          min={5}
          max={100}
          step={5}
          unit="%"
          onChange={onAdoptionPctChange}
        />
        <p className="mt-2 text-[#d1d5db]">
          If {adoptionPct}% of properties in this ward (~1,200 homes) harvested at {blockStorableMm.toFixed(0)} mm storable cap, held back ={" "}
          <strong className="text-[#f5f5f7]">{wardHeldLiters.toLocaleString("en-IN")} L</strong>
          {typeof tankerEquivalents6kL === "number" && tankerEquivalents6kL > 0
            ? ` (~${tankerEquivalents6kL.toLocaleString("en-IN")} x 6,000 L tankers)`
            : ""}
          .
        </p>
      </div>

      {bwssbRuleSummary && (
        <div className="rounded-xl border border-white/10 bg-black/35 p-3 text-xs text-[#d1d5db]">
          <div className="mb-1 font-semibold text-[#f5f5f7]">BWSSB compliance &amp; surcharge note</div>
          <p>{bwssbRuleSummary}</p>
          <p className="mt-1 text-[11px] text-[#9ca3af]">
            Illustrative surcharge on ₹800/mo water+sanitary bill: ₹{illustrativePenalty50}/mo (50%) to ₹{illustrativePenalty100}/mo (100%) vs collecting ~{annualLiters.toLocaleString("en-IN")} L/yr on-site.
          </p>
        </div>
      )}

      <details className="rounded-xl border border-white/10 bg-black/30 p-3 text-[11px] text-[#d1d5db]">
        <summary className="flex cursor-pointer items-center gap-1.5 font-semibold text-[#f5f5f7]">
          <HelpCircle size={13} aria-hidden="true" />
          <span>How we calculate &amp; 50 mm overflow threshold</span>
        </summary>
        <p className="mt-2 leading-relaxed">
          Stored (L) = min(Rainfall, 50 mm) × Roof area (m²) × Material coeff × 0.90 filter efficiency. Above 50 mm, domestic roof storage saturates and excess runs off directly into stormwater drains/streets. Check BWSSB for current tariff &amp; penalty rates.
        </p>
      </details>
    </GlassPanel>
  );
}
