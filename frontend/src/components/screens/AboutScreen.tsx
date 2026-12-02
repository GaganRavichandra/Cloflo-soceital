import { AlertTriangle, BookOpen } from "lucide-react";
import { GlassPanel } from "@/components/ui";

export interface AboutScreenProps {
  hotspotCapturePct?: number | null;
  cityHighSeverePct?: number | null;
}

export function AboutScreen({
  hotspotCapturePct = null,
  cityHighSeverePct = null,
}: AboutScreenProps) {
  return (
    <GlassPanel className="flex flex-col gap-3.5 p-4 sm:p-5 text-xs leading-relaxed text-[#d1d5db]">
      <div className="flex items-center gap-2">
        <BookOpen size={16} className="text-[#64d2ff]" aria-hidden="true" />
        <h2 className="font-display text-base font-semibold text-[#f5f5f7]">
          About the model &amp; data limits
        </h2>
      </div>

      <p>
        bits2wave estimates street waterlogging risk by combining precomputed terrain lowness, mapped stormwater drain proximity, water-body proximity, published flood hotspots, and 3-hour weather forecasts or a chosen what-if rainfall intensity.
      </p>

      <div className="rounded-xl border border-white/10 bg-black/40 p-3">
        <h3 className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[#f5f5f7]">
          Validation summary
        </h3>
        {hotspotCapturePct !== null && cityHighSeverePct !== null ? (
          <p>
            At standard heavy-rain settings (40 mm/hr): <strong>{hotspotCapturePct.toFixed(1)}%</strong> of known hotspots fall in High/Severe cells, while <strong>{cityHighSeverePct.toFixed(1)}%</strong> of all Bengaluru grid cells are flagged High/Severe.
          </p>
        ) : (
          <p>Validation metrics will appear here once the precomputed grid is loaded.</p>
        )}
      </div>

      <div className="rounded-xl border border-white/10 bg-black/40 p-3">
        <h3 className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[#f5f5f7]">
          Data sources &amp; credits
        </h3>
        <ul className="list-disc space-y-1 pl-4">
          <li>Weather forecast: Weather data by Open-Meteo.com (CC BY 4.0, forecast model; 15-min values in India are interpolated estimates, hourly is primary).</li>
          <li>Stormwater drains: OpenCity.in / KSRSAC Bengaluru SWD KMLs (location only, no hydraulic capacity or siltation data).</li>
          <li>Roads &amp; water bodies: © OpenStreetMap contributors.</li>
          <li>Elevation: SRTM 30m DEM (one-time offline extract via OpenTopoData).</li>
        </ul>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-[#ef4444]/40 bg-[#ef4444]/10 p-3 text-[#fca5a5]">
        <AlertTriangle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
        <p>
          <strong>Emergency disclaimer:</strong> Estimated risk (terrain + drains + forecast), not an official warning. In emergencies contact official helplines (112 / BBMP Control Room 1533).
        </p>
      </div>
    </GlassPanel>
  );
}
