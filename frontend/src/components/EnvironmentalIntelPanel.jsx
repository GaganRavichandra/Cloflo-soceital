import React, { useEffect, useState } from 'react';
import { 
  X, 
  Activity, 
  Droplet, 
  ShieldAlert, 
  Waves, 
  Layers, 
  PhoneCall 
} from 'lucide-react';
import { getEnvironmentalIntel } from '../services/environmentalIntelligence';

export default function EnvironmentalIntelPanel({ isOpen, onClose }) {
  if (!isOpen) return null;

  const [intel, setIntel] = useState(null);

  useEffect(() => {
    getEnvironmentalIntel().then(setIntel);
  }, []);

  if (!intel) return null;

  return (
    <div className="absolute top-20 right-4 z-20 w-88 sm:w-96 apple-glass p-4 shadow-2xl border border-white/20 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-purple-500/20 flex items-center justify-center text-purple-400">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">Environmental Intelligence</h2>
            <div className="text-[10px] text-[#EBEBF5]/60">Soil Moisture & Lake Retention Metrics</div>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-white/10 text-[#EBEBF5]/60 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="my-3 space-y-3">
        {/* Soil Moisture Condition */}
        <div className="p-3 rounded-xl bg-[#2C2C2E] border border-white/10">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#0A84FF]" />
              <span>Antecedent Moisture (Soil)</span>
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#FF453A]/20 text-[#FF453A] font-bold">
              {intel.soilMoisture.antecedentClass}
            </span>
          </div>
          <div className="text-[11px] text-[#EBEBF5]/80 mb-2 leading-relaxed">
            {intel.soilMoisture.note}
          </div>
          <div className="flex items-center justify-between text-[10px] text-[#EBEBF5]/60 pt-2 border-t border-white/5">
            <span>Soil Saturation: <b className="text-white">{intel.soilMoisture.saturationPct}%</b></span>
            <span>Infiltration: <b className="text-white">{intel.soilMoisture.infiltrationCapacityMmHr} mm/h</b></span>
          </div>
        </div>

        {/* Lake Storage Levels */}
        <div className="p-3 rounded-xl bg-[#2C2C2E] border border-white/10 space-y-2">
          <div className="text-xs font-semibold text-white flex items-center gap-1.5 mb-1">
            <Waves className="w-3.5 h-3.5 text-[#64D2FF]" />
            <span>Basin Lake Storage & Siltation</span>
          </div>

          {intel.lakeStorage.map((lake, i) => (
            <div key={i} className="space-y-1 pb-1.5 border-b border-white/5 last:border-0 last:pb-0">
              <div className="flex items-center justify-between text-xs">
                <span className="text-white font-medium">{lake.name}</span>
                <span className="text-[#64D2FF] font-mono font-bold">{lake.currentStoragePct}% Full</span>
              </div>
              <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
                <div
                  className={`h-full ${lake.currentStoragePct > 90 ? 'bg-[#FF453A]' : 'bg-[#0A84FF]'}`}
                  style={{ width: `${lake.currentStoragePct}%` }}
                />
              </div>
              <div className="flex justify-between text-[9px] text-[#EBEBF5]/50 font-mono">
                <span>Discharge: {lake.surplusDischargeM3s} m³/s</span>
                <span>Silt Bed: {lake.siltDepthM}m</span>
              </div>
            </div>
          ))}
        </div>

        {/* Disaster Task Force */}
        <div className="p-3 rounded-xl bg-[#2C2C2E] border border-white/10 space-y-1.5">
          <div className="text-xs font-semibold text-white flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-[#FF9F0A]" />
            <span>BBMP & Disaster Response Deployment</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-center text-xs pt-1">
            <div className="p-2 rounded-lg bg-white/5">
              <div className="text-[10px] text-[#EBEBF5]/50">Pumps Active</div>
              <div className="font-bold text-white font-mono mt-0.5">{intel.taskForce.bbmpPumpsDeployed} Units</div>
            </div>
            <div className="p-2 rounded-lg bg-white/5">
              <div className="text-[10px] text-[#EBEBF5]/50">NDRF Teams</div>
              <div className="font-bold text-white font-mono mt-0.5">{intel.taskForce.ndrfTeamsStandby} Standby</div>
            </div>
          </div>
          <div className="pt-2 flex items-center justify-between text-[10px] text-[#30D158]">
            <span className="flex items-center gap-1">
              <PhoneCall className="w-3 h-3" />
              <span>Control Room: {intel.taskForce.tollfreeHelpline}</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
