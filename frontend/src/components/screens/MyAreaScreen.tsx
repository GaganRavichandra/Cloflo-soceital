import { Building2, Clock, Droplets, MapPin, Navigation } from "lucide-react";
import { GlassChip, GlassPanel, GlassSlider, MetalButtonSecondary, RiskBadge, type RiskLevel } from "@/components/ui";
import type { BlockSimulationStats } from "@/components/map/BengaluruMapView";

export interface MyAreaScreenProps {
  areaLabel: string;
  asOfTime: string;
  isDelayed?: boolean;
  whatIfMmHr: number;
  forecastPeakMmHr: number;
  selectedHourIdx?: number | "peak";
  onSelectHourIdx?: (idx: number | "peak") => void;
  blockSimStats?: BlockSimulationStats | null;
  onWhatIfChange: (mmHr: number) => void;
  onResetToForecast: () => void;
  overallLevel: RiskLevel;
  peakWindow: string;
  hourlyStrip: Array<{ label: string; mmHr: number; level: RiskLevel }>;
  topSpots: Array<{ name: string; distanceM: number; level: RiskLevel }>;
  actionLine: string;
  onPlanRouteFromHere: () => void;
}

const PRESETS = [
  { label: "Light (10 mm/hr)", mmHr: 10 },
  { label: "Heavy (40 mm/hr)", mmHr: 40 },
  { label: "Extreme (85 mm/hr)", mmHr: 85 },
];

export function MyAreaScreen({
  areaLabel,
  asOfTime,
  isDelayed = false,
  whatIfMmHr,
  forecastPeakMmHr,
  selectedHourIdx = "peak",
  onSelectHourIdx,
  blockSimStats = null,
  onWhatIfChange,
  onResetToForecast,
  overallLevel,
  peakWindow,
  hourlyStrip,
  topSpots,
  actionLine,
  onPlanRouteFromHere,
}: MyAreaScreenProps) {
  const isOverride = Math.abs(whatIfMmHr - forecastPeakMmHr) >= 1;

  return (
    <GlassPanel className="flex flex-col gap-3 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] text-[#9ca3af]">
            <MapPin size={12} aria-hidden="true" />
            <span>{areaLabel}</span>
          </div>
          <h2 className="font-display mt-0.5 text-base font-semibold text-[#f5f5f7]">
            Next 3 hours: {overallLevel} risk
          </h2>
          <p className="text-[11px] text-[#d1d5db]">
            Peak expected in {peakWindow} · Forecast (model), as of {asOfTime}
            {isDelayed ? " (delayed)" : ""}
          </p>
        </div>
        <RiskBadge level={overallLevel} />
      </div>

      {/* Interactive 3-hour forecast cards (also switches 1 km 3D flood simulation hour) */}
      <div className="grid grid-cols-3 gap-2">
        {hourlyStrip.map((h, idx) => {
          const activeCard = !isOverride && (selectedHourIdx === idx || (selectedHourIdx === "peak" && h.mmHr === forecastPeakMmHr));
          return (
            <button
              key={h.label}
              type="button"
              onClick={() => onSelectHourIdx?.(idx)}
              className={`lm-focus-ring flex flex-col gap-1 rounded-xl border p-2.5 text-left transition-colors ${
                activeCard
                  ? "border-[#64d2ff]/70 bg-[#142634]"
                  : "border-white/10 bg-[#121217]/90 hover:border-white/25"
              }`}
            >
              <span className="flex items-center gap-1 text-[11px] text-[#9ca3af]">
                <Clock size={11} aria-hidden="true" />
                <span>{h.label}</span>
              </span>
              <span className="text-xs font-semibold tabular-nums text-[#f5f5f7]">
                {h.mmHr.toFixed(1)} mm/hr
              </span>
              <RiskBadge level={h.level} compact />
            </button>
          );
        })}
      </div>

      {/* Live 1 km x 1 km 3D block & building simulation readout */}
      {blockSimStats && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/45 px-3 py-2 text-[11px] text-[#d1d5db]">
          <span className="inline-flex items-center gap-1.5">
            <Droplets size={12} className="text-[#38bdf8]" aria-hidden="true" />
            <span>1 km block peak depth: <strong className="text-[#f5f5f7]">{blockSimStats.maxDepthM.toFixed(2)} m</strong></span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Building2 size={12} className="text-[#f59e0b]" aria-hidden="true" />
            <span><strong className="text-[#f5f5f7]">{blockSimStats.buildingsAtRisk}</strong> 3D buildings flagged</span>
          </span>
        </div>
      )}

      {/* Plain action line */}
      <div className="rounded-xl border border-[#64d2ff]/30 bg-[#64d2ff]/10 px-3 py-2 text-xs text-[#f5f5f7]">
        {actionLine}
      </div>

      {/* Top 3 nearby risky spots */}
      <div className="flex flex-col gap-1.5">
        <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[#d1d5db]">
          Nearest higher-risk spots (within 1.5 km)
        </h3>
        {topSpots.length === 0 ? (
          <p className="text-xs text-[#9ca3af]">No elevated spots flagged within 1.5 km.</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {topSpots.map((spot) => (
              <li
                key={spot.name}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/35 px-3 py-2 text-xs"
              >
                <span className="truncate text-[#f5f5f7]">{spot.name}</span>
                <span className="flex shrink-0 items-center gap-2">
                  <span className="text-[11px] text-[#9ca3af]">{spot.distanceM} m</span>
                  <RiskBadge level={spot.level} compact />
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* What-if rain slider */}
      <div className="flex flex-col gap-2.5 rounded-2xl border border-white/12 bg-white/[0.03] p-3 backdrop-blur-xl">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#f5f5f7]">What-if rain intensity</span>
          {isOverride && (
            <button
              type="button"
              onClick={onResetToForecast}
              className="lm-focus-ring rounded-full border border-[#38bdf8]/45 bg-[#0a84ff]/18 px-2.5 py-1 text-[11px] font-medium text-[#7dd3fc] backdrop-blur-md transition-colors hover:bg-[#0a84ff]/28"
            >
              Reset to forecast ({Math.round(forecastPeakMmHr)} mm/hr)
            </button>
          )}
        </div>
        <GlassSlider
          label="Rainfall assumption"
          value={whatIfMmHr}
          min={0}
          max={120}
          step={5}
          helperText="See which areas go under if the rain gets worse. Use it to plan ahead."
          onChange={onWhatIfChange}
        />
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <GlassChip
              key={p.label}
              selected={whatIfMmHr === p.mmHr}
              onClick={() => onWhatIfChange(p.mmHr)}
            >
              {p.label}
            </GlassChip>
          ))}
        </div>
      </div>

      <MetalButtonSecondary onClick={onPlanRouteFromHere} className="w-full">
        <Navigation size={14} aria-hidden="true" />
        <span>Find lower-risk route from here</span>
      </MetalButtonSecondary>

      <p className="text-[11px] text-[#9ca3af]">
        Estimated risk (terrain + drains + forecast), not an official warning.
      </p>
    </GlassPanel>
  );
}
