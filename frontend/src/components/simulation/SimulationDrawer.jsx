import React from 'react';
import { 
  X, 
  Sliders, 
  CloudRain, 
  Droplet, 
  TrendingUp, 
  ShieldCheck, 
  ToggleLeft, 
  ToggleRight, 
  Sparkles,
  Columns
} from 'lucide-react';

export default function SimulationDrawer({
  isOpen,
  onClose,
  rainfallRate,
  onChangeRainfallRate,
  mitigationActive,
  onToggleMitigation,
  simulationState,
  onOpenDemoPresets,
  onOpenBeforeAfter
}) {
  if (!isOpen) return null;

  return (
    <div className="absolute top-20 right-4 z-20 w-88 sm:w-96 apple-glass p-4 shadow-2xl border border-white/20 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#64D2FF]/20 flex items-center justify-center text-[#64D2FF]">
            <Sliders className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">Hydrology Engine (SCS-CN)</h2>
            <div className="text-[10px] text-[#EBEBF5]/60">Bellandur–ORR Calibrated Basin Model</div>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-white/10 text-[#EBEBF5]/60 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="my-3 space-y-4">
        {/* Rainfall Intensity Slider */}
        <div className="p-3 rounded-xl bg-[#2C2C2E] border border-white/10 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-white flex items-center gap-1.5">
              <CloudRain className="w-3.5 h-3.5 text-[#64D2FF]" />
              <span>Base Rainfall Intensity</span>
            </label>
            <span className="text-xs font-mono font-bold text-[#64D2FF]">
              {rainfallRate} mm/h
            </span>
          </div>
          <input
            type="range"
            min="10"
            max="150"
            step="5"
            value={rainfallRate}
            onChange={(e) => onChangeRainfallRate(Number(e.target.value))}
            className="w-full accent-[#0A84FF]"
          />
          <div className="flex justify-between text-[10px] text-[#EBEBF5]/40 font-mono">
            <span>10 mm/h (Light)</span>
            <span>65 mm/h (Heavy)</span>
            <span>150 mm/h (Cloudburst)</span>
          </div>
        </div>

        {/* Desilting & Mitigation Toggle */}
        <div
          onClick={onToggleMitigation}
          className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
            mitigationActive
              ? 'bg-[#30D158]/10 border-[#30D158]/40 shadow-sm'
              : 'bg-[#2C2C2E] border-white/10'
          }`}
        >
          <div>
            <div className="text-xs font-semibold text-white flex items-center gap-1.5">
              <ShieldCheck className={`w-3.5 h-3.5 ${mitigationActive ? 'text-[#30D158]' : 'text-[#EBEBF5]/50'}`} />
              <span>Desilting & Automated Sluice Gates</span>
            </div>
            <div className="text-[10px] text-[#EBEBF5]/60 mt-0.5">
              {mitigationActive
                ? 'Conveyance +35%, Siltation -70%, Ponding -48%'
                : 'Current unmitigated state (42% siltation in K&C valley)'}
            </div>
          </div>
          <div>
            {mitigationActive ? (
              <ToggleRight className="w-6 h-6 text-[#30D158]" />
            ) : (
              <ToggleLeft className="w-6 h-6 text-[#EBEBF5]/40" />
            )}
          </div>
        </div>

        {/* Hydrologic Runoff Metrics Grid */}
        <div className="grid grid-cols-2 gap-2 text-center">
          <div className="p-2.5 rounded-xl bg-[#2C2C2E] border border-white/5">
            <div className="text-[10px] text-[#EBEBF5]/50">Effective Runoff</div>
            <div className="text-xs font-bold text-white font-mono mt-0.5">
              {simulationState?.effective_runoff_mm || 0} mm
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#2C2C2E] border border-white/5">
            <div className="text-[10px] text-[#EBEBF5]/50">Peak Discharge (Q)</div>
            <div className="text-xs font-bold text-white font-mono mt-0.5">
              {simulationState?.peak_discharge_m3_s || 0} m³/s
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#2C2C2E] border border-white/5">
            <div className="text-[10px] text-[#EBEBF5]/50">Runoff Volume</div>
            <div className="text-xs font-bold text-white font-mono mt-0.5">
              {simulationState?.total_volume_million_liters || 0} ML
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#2C2C2E] border border-white/5">
            <div className="text-[10px] text-[#EBEBF5]/50">Composite CN</div>
            <div className="text-xs font-bold text-[#64D2FF] font-mono mt-0.5">
              {simulationState?.composite_cn || 88.4}
            </div>
          </div>
        </div>

        {/* Quick Simulation Actions */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            onClick={onOpenDemoPresets}
            className="py-2 px-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-[#EBEBF5] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors border border-white/10"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#FFD60A]" />
            <span>Storm Presets</span>
          </button>

          <button
            onClick={onOpenBeforeAfter}
            className="py-2 px-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-[#EBEBF5] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors border border-white/10"
          >
            <Columns className="w-3.5 h-3.5 text-[#0A84FF]" />
            <span>Before / After</span>
          </button>
        </div>
      </div>
    </div>
  );
}
