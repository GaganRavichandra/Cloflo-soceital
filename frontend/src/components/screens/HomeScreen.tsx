import { Compass, MapPin } from "lucide-react";
import { GlassPanel, LiquidMetalButton, MetalButtonSecondary } from "@/components/ui";

export interface HomeScreenProps {
  lowDataMode: boolean;
  isLocating: boolean;
  locationError: string | null;
  asOfTime: string;
  searchQuery?: string;
  onSearchQueryChange?: (q: string) => void;
  onCheckMyArea: () => void;
  onSelectPresetArea?: (name: string, coords: [number, number]) => void;
  onOpenRoute: () => void;
}

export function HomeScreen({
  lowDataMode,
  isLocating,
  locationError,
  asOfTime,
  onCheckMyArea,
  onOpenRoute,
}: HomeScreenProps) {
  return (
    <GlassPanel className="flex flex-col gap-3.5 p-4 sm:p-5">
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <h1 className="font-display text-lg font-semibold tracking-tight text-[#f5f5f7]">
            Rain → Risk → Action
          </h1>
          <span className="shrink-0 rounded-full border border-white/15 bg-[#16161d] px-2.5 py-0.5 text-[10px] font-medium text-[#d1d5db]">
            Forecast · {asOfTime}
          </span>
        </div>
        <p className="text-xs leading-relaxed text-[#d1d5db]">
          Inspect 3-hour street waterlogging forecasts, flooded 3D building risk, and lower-risk commuter routes across Bengaluru.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <LiquidMetalButton
          label={isLocating ? "Checking..." : "Check my area"}
          loading={isLocating}
          width={158}
          labelColor="#D1D5DB"
          lowData={lowDataMode}
          onClick={onCheckMyArea}
        />
        <MetalButtonSecondary onClick={onOpenRoute}>
          <Compass size={15} aria-hidden="true" />
          <span>Plan route</span>
        </MetalButtonSecondary>
      </div>

      {locationError && (
        <div
          role="status"
          className="rounded-xl border border-[#f59e0b]/40 bg-[#f59e0b]/10 px-3 py-2 text-xs text-[#fcd34d]"
        >
          {locationError}
        </div>
      )}

      <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#141419] px-3 py-2 text-[11px] text-[#d1d5db]">
        <MapPin size={13} className="shrink-0 text-[#64d2ff]" aria-hidden="true" />
        <span>Use the top-left search bar or click anywhere on the map to inspect a neighbourhood.</span>
      </div>

      <p className="text-[11px] text-[#9ca3af]">
        Estimated risk (terrain + drains + forecast), not an official warning.
      </p>
    </GlassPanel>
  );
}
