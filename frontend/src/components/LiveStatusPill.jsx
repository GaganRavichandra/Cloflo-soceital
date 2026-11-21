import React from 'react';
import { CloudRain, AlertTriangle, ShieldCheck, Radio } from 'lucide-react';

export default function LiveStatusPill({
  rainfallMmHr = 65.0,
  floodedHotspotsCount = 3,
  isRealtimeConnected = false,
  alertLevel = 'ORANGE_ALERT'
}) {
  const isSevere = floodedHotspotsCount >= 4;

  return (
    <div className="absolute top-20 right-4 z-20 flex items-center gap-2">
      <div className="apple-glass px-3.5 py-2 flex items-center gap-3 shadow-lg">
        {/* Weather Indicator */}
        <div className="flex items-center gap-1.5 text-xs text-white">
          <CloudRain className="w-4 h-4 text-[#64D2FF]" />
          <span className="font-semibold">{rainfallMmHr}</span>
          <span className="text-[10px] text-[#EBEBF5]/60">mm/h</span>
        </div>

        <div className="w-[1px] h-3.5 bg-white/15" />

        {/* Flood Choke Points */}
        <div className="flex items-center gap-1.5 text-xs">
          {floodedHotspotsCount > 0 ? (
            <AlertTriangle className={`w-4 h-4 ${isSevere ? 'text-[#FF453A]' : 'text-[#FF9F0A]'}`} />
          ) : (
            <ShieldCheck className="w-4 h-4 text-[#30D158]" />
          )}
          <span className="font-semibold text-white">{floodedHotspotsCount}</span>
          <span className="text-[10px] text-[#EBEBF5]/60">Chokepoints</span>
        </div>

        <div className="w-[1px] h-3.5 bg-white/15" />

        {/* Realtime Status */}
        <div className="flex items-center gap-1.5" title={isRealtimeConnected ? 'Supabase Realtime Live' : 'Deterministic Client Engine'}>
          <Radio className={`w-3.5 h-3.5 ${isRealtimeConnected ? 'text-[#30D158] animate-pulse' : 'text-[#EBEBF5]/40'}`} />
          <span className="text-[10px] font-medium text-[#EBEBF5]/70">
            {isRealtimeConnected ? 'Live Realtime' : 'Simulated'}
          </span>
        </div>
      </div>
    </div>
  );
}
