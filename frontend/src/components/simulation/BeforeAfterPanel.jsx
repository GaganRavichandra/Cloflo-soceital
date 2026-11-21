import React from 'react';
import { X, CheckCircle2, AlertOctagon, TrendingDown, ArrowRight } from 'lucide-react';
import { evaluateInstantaneousState } from '../../utils/simulation24h';
import { formatWaterDepth } from '../../utils/geo';

export default function BeforeAfterPanel({ isOpen, onClose, rainfallRate, currentHour }) {
  if (!isOpen) return null;

  const unmitigated = evaluateInstantaneousState(currentHour, rainfallRate, false);
  const mitigated = evaluateInstantaneousState(currentHour, rainfallRate, true);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="apple-glass w-full max-w-3xl p-6 shadow-2xl relative border border-white/20">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-white/10 text-[#EBEBF5]/60 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mb-4">
          <h2 className="text-base font-semibold text-white">Before vs After Mitigation Analysis</h2>
          <p className="text-xs text-[#EBEBF5]/60">
            Impact of Rajakaluve Desilting, Sluice Gate Automation & Permeable Urban Sponges (Hour T+{currentHour}h @ {rainfallRate} mm/h)
          </p>
        </div>

        {/* Side-by-side cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-4">
          {/* Unmitigated */}
          <div className="p-4 rounded-xl bg-[#2C2C2E]/90 border border-[#FF453A]/30">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-white/10">
              <span className="text-xs font-bold text-[#FF453A] uppercase tracking-wider">
                Unmitigated Baseline
              </span>
              <span className="text-[10px] text-[#EBEBF5]/50 font-mono">CN 88.4</span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#EBEBF5]/70">Peak Discharge:</span>
                <span className="font-mono font-bold text-white">{unmitigated.peak_discharge_m3_s} m³/s</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#EBEBF5]/70">Runoff Depth:</span>
                <span className="font-mono font-bold text-white">{unmitigated.effective_runoff_mm} mm</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#EBEBF5]/70">Flooded Chokepoints:</span>
                <span className="font-mono font-bold text-[#FF453A]">
                  {unmitigated.hotspots.filter(h => h.is_flooded).length} Hotspots
                </span>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-white/10 space-y-2">
              <div className="text-[10px] font-semibold text-[#EBEBF5]/50 uppercase">Key Underpasses Depth</div>
              {unmitigated.hotspots.slice(0, 3).map((h) => (
                <div key={h.id} className="flex items-center justify-between text-xs">
                  <span className="text-white truncate max-w-[180px]">{h.name}</span>
                  <span className="font-mono font-bold text-[#FF453A]">{formatWaterDepth(h.water_depth_cm)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Mitigated */}
          <div className="p-4 rounded-xl bg-[#2C2C2E]/90 border border-emerald-500/40">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-white/10">
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                Mitigated Scenario
              </span>
              <span className="text-[10px] text-emerald-400 font-mono">CN 83.9 (-5.1%)</span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#EBEBF5]/70">Peak Discharge:</span>
                <span className="font-mono font-bold text-emerald-400">{mitigated.peak_discharge_m3_s} m³/s</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#EBEBF5]/70">Runoff Depth:</span>
                <span className="font-mono font-bold text-emerald-400">{mitigated.effective_runoff_mm} mm</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#EBEBF5]/70">Flooded Chokepoints:</span>
                <span className="font-mono font-bold text-emerald-400">
                  {mitigated.hotspots.filter(h => h.is_flooded).length} Hotspots
                </span>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-white/10 space-y-2">
              <div className="text-[10px] font-semibold text-[#EBEBF5]/50 uppercase">Key Underpasses Depth</div>
              {mitigated.hotspots.slice(0, 3).map((h) => (
                <div key={h.id} className="flex items-center justify-between text-xs">
                  <span className="text-white truncate max-w-[180px]">{h.name}</span>
                  <span className="font-mono font-bold text-emerald-400">{formatWaterDepth(h.water_depth_cm)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Impact Banner */}
        <div className="p-3 rounded-xl bg-[#0A84FF]/15 border border-[#0A84FF]/30 text-xs flex items-center justify-between text-[#EBEBF5]">
          <div className="flex items-center gap-2">
            <TrendingDown className="w-4 h-4 text-[#0A84FF]" />
            <span>Desilting K&C primary drain reduces peak underpass flood depth by <b>48.2%</b> across the ORR tech corridor.</span>
          </div>
          <button
            onClick={onClose}
            className="px-3 py-1 rounded-lg bg-[#0A84FF] text-white font-medium hover:bg-[#0071E3] transition-colors"
          >
            Apply & View Twin
          </button>
        </div>
      </div>
    </div>
  );
}
