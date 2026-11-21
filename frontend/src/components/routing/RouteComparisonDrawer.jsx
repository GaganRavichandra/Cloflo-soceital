import React from 'react';
import { 
  X, 
  ShieldCheck, 
  AlertTriangle, 
  Clock, 
  MapPin, 
  TrendingUp, 
  CheckCircle,
  AlertOctagon,
  ArrowRight
} from 'lucide-react';
import { formatWaterDepth } from '../../utils/geo';

export default function RouteComparisonDrawer({
  routeAssessment,
  activeRouteId,
  onSelectRoute,
  onClose
}) {
  if (!routeAssessment) return null;

  const { primary_route, safe_alternate_route, recommended_route_id, flood_avoidance_advisory } = routeAssessment;

  return (
    <div className="absolute bottom-4 left-4 right-4 z-25 max-w-4xl mx-auto apple-glass p-4 shadow-2xl border border-white/20 animate-slideUp">
      {/* Top Banner & Advisory */}
      <div className="flex items-start justify-between gap-4 pb-3 border-b border-white/10">
        <div className="flex items-start gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#0A84FF]/20 flex items-center justify-center text-[#0A84FF] flex-shrink-0 mt-0.5">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-semibold text-white">Route Flood Safety Assessment</h3>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-medium">
                Analysis Complete
              </span>
            </div>
            <p className="text-[11px] text-[#EBEBF5]/80 mt-0.5">{flood_avoidance_advisory}</p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="p-1 rounded-full hover:bg-white/10 text-[#EBEBF5]/60 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Side-by-Side Comparison Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
        {/* 1. Primary Arterial Route Card */}
        <div
          onClick={() => onSelectRoute(primary_route.id)}
          className={`p-3.5 rounded-xl border transition-all cursor-pointer relative ${
            activeRouteId === primary_route.id
              ? 'bg-[#2C2C2E] border-[#0A84FF] shadow-lg ring-1 ring-[#0A84FF]'
              : 'bg-[#1C1C1E] border-white/10 hover:border-white/20'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-white">{primary_route.name}</span>
            </div>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                primary_route.passability === 'IMPASSABLE'
                  ? 'bg-[#FF453A] text-white'
                  : primary_route.passability === 'CAUTION'
                  ? 'bg-[#FF9F0A] text-black'
                  : 'bg-[#30D158] text-white'
              }`}
            >
              {primary_route.passability}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 py-2 border-y border-white/5 my-2 text-center">
            <div>
              <div className="text-[10px] text-[#EBEBF5]/50">Duration</div>
              <div className="text-xs font-semibold text-white flex items-center justify-center gap-1">
                <Clock className="w-3 h-3 text-[#0A84FF]" />
                <span>{primary_route.duration_mins} mins</span>
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#EBEBF5]/50">Distance</div>
              <div className="text-xs font-semibold text-white">{primary_route.distance_km} km</div>
            </div>
            <div>
              <div className="text-[10px] text-[#EBEBF5]/50">Max Depth</div>
              <div className={`text-xs font-bold font-mono ${primary_route.max_water_depth_cm > 20 ? 'text-[#FF453A]' : 'text-white'}`}>
                {formatWaterDepth(primary_route.max_water_depth_cm)}
              </div>
            </div>
          </div>

          {/* Hazard details */}
          {primary_route.hazard_points.length > 0 ? (
            <div className="mt-2 space-y-1">
              {primary_route.hazard_points.map((hp, i) => (
                <div key={i} className="text-[10px] text-[#FF453A] flex items-center gap-1.5 bg-[#FF453A]/10 px-2 py-1 rounded">
                  <AlertOctagon className="w-3 h-3 flex-shrink-0" />
                  <span className="truncate">{hp.hotspot.name}: {hp.water_depth_cm}cm ({hp.recommendation})</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-[10px] text-emerald-400 flex items-center gap-1 mt-1">
              <CheckCircle className="w-3 h-3" />
              <span>No active flood hazards on this path</span>
            </div>
          )}
        </div>

        {/* 2. Safe Alternate Ridge Route Card */}
        <div
          onClick={() => onSelectRoute(safe_alternate_route.id)}
          className={`p-3.5 rounded-xl border transition-all cursor-pointer relative ${
            activeRouteId === safe_alternate_route.id
              ? 'bg-[#2C2C2E] border-emerald-500 shadow-lg ring-1 ring-emerald-500'
              : 'bg-[#1C1C1E] border-white/10 hover:border-white/20'
          }`}
        >
          {recommended_route_id === safe_alternate_route.id && (
            <div className="absolute -top-2.5 right-3 px-2 py-0.5 rounded-full bg-emerald-500 text-black text-[9px] font-bold uppercase tracking-wider shadow">
              Recommended Safe Route
            </div>
          )}

          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-white">{safe_alternate_route.name}</span>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider bg-[#30D158] text-white">
              {safe_alternate_route.passability}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 py-2 border-y border-white/5 my-2 text-center">
            <div>
              <div className="text-[10px] text-[#EBEBF5]/50">Duration</div>
              <div className="text-xs font-semibold text-white flex items-center justify-center gap-1">
                <Clock className="w-3 h-3 text-emerald-400" />
                <span>{safe_alternate_route.duration_mins} mins</span>
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#EBEBF5]/50">Distance</div>
              <div className="text-xs font-semibold text-white">{safe_alternate_route.distance_km} km</div>
            </div>
            <div>
              <div className="text-[10px] text-[#EBEBF5]/50">Elevation Ridge</div>
              <div className="text-xs font-bold text-emerald-400">
                {safe_alternate_route.elevation_min_m}m - {safe_alternate_route.elevation_max_m}m
              </div>
            </div>
          </div>

          <div className="text-[10px] text-emerald-400 flex items-center gap-1.5 bg-emerald-500/10 px-2 py-1.5 rounded mt-2">
            <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0" />
            <span className="truncate">{safe_alternate_route.summary}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
