import React, { useState } from 'react';
import { 
  X, 
  Plus, 
  ThumbsUp, 
  AlertTriangle, 
  Car, 
  MapPin, 
  CheckCircle2, 
  Clock, 
  Filter,
  Flame
} from 'lucide-react';
import { formatWaterDepth } from '../../utils/geo';

export default function AwarenessBoardPanel({
  isOpen,
  onClose,
  alerts = [],
  onUpvote,
  onOpenReportModal,
  onFlyToLocation
}) {
  if (!isOpen) return null;

  const [filter, setFilter] = useState('ALL'); // ALL, CRITICAL, STRANDED, RESOLVED

  const filteredAlerts = alerts.filter((alert) => {
    if (filter === 'CRITICAL') return alert.severity === 'CRITICAL' || alert.severity === 'SEVERE';
    if (filter === 'STRANDED') return alert.is_stranded;
    if (filter === 'RESOLVED') return alert.status === 'RESOLVED';
    return true;
  });

  const timeAgo = (dateStr) => {
    try {
      const diffMs = Date.now() - new Date(dateStr).getTime();
      const mins = Math.floor(diffMs / (1000 * 60));
      if (mins < 60) return `${mins}m ago`;
      const hours = Math.floor(mins / 60);
      return `${hours}h ago`;
    } catch {
      return 'recent';
    }
  };

  return (
    <div className="absolute top-20 right-4 bottom-24 z-20 w-88 sm:w-96 flex flex-col apple-glass p-4 shadow-2xl overflow-hidden border border-white/20">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#FF9F0A]/20 flex items-center justify-center text-[#FF9F0A]">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">Situational Awareness</h2>
            <div className="text-[10px] text-[#EBEBF5]/60">Live Citizen & Sensor Alert Feed</div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={onOpenReportModal}
            className="p-1.5 rounded-lg bg-[#0A84FF] text-white hover:bg-[#0071E3] transition-colors"
            title="Submit Waterlogging Report"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-[#EBEBF5]/60 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 py-2.5 overflow-x-auto no-scrollbar">
        {[
          { id: 'ALL', label: 'All Alerts' },
          { id: 'CRITICAL', label: 'Severe' },
          { id: 'STRANDED', label: 'Stranded' },
          { id: 'RESOLVED', label: 'Resolved' }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilter(tab.id)}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
              filter === tab.id
                ? 'bg-white/20 text-white font-semibold'
                : 'text-[#EBEBF5]/60 hover:text-white hover:bg-white/5'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Alert Feed List */}
      <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 py-1">
        {filteredAlerts.length === 0 ? (
          <div className="text-center py-10 text-xs text-[#EBEBF5]/50">
            No reports in this category.
          </div>
        ) : (
          filteredAlerts.map((alert) => {
            const isCritical = alert.severity === 'CRITICAL';
            const isResolved = alert.status === 'RESOLVED';

            return (
              <div
                key={alert.id}
                className={`p-3 rounded-xl border transition-all ${
                  isResolved
                    ? 'bg-[#2C2C2E]/60 border-white/5 opacity-70'
                    : isCritical
                    ? 'bg-[#FF453A]/10 border-[#FF453A]/30'
                    : 'bg-[#2C2C2E] border-white/10 hover:border-white/20'
                }`}
              >
                {/* Card Top */}
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                      alert.severity === 'CRITICAL'
                        ? 'bg-[#FF453A] text-white'
                        : alert.severity === 'SEVERE'
                        ? 'bg-[#FF9F0A] text-black'
                        : alert.severity === 'MODERATE'
                        ? 'bg-[#FFD60A] text-black'
                        : 'bg-[#30D158] text-white'
                    }`}
                  >
                    {alert.severity}
                  </span>

                  <div className="flex items-center gap-1 text-[11px] font-mono text-[#64D2FF]">
                    <span>{formatWaterDepth(alert.water_depth_cm)}</span>
                  </div>
                </div>

                {/* Title & Desc */}
                <h3 className="text-xs font-semibold text-white mb-1 leading-snug">{alert.title}</h3>
                <p className="text-[11px] text-[#EBEBF5]/70 line-clamp-2 mb-2 leading-relaxed">
                  {alert.description}
                </p>

                {/* Location & Tags */}
                <div className="flex items-center justify-between text-[10px] text-[#EBEBF5]/50 mb-2">
                  <div
                    onClick={() => onFlyToLocation && onFlyToLocation(alert.coordinates)}
                    className="flex items-center gap-1 text-[#0A84FF] hover:underline cursor-pointer truncate max-w-[200px]"
                  >
                    <MapPin className="w-3 h-3 flex-shrink-0" />
                    <span className="truncate">{alert.location_name}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>{timeAgo(alert.created_at)}</span>
                  </div>
                </div>

                {/* Action Footer */}
                <div className="flex items-center justify-between pt-2 border-t border-white/10">
                  <div className="flex items-center gap-2">
                    {alert.is_stranded && (
                      <span className="inline-flex items-center gap-1 text-[10px] text-[#FF453A] font-medium bg-[#FF453A]/15 px-2 py-0.5 rounded">
                        <Car className="w-3 h-3" />
                        <span>Vehicles Stranded</span>
                      </span>
                    )}
                  </div>

                  <button
                    onClick={() => onUpvote && onUpvote(alert.id)}
                    disabled={alert.user_upvoted}
                    className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium transition-colors ${
                      alert.user_upvoted
                        ? 'bg-[#0A84FF]/30 text-[#0A84FF]'
                        : 'bg-white/5 hover:bg-white/15 text-[#EBEBF5]/80'
                    }`}
                  >
                    <ThumbsUp className="w-3 h-3" />
                    <span>{alert.upvotes || 0}</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
