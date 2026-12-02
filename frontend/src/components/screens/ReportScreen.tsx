import { Car, CheckCircle2, Droplets, MapPin, ShieldAlert } from "lucide-react";
import { GlassChip, GlassPanel, LiquidMetalButton, MetalButtonSecondary } from "@/components/ui";

export type DepthBucket = "lt_10" | "10_30" | "gt_30";
export type ReportKind = "waterlogging" | "blocked_drain";

export interface CommunityReportItem {
  id: string;
  lat: number;
  lng: number;
  type: ReportKind;
  depthBucket: DepthBucket;
  vehicleStuck: boolean;
  confirmCount: number;
  clearCount: number;
  confirmed: boolean;
  expiresAt: string;
}

export interface ReportScreenProps {
  enabled: boolean;
  lowDataMode: boolean;
  pinCoords: [number, number] | null;
  reportType: ReportKind;
  depthBucket: DepthBucket;
  vehicleStuck: boolean;
  isSubmitting: boolean;
  statusMessage: string | null;
  reports: CommunityReportItem[];
  onTypeChange: (t: ReportKind) => void;
  onDepthChange: (d: DepthBucket) => void;
  onVehicleStuckChange: (v: boolean) => void;
  onUseGpsPin: () => void;
  onSubmit: () => void;
  onConfirmReport: (id: string) => void;
  onClearReport: (id: string) => void;
}

const DEPTH_BUCKETS: Array<{ id: DepthBucket; label: string }> = [
  { id: "lt_10", label: "Under 10 cm" },
  { id: "10_30", label: "10–30 cm" },
  { id: "gt_30", label: "Over 30 cm" },
];

export function ReportScreen({
  enabled,
  lowDataMode,
  pinCoords,
  reportType,
  depthBucket,
  vehicleStuck,
  isSubmitting,
  statusMessage,
  reports,
  onTypeChange,
  onDepthChange,
  onVehicleStuckChange,
  onUseGpsPin,
  onSubmit,
  onConfirmReport,
  onClearReport,
}: ReportScreenProps) {
  if (!enabled) {
    return (
      <GlassPanel className="flex flex-col gap-2 p-4 sm:p-5">
        <h2 className="font-display text-base font-semibold text-[#f5f5f7]">
          Community reports paused
        </h2>
        <p className="text-xs text-[#d1d5db]">
          Citizen reporting is currently disabled by configuration (`REPORTS_ENABLED=false`). Risk predictions and routing continue working normally.
        </p>
      </GlassPanel>
    );
  }

  return (
    <GlassPanel className="flex flex-col gap-3.5 p-4 sm:p-5">
      <div>
        <h2 className="font-display text-base font-semibold text-[#f5f5f7]">
          Report street waterlogging or blocked drain
        </h2>
        <p className="text-[11px] text-[#d1d5db]">
          Unverified community signal — requires 2 confirmations from separate devices to influence risk or routing. Auto-expires in 6 hours.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <GlassChip
          selected={reportType === "waterlogging"}
          onClick={() => onTypeChange("waterlogging")}
        >
          <Droplets size={13} aria-hidden="true" />
          <span>Street waterlogging</span>
        </GlassChip>
        <GlassChip
          selected={reportType === "blocked_drain"}
          onClick={() => onTypeChange("blocked_drain")}
        >
          <ShieldAlert size={13} aria-hidden="true" />
          <span>Blocked / clogged drain</span>
        </GlassChip>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-medium text-[#d1d5db]">Water depth</span>
        <div className="grid grid-cols-3 gap-1.5">
          {DEPTH_BUCKETS.map((b) => (
            <GlassChip
              key={b.id}
              selected={depthBucket === b.id}
              onClick={() => onDepthChange(b.id)}
            >
              {b.label}
            </GlassChip>
          ))}
        </div>
      </div>

      <label className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-black/40 px-3 text-xs text-[#d1d5db]">
        <input
          type="checkbox"
          checked={vehicleStuck}
          onChange={(e) => onVehicleStuckChange(e.target.checked)}
          className="h-4 w-4"
        />
        <Car size={14} aria-hidden="true" />
        <span>Vehicle stuck / road blocked</span>
      </label>

      <div className="flex items-center justify-between gap-2 rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs">
        <span className="flex items-center gap-1.5 text-[#d1d5db]">
          <MapPin size={13} className="text-[#64d2ff]" aria-hidden="true" />
          <span>
            {pinCoords
              ? `${pinCoords[1].toFixed(4)}°N, ${pinCoords[0].toFixed(4)}°E`
              : "Click map or use GPS"}
          </span>
        </span>
        <MetalButtonSecondary onClick={onUseGpsPin} className="!min-h-[36px] !px-3 text-xs">
          Use GPS
        </MetalButtonSecondary>
      </div>

      <LiquidMetalButton
        label={isSubmitting ? "Sending..." : "Report flooding"}
        loading={isSubmitting}
        disabled={!pinCoords}
        width={172}
        labelColor="#D1D5DB"
        lowData={lowDataMode}
        onClick={onSubmit}
      />

      {statusMessage && (
        <div
          role="status"
          className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-[#f5f5f7]"
        >
          {statusMessage}
        </div>
      )}

      <div className="flex flex-col gap-2 border-t border-white/10 pt-3">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-[#d1d5db]">
          Active nearby signals ({reports.length})
        </span>
        {reports.slice(0, 5).map((r) => (
          <div
            key={r.id}
            className="flex flex-col gap-1.5 rounded-xl border border-white/10 bg-black/40 p-2.5 text-xs"
          >
            <div className="flex items-center justify-between">
              <span className="font-medium text-[#f5f5f7]">
                {r.type === "blocked_drain" ? "Blocked drain" : "Waterlogging"} ·{" "}
                {DEPTH_BUCKETS.find((b) => b.id === r.depthBucket)?.label}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  r.confirmed
                    ? "bg-[#f97316]/25 text-[#fdba74]"
                    : "bg-white/10 text-[#9ca3af]"
                }`}
              >
                {r.confirmed ? `Confirmed (${r.confirmCount})` : `Unverified (${r.confirmCount}/2)`}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onConfirmReport(r.id)}
                className="lm-focus-ring inline-flex min-h-[36px] items-center gap-1 rounded-full border border-white/15 bg-[#16161d] px-2.5 text-[11px] text-[#d1d5db] hover:border-[#64d2ff] hover:bg-[#1f2933]"
              >
                <CheckCircle2 size={12} aria-hidden="true" />
                <span>Still flooded ({r.confirmCount})</span>
              </button>
              <button
                type="button"
                onClick={() => onClearReport(r.id)}
                className="lm-focus-ring inline-flex min-h-[36px] items-center gap-1 rounded-full border border-white/15 bg-[#16161d] px-2.5 text-[11px] text-[#d1d5db] hover:border-white/40 hover:bg-[#22222b]"
              >
                <span>Cleared ({r.clearCount}/2)</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </GlassPanel>
  );
}
