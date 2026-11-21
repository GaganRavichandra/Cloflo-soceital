import React from 'react';
import { X, Sparkles, CloudRain, Sun, Wind, AlertTriangle } from 'lucide-react';

const PRESETS = [
  {
    id: 'bengaluru_2022_deluge',
    title: 'Bengaluru 2022 Historical Deluge',
    subtitle: '115 mm/h torrential cloudburst over Bellandur & ORR',
    rainfallRate: 115,
    hour: 4,
    mitigation: false,
    icon: AlertTriangle,
    accent: 'text-[#FF453A]',
    description: 'Replicates the catastrophic September 2022 storm where EcoSpace, Rainbow Drive, and Outer Ring Road were submerged up to 75cm.'
  },
  {
    id: 'monsoon_evening_squall',
    title: 'Monsoon Convective Squall',
    subtitle: '55 mm/h typical evening thunderstorm',
    rainfallRate: 55,
    hour: 3,
    mitigation: false,
    icon: CloudRain,
    accent: 'text-[#64D2FF]',
    description: 'Standard southwest monsoon convective cell causing water accumulation at Silk Board and Marathahalli flyover.'
  },
  {
    id: 'cyclone_mandous_rainband',
    title: 'Cyclone Outer Rainband Surge',
    subtitle: '80 mm/h sustained rainfall over 12 hours',
    rainfallRate: 80,
    hour: 6,
    mitigation: false,
    icon: Wind,
    accent: 'text-[#FF9F0A]',
    description: 'Prolonged low-intensity storm leading to saturated soil (AMC-III) and lake spillway overflow across Varthur canal.'
  },
  {
    id: 'dry_weather_clear',
    title: 'Dry Weather Normal Transit',
    subtitle: '0 mm/h clear skies baseline',
    rainfallRate: 0,
    hour: 0,
    mitigation: true,
    icon: Sun,
    accent: 'text-[#FFD60A]',
    description: 'Baseline dry weather state with clear drains and zero waterlogging on any corridor.'
  }
];

export default function DemoPresetModal({ isOpen, onClose, onSelectPreset }) {
  if (!isOpen) return null;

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
          <div className="w-10 h-10 rounded-xl bg-[#FFD60A]/20 border border-[#FFD60A]/40 flex items-center justify-center text-[#FFD60A]">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">Hydrologic Storm Presets</h2>
            <p className="text-xs text-[#EBEBF5]/60">Select a pre-calibrated meteorological scenario</p>
          </div>
        </div>

        <div className="space-y-2.5 my-3">
          {PRESETS.map((p) => {
            const IconComponent = p.icon;
            return (
              <div
                key={p.id}
                onClick={() => {
                  onSelectPreset(p);
                  onClose();
                }}
                className="p-3.5 rounded-xl bg-[#2C2C2E] hover:bg-[#3A3A3C] border border-white/10 hover:border-white/25 cursor-pointer transition-all group"
              >
                <div className="flex items-start justify-between gap-3 mb-1">
                  <div className="flex items-center gap-2">
                    <IconComponent className={`w-4 h-4 ${p.accent}`} />
                    <span className="text-xs font-bold text-white group-hover:text-[#0A84FF] transition-colors">
                      {p.title}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-white/5 text-[#EBEBF5]">
                    {p.rainfallRate} mm/h
                  </span>
                </div>

                <div className="text-[11px] text-[#64D2FF] font-medium mb-1">{p.subtitle}</div>
                <div className="text-[10px] text-[#EBEBF5]/60 leading-relaxed">{p.description}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
