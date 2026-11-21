import React, { useState } from 'react';
import { X, Droplet, Calculator, CheckCircle2, ShieldAlert, PiggyBank } from 'lucide-react';
import { calculateRWH } from '../utils/rwh';

export default function RainwaterHarvestModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  const [rooftopAreaSqFt, setRooftopAreaSqFt] = useState(1500);
  const [occupantsCount, setOccupantsCount] = useState(4);
  const [openPavedAreaSqFt, setOpenPavedAreaSqFt] = useState(400);

  const result = calculateRWH({
    rooftopAreaSqFt,
    occupantsCount,
    openPavedAreaSqFt
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="apple-glass w-full max-w-lg p-6 shadow-2xl relative border border-white/20">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-white/10 text-[#EBEBF5]/60 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-[#0A84FF]/20 border border-[#0A84FF]/40 flex items-center justify-center text-[#0A84FF]">
            <Droplet className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">Rainwater Harvesting (RWH) Calculator</h2>
            <p className="text-xs text-[#EBEBF5]/60">Calibrated for Bengaluru Rainfall (~970mm/yr) & BBMP Bye-laws</p>
          </div>
        </div>

        {/* Form Inputs */}
        <div className="space-y-3 my-4">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#EBEBF5]/80 font-medium">Rooftop Catchment Area</span>
              <span className="font-mono font-bold text-white">{rooftopAreaSqFt} sq.ft.</span>
            </div>
            <input
              type="range"
              min="200"
              max="10000"
              step="100"
              value={rooftopAreaSqFt}
              onChange={(e) => setRooftopAreaSqFt(Number(e.target.value))}
              className="w-full accent-[#0A84FF]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[#EBEBF5]/70 mb-1">Household Occupants</label>
              <input
                type="number"
                min="1"
                max="50"
                value={occupantsCount}
                onChange={(e) => setOccupantsCount(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[#2C2C2E] border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-[#0A84FF]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#EBEBF5]/70 mb-1">Open Paved Area (sq.ft)</label>
              <input
                type="number"
                min="0"
                max="5000"
                value={openPavedAreaSqFt}
                onChange={(e) => setOpenPavedAreaSqFt(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[#2C2C2E] border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-[#0A84FF]"
              />
            </div>
          </div>
        </div>

        {/* Output Metrics */}
        <div className="grid grid-cols-2 gap-2 text-center my-4">
          <div className="p-3 rounded-xl bg-[#2C2C2E] border border-white/5">
            <div className="text-[10px] text-[#EBEBF5]/50">Annual Harvest Potential</div>
            <div className="text-sm font-bold text-[#64D2FF] font-mono mt-0.5">
              {(result.totalAnnualHarvestLiters).toLocaleString()} Liters
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#2C2C2E] border border-white/5">
            <div className="text-[10px] text-[#EBEBF5]/50">Recommended Sump Tank</div>
            <div className="text-sm font-bold text-white font-mono mt-0.5">
              {(result.recommendedTankCapacityLiters).toLocaleString()} L
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#2C2C2E] border border-white/5">
            <div className="text-[10px] text-[#EBEBF5]/50">Water Self-Sufficiency</div>
            <div className="text-sm font-bold text-emerald-400 font-mono mt-0.5">
              {result.selfSufficiencyPct}% of Annual Demand
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#2C2C2E] border border-white/5">
            <div className="text-[10px] text-[#EBEBF5]/50">Annual Tanker Offset</div>
            <div className="text-sm font-bold text-[#FFD60A] font-mono mt-0.5">
              ₹{(result.annualSavingsINR).toLocaleString()} / yr
            </div>
          </div>
        </div>

        {/* BBMP Bye-law Compliance */}
        <div className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
          result.bbmpMandatory
            ? 'bg-[#0A84FF]/10 border-[#0A84FF]/30 text-[#EBEBF5]'
            : 'bg-white/5 border-white/10 text-[#EBEBF5]/80'
        }`}>
          <CheckCircle2 className="w-4 h-4 text-[#0A84FF] flex-shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-white mb-0.5">BBMP Rule 32 Compliance</div>
            <div>{result.bbmpComplianceNote}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
