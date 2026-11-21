import React, { useEffect, useState } from 'react';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  FastForward, 
  Clock, 
  CloudRain,
  ChevronRight
} from 'lucide-react';
import { generate24HourTimeline } from '../../utils/simulation24h';

export default function SimulationPlaybackDock({
  currentHour,
  onChangeHour,
  rainfallRate,
  mitigationActive
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1); // 1x, 2x, 4x

  const timeline = generate24HourTimeline(rainfallRate, mitigationActive);

  // Auto-advance playback loop
  useEffect(() => {
    if (!isPlaying) return;

    const intervalMs = 1200 / playbackSpeed;
    const timer = setInterval(() => {
      onChangeHour((prev) => {
        if (prev >= 24) {
          setIsPlaying(false);
          return 0;
        }
        return prev + 1;
      });
    }, intervalMs);

    return () => clearInterval(timer);
  }, [isPlaying, playbackSpeed, onChangeHour]);

  const currentTimelineStep = timeline[currentHour] || timeline[0];

  return (
    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-11/12 max-w-2xl apple-glass px-4 py-2.5 shadow-2xl border border-white/20">
      <div className="flex items-center justify-between gap-3">
        {/* Playback Controls */}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="w-8 h-8 rounded-full bg-[#0A84FF] text-white flex items-center justify-center hover:bg-[#0071E3] transition-colors shadow-md"
            title={isPlaying ? 'Pause Simulation' : 'Play 24h Simulation'}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>

          <button
            onClick={() => {
              setIsPlaying(false);
              onChangeHour(0);
            }}
            className="p-1.5 rounded-lg hover:bg-white/10 text-[#EBEBF5]/60 hover:text-white"
            title="Reset to T+0h"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setPlaybackSpeed((s) => (s === 1 ? 2 : s === 2 ? 4 : 1))}
            className="px-2 py-1 rounded-md text-[10px] font-mono font-bold bg-white/5 hover:bg-white/10 text-[#EBEBF5]/80"
            title="Toggle Playback Speed"
          >
            {playbackSpeed}x
          </button>
        </div>

        {/* 24-Hour Slider & Hyetograph Sparkline */}
        <div className="flex-1 px-2">
          <div className="flex items-center justify-between text-[10px] text-[#EBEBF5]/70 mb-1">
            <span className="font-semibold text-white">Hour T+{currentHour}h</span>
            <span className="text-[#64D2FF] font-mono">
              {currentTimelineStep.precipitation_mm} mm/h Precip • {currentTimelineStep.flooded_hotspots_count} Chokepoints
            </span>
          </div>

          <input
            type="range"
            min="0"
            max="24"
            step="1"
            value={currentHour}
            onChange={(e) => onChangeHour(Number(e.target.value))}
            className="w-full accent-[#0A84FF] h-1.5 bg-white/10 rounded-lg cursor-pointer"
          />

          {/* Time markers */}
          <div className="flex justify-between text-[9px] text-[#EBEBF5]/30 font-mono mt-0.5">
            <span>T+0h (Onset)</span>
            <span className="text-[#FF9F0A]">T+4h (Cloudburst Peak)</span>
            <span>T+12h</span>
            <span>T+24h (Recession)</span>
          </div>
        </div>

        {/* Current Status Pill */}
        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#2C2C2E] border border-white/10 text-[10px] font-mono">
          <span
            className={`w-2 h-2 rounded-full ${
              currentTimelineStep.alert_status === 'CRITICAL'
                ? 'bg-[#FF453A] animate-ping'
                : currentTimelineStep.alert_status === 'WARNING'
                ? 'bg-[#FF9F0A]'
                : 'bg-[#30D158]'
            }`}
          />
          <span className="text-white font-medium">{currentTimelineStep.alert_status}</span>
        </div>
      </div>
    </div>
  );
}
