import React, { useEffect, useMemo, useRef } from 'react';
import { ShieldAlert, Radio, Car, X } from 'lucide-react';
import { getVehicleDisplayMinutes } from '../../utils/vehicleTravelTime';

/**
 * Show the "Send to Billboard" control ONLY when the currently selected route
 * is Affected / inundated (red). Hide it for Recommended / Clear / Caution routes.
 */
export function shouldShowBillboardButton(route) {
  return Boolean(
    route &&
      (route.passability === 'IMPASSABLE' ||
        route.has_confirmed_closure ||
        (route.confirmed_closures_count || 0) > 0)
  );
}

export default function BillboardAlertPanel({
  isOpen,
  onDismiss,
  selectedRoute,
  assessment,
  billboardData,
  vehicleProfile,
  origin,
  destination,
}) {
  const dismissBtnRef = useRef(null);
  const canDisplay = Boolean(isOpen && shouldShowBillboardButton(selectedRoute));

  useEffect(() => {
    if (!canDisplay) return;
    dismissBtnRef.current?.focus();

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onDismiss?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canDisplay, onDismiss]);

  const details = useMemo(() => {
    if (!canDisplay || !selectedRoute) return null;

    const blockedSegs = (selectedRoute.segments || []).filter(
      (s) =>
        s.restriction === 'CONFIRMED_CLOSURE' ||
        s.restriction === 'WATERLOGGED_IMPASSABLE' ||
        s.passability === 'IMPASSABLE'
    );

    // Collect blocked road / location names strictly from existing flood evaluation & alert fields
    const names = [];
    const pushUnique = (val) => {
      if (!val || typeof val !== 'string') return;
      const clean = val.trim();
      if (!clean || clean === 'No affected road detected') return;
      if (!names.includes(clean)) names.push(clean);
    };

    for (const seg of blockedSegs) {
      if (seg.restrictionReason && !seg.restrictionReason.startsWith('Water depth (')) {
        pushUnique(seg.restrictionReason);
      }
    }

    const cautionLimit = vehicleProfile?.cautionThresholdCm ?? 15;
    for (const h of selectedRoute.hazard_points || []) {
      if (
        h.hazard_level === 'CRITICAL' ||
        h.hazard_level === 'SEVERE' ||
        (h.water_depth_cm || 0) >= cautionLimit
      ) {
        pushUnique(h.hotspot?.name);
      }
    }

    if (
      selectedRoute.id === assessment?.primary_route?.id &&
      billboardData?.affectedRoad &&
      billboardData.affectedRoad !== selectedRoute.name
    ) {
      pushUnique(billboardData.affectedRoad);
    }

    const candidateRoutes = assessment?.candidate_routes || [];
    const clearAlternative = candidateRoutes.find(
      (r) =>
        r.id !== selectedRoute.id &&
        r.passability !== 'IMPASSABLE' &&
        !r.has_confirmed_closure
    );

    const isDemo =
      assessment?.simulation_provenance?.rainfall_source === 'DEMO_SIMULATED_STORM';

    return {
      blockedNames: names,
      clearAlternative,
      isDemo,
    };
  }, [canDisplay, selectedRoute, assessment, billboardData, vehicleProfile]);

  if (!canDisplay || !selectedRoute || !details) return null;

  const { blockedNames, clearAlternative, isDemo } = details;

  return (
    <div
      className="sim-vms-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="billboard-modal-title"
    >
      <div className="sim-vms-modal-card is-blocked">
        <div className="sim-vms-modal-header">
          <div className="vms-header-left">
            <ShieldAlert size={16} className="vms-icon-blocked" />
            <span id="billboard-modal-title" className="vms-header-title">
              <Radio size={12} />
              HIGHWAY VMS BILLBOARD &middot; BLOCKED ROAD ALERT
            </span>
            {isDemo && <span className="vms-demo-pill">DEMO / SIMULATED</span>}
          </div>
          <button
            type="button"
            onClick={onDismiss}
            className="vms-icon-close-btn"
            aria-label="Close billboard alert"
          >
            <X size={16} />
          </button>
        </div>

        <div className="sim-vms-matrix-display">
          <div className="sim-vms-matrix-bezel bezel-blocked">
            <div className="sim-vms-matrix-line sim-vms-line-highlight">
              <span>[STATUS]: ROAD BLOCKED / IMPASSABLE</span>
              <span>[{billboardData?.directionOfTravel || 'EN ROUTE'}]</span>
            </div>

            <div className="vms-detail-row">
              <span className="vms-detail-label">SELECTED ROUTE</span>
              <span className="vms-detail-val">
                {selectedRoute.name} ({selectedRoute.distance_km} km &middot;{' '}
                {getVehicleDisplayMinutes(selectedRoute.duration_mins, vehicleProfile?.id)} min)
              </span>
            </div>

            <div className="vms-detail-row">
              <span className="vms-detail-label">CORRIDOR</span>
              <span className="vms-detail-val">
                {origin?.name || 'Origin'} &rarr; {destination?.name || 'Destination'}
              </span>
            </div>

            <div className="vms-detail-row">
              <span className="vms-detail-label">VEHICLE PROFILE</span>
              <span className="vms-detail-val">
                <Car size={12} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 5 }} />
                {vehicleProfile?.label || 'Standard Car'} (Max{' '}
                {vehicleProfile?.advisoryMaxDepthCm ?? 30} cm clearance)
              </span>
            </div>

            <div className="sim-vms-matrix-line sim-vms-line-alert vms-blocked-list-box">
              <div>
                <div style={{ marginBottom: 4 }}>[BLOCKED ROAD(S) / LOCATIONS]:</div>
                {blockedNames.length > 0 ? (
                  <ul className="vms-road-list">
                    {blockedNames.map((name) => (
                      <li key={name}>{name}</li>
                    ))}
                  </ul>
                ) : (
                  <div>
                    Modelled flood inundation along {selectedRoute.name} (Peak{' '}
                    {selectedRoute.max_water_depth_cm} cm — per-street names unavailable from Directions)
                  </div>
                )}
              </div>
            </div>

            {clearAlternative && (
              <div className="sim-vms-matrix-line sim-vms-line-alt">
                [SUGGESTED DIVERSION]: {clearAlternative.name.toUpperCase()} &middot;{' '}
                {clearAlternative.distance_km} KM &middot;{' '}
                {getVehicleDisplayMinutes(clearAlternative.duration_mins, vehicleProfile?.id)} MIN
              </div>
            )}
          </div>
        </div>

        <div className="sim-vms-footer-notice">
          <span className="vms-footnote">
            {isDemo
              ? 'Simulated storm scenario for demonstration. Press Dismiss or Esc to close.'
              : 'Modelled flood signage preview based on live feeds. Press Dismiss or Esc to close.'}
          </span>
          <button
            ref={dismissBtnRef}
            type="button"
            onClick={onDismiss}
            className="sim-vms-close-btn vms-dismiss-primary"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}
