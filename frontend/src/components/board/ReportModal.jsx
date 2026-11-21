import React, { useState } from 'react';
import { X, AlertTriangle, MapPin, Droplet, Car, CheckCircle2 } from 'lucide-react';
import { BENGALURU_HOTSPOTS } from '../../config/bengaluruHotspots';

export default function ReportModal({
  isOpen,
  onClose,
  onSubmitReport,
  defaultCoords = [77.6848, 12.9260]
}) {
  if (!isOpen) return null;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [locationName, setLocationName] = useState('EcoSpace ORR, Bellandur');
  const [waterDepthCm, setWaterDepthCm] = useState(35);
  const [severity, setSeverity] = useState('CRITICAL');
  const [isStranded, setIsStranded] = useState(true);
  const [selectedHotspotId, setSelectedHotspotId] = useState('hs_ecospace');
  const [submitting, setSubmitting] = useState(false);

  const handleHotspotChange = (hotspotId) => {
    setSelectedHotspotId(hotspotId);
    const found = BENGALURU_HOTSPOTS.find((h) => h.id === hotspotId);
    if (found) {
      setLocationName(found.name + ', ' + found.locality);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    const found = BENGALURU_HOTSPOTS.find((h) => h.id === selectedHotspotId);
    const coords = found ? found.coordinates : defaultCoords;

    await onSubmitReport({
      title,
      description,
      location_name: locationName,
      coordinates: coords,
      water_depth_cm: Number(waterDepthCm),
      severity,
      is_stranded: isStranded
    });

    setSubmitting(false);
    onClose();
  };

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
          <div className="w-10 h-10 rounded-xl bg-[#FF453A]/20 border border-[#FF453A]/40 flex items-center justify-center text-[#FF453A]">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">Report Waterlogging Incident</h2>
            <p className="text-xs text-[#EBEBF5]/60">Citizen Situational Alert Submission</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-[11px] font-medium text-[#EBEBF5]/70 mb-1">Incident Headline</label>
            <input
              type="text"
              required
              placeholder="e.g. Service road flooded, sedans stalled"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 bg-[#2C2C2E] border border-white/10 rounded-xl text-xs text-white placeholder-[#EBEBF5]/40 focus:outline-none focus:border-[#0A84FF]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#EBEBF5]/70 mb-1">Hotspot Corridor Pre-select</label>
            <select
              value={selectedHotspotId}
              onChange={(e) => handleHotspotChange(e.target.value)}
              className="w-full px-3 py-2 bg-[#2C2C2E] border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-[#0A84FF]"
            >
              {BENGALURU_HOTSPOTS.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name} ({h.locality})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#EBEBF5]/70 mb-1">Exact Location Description</label>
            <input
              type="text"
              required
              value={locationName}
              onChange={(e) => setLocationName(e.target.value)}
              className="w-full px-3 py-2 bg-[#2C2C2E] border border-white/10 rounded-xl text-xs text-white placeholder-[#EBEBF5]/40 focus:outline-none focus:border-[#0A84FF]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-medium text-[#EBEBF5]/70">Water Depth</label>
                <span className="text-xs font-mono font-bold text-[#64D2FF]">{waterDepthCm} cm</span>
              </div>
              <input
                type="range"
                min="5"
                max="120"
                step="5"
                value={waterDepthCm}
                onChange={(e) => setWaterDepthCm(e.target.value)}
                className="w-full accent-[#0A84FF]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#EBEBF5]/70 mb-1">Severity</label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
                className="w-full px-3 py-1.5 bg-[#2C2C2E] border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-[#0A84FF]"
              >
                <option value="CRITICAL">CRITICAL (&gt;35cm)</option>
                <option value="SEVERE">SEVERE (20-35cm)</option>
                <option value="MODERATE">MODERATE (10-20cm)</option>
                <option value="INFO">INFO (&lt;10cm)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#EBEBF5]/70 mb-1">Situation Details</label>
            <textarea
              rows={2}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Drain overflow description, pump deployment status, or safe passage tips..."
              className="w-full px-3 py-2 bg-[#2C2C2E] border border-white/10 rounded-xl text-xs text-white placeholder-[#EBEBF5]/40 focus:outline-none focus:border-[#0A84FF] resize-none"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="isStrandedCheck"
              checked={isStranded}
              onChange={(e) => setIsStranded(e.target.checked)}
              className="accent-[#FF453A] w-4 h-4 rounded"
            />
            <label htmlFor="isStrandedCheck" className="text-xs text-[#EBEBF5]/90 flex items-center gap-1.5 cursor-pointer">
              <Car className="w-3.5 h-3.5 text-[#FF453A]" />
              <span>Vehicles stranded or impassable for low-chassis cars</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full mt-3 py-2.5 rounded-xl bg-[#0A84FF] hover:bg-[#0071E3] text-white text-xs font-semibold transition-colors disabled:opacity-50"
          >
            {submitting ? 'Submitting to Network...' : 'Publish Situational Alert'}
          </button>
        </form>
      </div>
    </div>
  );
}
