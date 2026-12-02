import { Droplets, MapPin, ShieldAlert } from "lucide-react";
import { GlassPanel } from "./GlassPanel";
import { RiskBadge, type RiskLevel } from "./RiskBadge";

const LEVELS: RiskLevel[] = ["Low", "Moderate", "High", "Severe"];

export interface LegendProps {
  showDrains?: boolean;
  showReports?: boolean;
  onToggleDrains?: () => void;
  onToggleReports?: () => void;
}

export function Legend({
  showDrains = false,
  showReports = true,
  onToggleDrains,
  onToggleReports,
}: LegendProps) {
  return (
    <GlassPanel className="flex flex-col gap-2 px-3 py-2.5 text-[11px]">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 font-semibold text-[#d1d5db]">Estimated risk:</span>
        {LEVELS.map((lvl) => (
          <RiskBadge key={lvl} level={lvl} compact />
        ))}
      </div>
      {(onToggleDrains || onToggleReports) && (
        <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-2">
          {onToggleDrains && (
            <button
              type="button"
              onClick={onToggleDrains}
              aria-pressed={showDrains}
              className={`lm-focus-ring inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium ${
                showDrains
                  ? "border-[#64d2ff] bg-[#163142] text-[#f5f5f7]"
                  : "border-white/15 bg-[#16161d] text-[#d1d5db] hover:bg-[#22222b]"
              }`}
            >
              <Droplets size={12} aria-hidden="true" />
              <span>Stormwater drains (mapped only)</span>
            </button>
          )}
          {onToggleReports && (
            <button
              type="button"
              onClick={onToggleReports}
              aria-pressed={showReports}
              className={`lm-focus-ring inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium ${
                showReports
                  ? "border-[#64d2ff] bg-[#163142] text-[#f5f5f7]"
                  : "border-white/15 bg-[#16161d] text-[#d1d5db] hover:bg-[#22222b]"
              }`}
            >
              <MapPin size={12} aria-hidden="true" />
              <span>Citizen reports</span>
            </button>
          )}
          <span className="inline-flex items-center gap-1 text-[#9ca3af]">
            <ShieldAlert size={12} aria-hidden="true" />
            <span>Not an official warning</span>
          </span>
        </div>
      )}
    </GlassPanel>
  );
}
