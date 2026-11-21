import React from 'react';
import { 
  Layers, 
  Navigation, 
  AlertTriangle, 
  Sliders, 
  Droplet, 
  User, 
  Settings, 
  Activity,
  Compass
} from 'lucide-react';
import { CAMERA_PRESETS } from '../config/camera';

export default function Header({
  activeCameraId,
  onSelectCamera,
  onToggleRouting,
  isRoutingOpen,
  onToggleBoard,
  isBoardOpen,
  onToggleSimulation,
  isSimulationOpen,
  onToggleRWH,
  onToggleIntel,
  onOpenSettings,
  onOpenAuth,
  user
}) {
  return (
    <header className="absolute top-4 left-4 right-4 z-30 flex items-center justify-between pointer-events-none">
      {/* Brand & Basin Indicator */}
      <div className="flex items-center gap-3 pointer-events-auto">
        <div className="apple-glass px-4 py-2.5 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#0A84FF] flex items-center justify-center shadow-lg shadow-[#0A84FF]/25">
            <Droplet className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-semibold tracking-tight text-white">AquaTwin Karnataka</h1>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#0A84FF]/20 text-[#0A84FF] font-medium border border-[#0A84FF]/30">
                v2.4
              </span>
            </div>
            <div className="text-[11px] text-[#EBEBF5]/60 flex items-center gap-1.5">
              <span>Bellandur–ORR Watershed Basin</span>
            </div>
          </div>
        </div>

        {/* 3D Camera Quick Flyover Presets */}
        <div className="hidden lg:flex items-center gap-1 apple-glass p-1.5">
          {Object.values(CAMERA_PRESETS).map((preset) => (
            <button
              key={preset.id}
              onClick={() => onSelectCamera(preset)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                activeCameraId === preset.id
                  ? 'bg-[#0A84FF] text-white shadow-sm'
                  : 'text-[#EBEBF5]/70 hover:text-white hover:bg-white/5'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{preset.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2 pointer-events-auto">
        {/* Route Planner Toggle */}
        <button
          onClick={onToggleRouting}
          className={`apple-glass px-3 py-2 flex items-center gap-2 text-xs font-medium transition-all ${
            isRoutingOpen
              ? 'bg-[#0A84FF] text-white'
              : 'text-[#EBEBF5]/80 hover:text-white hover:bg-white/10'
          }`}
          title="Safe Route Planning"
        >
          <Navigation className="w-4 h-4 text-emerald-400" />
          <span className="hidden sm:inline">Flood Rerouting</span>
        </button>

        {/* Situational Awareness Board */}
        <button
          onClick={onToggleBoard}
          className={`apple-glass px-3 py-2 flex items-center gap-2 text-xs font-medium transition-all ${
            isBoardOpen
              ? 'bg-[#0A84FF] text-white'
              : 'text-[#EBEBF5]/80 hover:text-white hover:bg-white/10'
          }`}
          title="Citizen Situational Awareness Feed"
        >
          <AlertTriangle className="w-4 h-4 text-[#FF9F0A]" />
          <span className="hidden sm:inline">Awareness Board</span>
        </button>

        {/* Hydrologic Simulation Drawer */}
        <button
          onClick={onToggleSimulation}
          className={`apple-glass px-3 py-2 flex items-center gap-2 text-xs font-medium transition-all ${
            isSimulationOpen
              ? 'bg-[#0A84FF] text-white'
              : 'text-[#EBEBF5]/80 hover:text-white hover:bg-white/10'
          }`}
          title="24h Hydrologic Simulation Engine"
        >
          <Sliders className="w-4 h-4 text-[#64D2FF]" />
          <span className="hidden sm:inline">Simulation</span>
        </button>

        {/* Environmental Intelligence */}
        <button
          onClick={onToggleIntel}
          className="apple-glass p-2 text-[#EBEBF5]/80 hover:text-white transition-colors"
          title="Environmental Intelligence & Soil Moisture"
        >
          <Activity className="w-4 h-4 text-purple-400" />
        </button>

        {/* RWH Calculator Modal */}
        <button
          onClick={onToggleRWH}
          className="apple-glass p-2 text-[#EBEBF5]/80 hover:text-white transition-colors"
          title="Rainwater Harvesting (RWH) Calculator"
        >
          <Droplet className="w-4 h-4 text-[#0A84FF]" />
        </button>

        {/* Settings Modal */}
        <button
          onClick={onOpenSettings}
          className="apple-glass p-2 text-[#EBEBF5]/80 hover:text-white transition-colors"
          title="Platform Settings & Mapbox Keys"
        >
          <Settings className="w-4 h-4 text-[#EBEBF5]/80" />
        </button>

        {/* User Auth Modal */}
        <button
          onClick={onOpenAuth}
          className="apple-glass px-3 py-2 flex items-center gap-2 text-xs font-medium text-[#EBEBF5]/90 hover:text-white transition-colors"
        >
          <User className="w-4 h-4 text-[#30D158]" />
          <span className="hidden md:inline truncate max-w-[100px]">
            {user?.user_metadata?.display_name || user?.email?.split('@')[0] || 'Guest'}
          </span>
        </button>
      </div>
    </header>
  );
}
