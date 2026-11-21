import React, { useState } from 'react';
import {
  AlertTriangle,
  Radio,
  Navigation,
  Compass,
  Clock,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  HelpCircle,
  X,
  ExternalLink,
} from 'lucide-react';

export default function BillboardAlertPanel({
  billboardData,
  currentDestination,
  onApplyReroute,
}) {
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  if (!billboardData) return null;

  const {
    alertState,
    stateColor,
    stateLabel,
    affectedRoad,
    floodCondition,
    severityLabel,
    confirmedClosureStatus,
    hasConfirmedClosure,
    nextJunction,
    divergenceJunction,
    suggestedDiversion,
    directionOfTravel,
    warningMessage,
    timestamp,
    dataFreshness,
    alternativeRouteName,
    alternativeRouteDistanceKm,
    alternativeRouteDurationMins,
    isRerouted,
    activeRouteName,
  } = billboardData;

  const getAlertIcon = () => {
    switch (alertState) {
      case 'RED':
        return <ShieldAlert className="w-3.5 h-3.5 text-red-500 animate-pulse" />;
      case 'ORANGE':
        return <AlertTriangle className="w-3.5 h-3.5 text-amber-500 animate-pulse" />;
      case 'GREEN':
        return <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />;
      default:
        return <HelpCircle className="w-3.5 h-3.5 text-gray-400" />;
    }
  };

  return (
    <div className="sim-billboard-container">
      {/* 1. Dynamic Island Inspired Capsule Header */}
      <div
        className="sim-dynamic-island"
        style={{
          borderColor:
            alertState === 'RED'
              ? 'rgba(239, 68, 68, 0.45)'
              : alertState === 'ORANGE'
              ? 'rgba(245, 158, 11, 0.45)'
              : alertState === 'GREEN'
              ? 'rgba(48, 209, 88, 0.35)'
              : 'rgba(142, 142, 147, 0.35)',
        }}
      >
        <div className="sim-island-left">
          <span
            className="sim-island-dot"
            style={{
              backgroundColor: stateColor,
              boxShadow: `0 0 10px ${stateColor}`,
            }}
          />
          <div className="sim-island-status-group">
            <span className="sim-island-pill" style={{ color: stateColor }}>
              {stateLabel}
            </span>
            <span className="sim-island-route truncate">
              {affectedRoad}
            </span>
          </div>
        </div>

        <div className="sim-island-right">
          {isRerouted ? (
            <span className="sim-island-badge-reroute">
              AUTO-REROUTED
            </span>
          ) : (
            <span className="sim-island-badge-direct">
              OPTIMAL
            </span>
          )}
        </div>
      </div>

      {/* 2. Compact Alert Telemetry Strip */}
      <div className="sim-billboard-body">
        <div className="sim-billboard-row">
          <span className="sim-billboard-label">Condition:</span>
          <span className="sim-billboard-value font-medium" style={{ color: stateColor }}>
            {floodCondition}
          </span>
        </div>

        <div className="sim-billboard-row">
          <span className="sim-billboard-label">Closure Status:</span>
          <span className="sim-billboard-value">
            {confirmedClosureStatus}
          </span>
        </div>

        <div className="sim-billboard-row">
          <span className="sim-billboard-label">Next Junction:</span>
          <span className="sim-billboard-value font-medium text-white">
            {nextJunction}
          </span>
        </div>

        <div className="sim-billboard-row">
          <span className="sim-billboard-label">Suggested Diversion:</span>
          <span className="sim-billboard-value text-emerald-400">
            {suggestedDiversion}
          </span>
        </div>

        <div className="sim-billboard-footer-meta">
          <span className="flex items-center gap-1 text-[9.5px] text-[#8E8E93]">
            <Clock className="w-2.5 h-2.5" /> {timestamp}
          </span>
          <span className="text-[9.5px] text-[#8E8E93] truncate max-w-[160px]">
            {dataFreshness}
          </span>
        </div>

        {/* 3. Send Information to Billboard Button */}
        <button
          type="button"
          onClick={() => setShowPreviewModal(true)}
          className="sim-billboard-send-btn"
        >
          <Radio className="w-3.5 h-3.5 animate-pulse text-[#0A84FF]" />
          <span>Send Information to the Billboard</span>
        </button>
      </div>

      {/* 4. Compact Website Preview Modal (Highway LED Variable Message Sign style) */}
      {showPreviewModal && (
        <div className="sim-vms-modal-backdrop" onClick={() => setShowPreviewModal(false)}>
          <div
            className="sim-vms-modal-card"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Variable Message Sign Billboard Transmission Preview"
          >
            {/* Header */}
            <div className="sim-vms-modal-header">
              <div className="flex items-center gap-2">
                <span className="sim-vms-live-indicator" />
                <span className="text-[11px] font-bold text-amber-400 tracking-wider font-mono">
                  MUNICIPAL SMART VMS BILLBOARD &middot; LIVE TRANSMISSION PREVIEW
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="p-1 rounded-md hover:bg-white/10 text-white/60 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* LED Matrix Screen Representation */}
            <div className="sim-vms-matrix-display">
              <div className="sim-vms-matrix-bezel">
                <div className="sim-vms-matrix-line sim-vms-line-highlight">
                  <span>[STATUS]: {stateLabel}</span>
                  <span>[{directionOfTravel}]</span>
                </div>
                <div className="sim-vms-matrix-line sim-vms-line-alert">
                  [AFFECTED ROAD]: {affectedRoad.toUpperCase()}
                </div>
                <div className="sim-vms-matrix-line">
                  [WARNING]: {warningMessage.toUpperCase()}
                </div>
                <div className="sim-vms-matrix-line">
                  [NEXT JUNCTION]: {nextJunction.toUpperCase()}
                </div>
                <div className="sim-vms-matrix-line sim-vms-line-alt">
                  [ALTERNATIVE ROUTE]: {alternativeRouteName.toUpperCase()} &middot; {alternativeRouteDistanceKm} KM &middot; {alternativeRouteDurationMins} MINS
                </div>
                <div className="sim-vms-matrix-line text-white/50 text-[9px] pt-1">
                  [TIMESTAMP]: {timestamp} IST &middot; [DATA]: {dataFreshness.toUpperCase()}
                </div>
              </div>
            </div>

            {/* Notice Footer */}
            <div className="sim-vms-footer-notice">
              <span className="text-[10px] text-white/50">
                &ast; Physical roadside billboard connectivity is not configured. This preview verifies the formatted municipal digital signage payload.
              </span>
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="sim-vms-close-btn"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
