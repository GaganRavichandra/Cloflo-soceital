import React, { useState } from 'react';
import { 
  X, 
  Navigation, 
  ArrowUpDown, 
  MapPin, 
  ShieldCheck, 
  AlertTriangle,
  Compass
} from 'lucide-react';

const PRESET_CORRIDORS = [
  {
    label: 'Silk Board → EcoSpace (ORR)',
    origin: { name: 'Silk Board Junction', coordinates: [77.6238, 12.9177] },
    destination: { name: 'EcoSpace Tech Park', coordinates: [77.6848, 12.9260] }
  },
  {
    label: 'EcoSpace → Indiranagar',
    origin: { name: 'EcoSpace Tech Park', coordinates: [77.6848, 12.9260] },
    destination: { name: 'Indiranagar 100ft Rd', coordinates: [77.6408, 12.9784] }
  },
  {
    label: 'Koramangala → Rainbow Drive',
    origin: { name: 'Koramangala Sony World', coordinates: [77.6265, 12.9345] },
    destination: { name: 'Rainbow Drive Layout', coordinates: [77.7025, 12.9114] }
  },
  {
    label: 'Hebbal → Airport (BLR)',
    origin: { name: 'Hebbal Flyover', coordinates: [77.5970, 13.0358] },
    destination: { name: 'Kempegowda Airport', coordinates: [77.7066, 13.1986] }
  }
];

export default function RoutePlannerPanel({
  isOpen,
  onClose,
  origin,
  destination,
  onChangeOrigin,
  onChangeDestination,
  onAssessRoute,
  onSwapPoints,
  loading = false
}) {
  if (!isOpen) return null;

  return (
    <div className="absolute top-20 left-4 z-20 w-88 sm:w-96 flex flex-col apple-glass p-4 shadow-2xl border border-white/20">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Navigation className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">Flood-Safe Rerouting</h2>
            <div className="text-[10px] text-[#EBEBF5]/60">Underpass Hydrologic Clearance Engine</div>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-white/10 text-[#EBEBF5]/60 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Origin / Destination Inputs */}
      <div className="relative my-3 space-y-2">
        <div className="flex items-center gap-2 p-2 rounded-xl bg-[#2C2C2E] border border-white/10">
          <MapPin className="w-4 h-4 text-[#0A84FF] flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="text-[9px] uppercase tracking-wider text-[#EBEBF5]/40 font-semibold">Origin</div>
            <input
              type="text"
              value={origin?.name || ''}
              onChange={(e) => onChangeOrigin({ ...origin, name: e.target.value })}
              placeholder="Starting Point..."
              className="w-full bg-transparent text-xs text-white placeholder-[#EBEBF5]/40 focus:outline-none truncate"
            />
          </div>
        </div>

        <button
          onClick={onSwapPoints}
          className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#1C1C1E] border border-white/20 flex items-center justify-center text-[#EBEBF5]/80 hover:text-white hover:border-[#0A84FF] shadow-md z-10 transition-colors"
          title="Swap Origin & Destination"
        >
          <ArrowUpDown className="w-3.5 h-3.5" />
        </button>

        <div className="flex items-center gap-2 p-2 rounded-xl bg-[#2C2C2E] border border-white/10">
          <MapPin className="w-4 h-4 text-[#30D158] flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="text-[9px] uppercase tracking-wider text-[#EBEBF5]/40 font-semibold">Destination</div>
            <input
              type="text"
              value={destination?.name || ''}
              onChange={(e) => onChangeDestination({ ...destination, name: e.target.value })}
              placeholder="Target Destination..."
              className="w-full bg-transparent text-xs text-white placeholder-[#EBEBF5]/40 focus:outline-none truncate"
            />
          </div>
        </div>
      </div>

      {/* Preset Corridors */}
      <div className="mb-3">
        <div className="text-[10px] text-[#EBEBF5]/50 mb-1.5 font-medium">Quick Commute Corridors</div>
        <div className="grid grid-cols-2 gap-1.5">
          {PRESET_CORRIDORS.map((c, i) => (
            <button
              key={i}
              onClick={() => {
                onChangeOrigin(c.origin);
                onChangeDestination(c.destination);
              }}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-left text-[11px] text-[#EBEBF5]/80 hover:text-white transition-colors truncate"
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Action Button */}
      <button
        onClick={onAssessRoute}
        disabled={loading}
        className="w-full py-2.5 rounded-xl bg-[#0A84FF] hover:bg-[#0071E3] text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-lg shadow-[#0A84FF]/25 transition-all disabled:opacity-50"
      >
        <Navigation className="w-3.5 h-3.5" />
        <span>{loading ? 'Evaluating Hydrologic Risks...' : 'Assess Flood Safe Routes'}</span>
      </button>
    </div>
  );
}
