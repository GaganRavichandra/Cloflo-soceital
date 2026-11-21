import React, { useState } from 'react';
import { X, Settings, Key, Database, Layers, CheckCircle, AlertTriangle } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';

export default function SettingsModal({
  isOpen,
  onClose,
  activeLayers,
  onToggleLayer
}) {
  if (!isOpen) return null;

  const currentMapboxToken = import.meta.env.VITE_MAPBOX_TOKEN || '';
  const [tokenInput, setTokenInput] = useState(
    localStorage.getItem('b2w_custom_mapbox_token') || currentMapboxToken
  );
  const [savedTokenMsg, setSavedTokenMsg] = useState(false);

  const handleSaveToken = () => {
    if (tokenInput.trim()) {
      localStorage.setItem('b2w_custom_mapbox_token', tokenInput.trim());
      setSavedTokenMsg(true);
      setTimeout(() => {
        window.location.reload();
      }, 800);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="apple-glass w-full max-w-md p-6 shadow-2xl relative border border-white/20">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-white/10 text-[#EBEBF5]/60 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-white">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">Platform Settings</h2>
            <div className="text-xs text-[#EBEBF5]/60">3D Digital Twin Configurations & Credentials</div>
          </div>
        </div>

        <div className="space-y-4 my-4">
          {/* Supabase Status */}
          <div className="p-3 rounded-xl bg-[#2C2C2E] border border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Database className="w-4 h-4 text-[#30D158]" />
              <div>
                <div className="text-xs font-medium text-white">Supabase Cloud / Local</div>
                <div className="text-[10px] text-[#EBEBF5]/50">Database, Realtime & Edge Functions</div>
              </div>
            </div>
            <span
              className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                isSupabaseConfigured
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : 'bg-[#FF9F0A]/20 text-[#FF9F0A]'
              }`}
            >
              {isSupabaseConfigured ? 'Configured' : 'Offline Fallback'}
            </span>
          </div>

          {/* Mapbox Token Config */}
          <div className="p-3 rounded-xl bg-[#2C2C2E] border border-white/10 space-y-2">
            <div className="flex items-center gap-2">
              <Key className="w-4 h-4 text-[#0A84FF]" />
              <label className="text-xs font-medium text-white">Mapbox GL v3 Token</label>
            </div>
            <input
              type="text"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="pk.eyJ1I..."
              className="w-full px-3 py-2 bg-[#1C1C1E] border border-white/10 rounded-lg text-xs text-white placeholder-[#EBEBF5]/30 focus:outline-none focus:border-[#0A84FF] font-mono"
            />
            <button
              onClick={handleSaveToken}
              className="w-full py-2 rounded-lg bg-[#0A84FF] hover:bg-[#0071E3] text-white text-xs font-semibold transition-colors"
            >
              {savedTokenMsg ? 'Saved! Reloading...' : 'Save & Reload Map'}
            </button>
          </div>

          {/* Layer Visibility Toggles */}
          <div className="p-3 rounded-xl bg-[#2C2C2E] border border-white/10 space-y-2">
            <div className="text-xs font-semibold text-white flex items-center gap-2 mb-1">
              <Layers className="w-4 h-4 text-[#64D2FF]" />
              <span>3D Map Display Layers</span>
            </div>

            {[
              { id: 'buildings3D', label: '3D Building Extrusions' },
              { id: 'waterloggingHeatmap', label: 'Inundation Water Polygons' },
              { id: 'stormwaterDrains', label: 'Stormwater Drains (Rajakaluves)' },
              { id: 'sensors', label: 'Automated Gauge Telemetry' }
            ].map((layer) => (
              <div key={layer.id} className="flex items-center justify-between text-xs py-1">
                <span className="text-[#EBEBF5]/80">{layer.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(activeLayers[layer.id])}
                  onChange={() => onToggleLayer(layer.id)}
                  className="accent-[#0A84FF] w-4 h-4 rounded"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="text-[10px] text-[#EBEBF5]/40 text-center">
          AquaTwin Bengaluru • ISRO Bhuvan CartoDEM & BBMP Stormwater Calibrations
        </div>
      </div>
    </div>
  );
}
