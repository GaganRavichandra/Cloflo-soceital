import React, { useEffect } from 'react';
import { X, Droplets, RotateCcw, Info, Loader2 } from 'lucide-react';
import {
  RWH_PRECIP_MAX_MM,
  RWH_PRECIP_TICKS,
  RWH_COVERAGE_PRESETS,
  RWH_MATERIALS,
  RWH_DEFAULT_PRECIP_MM,
} from '../../config/rwhEngineConfig';
import { computeBlockAreaMetrics } from '../../utils/insights/geometry';
import { computeRwhEngineResult } from '../../utils/insights/rwhEngine';
import { formatInt, formatDecimal } from '../../utils/formatNumber';

function formatFetchedTime(ts) {
  if (!ts) return '';
  try {
    return new Date(ts).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return '';
  }
}

export default function HarvestPanel({
  activeMode,
  bounds,
  areaName = 'Selected block',
  isLoadingFootprints = false,
  footprintInfo = { buildingCount: 0, totalRoofAreaSqM: 0 },
  roofAreaSqM = 0,
  isManualOverride = false,
  precipMm = RWH_DEFAULT_PRECIP_MM,
  isPrecipLoading = false,
  livePrecipInfo = null,
  isPrecipUnavailable = false,
  isPrecipManual = false,
  materialId = 'rcc',
  onRoofAreaChange,
  onResetToBlockValues,
  onPrecipChange,
  onResetToLivePrecip,
  onMaterialChange,
  onExit,
}) {
  useEffect(() => {
    if (activeMode !== 'HARVEST' || !bounds) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onExit?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeMode, bounds, onExit]);

  if (activeMode !== 'HARVEST' || !bounds) return null;

  const blockMetrics = computeBlockAreaMetrics(bounds, 16);
  const blockAreaSqM = blockMetrics.areaSqM || 1000000;
  const hasMeasuredFootprints = (footprintInfo?.buildingCount || 0) > 0;
  const maxRoofSlider = Math.max(
    blockAreaSqM,
    footprintInfo?.totalRoofAreaSqM || 0,
    Math.round(roofAreaSqM || 0)
  );

  const result = computeRwhEngineResult({
    blockAreaSqM,
    roofAreaSqM,
    precipMm: isPrecipLoading ? 0 : precipMm,
    materialId,
  });

  const roofModeLabel = hasMeasuredFootprints && !isManualOverride ? 'Auto' : 'Manual';
  const hasLivePrecip =
    livePrecipInfo &&
    typeof livePrecipInfo.valueMm === 'number' &&
    Number.isFinite(livePrecipInfo.valueMm);
  const precipBadgeLabel = hasLivePrecip && !isPrecipManual ? 'Live' : 'Manual';

  const stopMapEvent = (e) => e.stopPropagation();

  return (
    <aside
      className="harvest-panel"
      aria-label="Rainwater Harvesting"
      onWheel={stopMapEvent}
      onTouchMove={stopMapEvent}
      onMouseDown={stopMapEvent}
    >
      {/* Sticky Header */}
      <div className="harvest-header">
        <div className="harvest-header-left">
          <div className="harvest-icon-tile" aria-hidden="true">
            <Droplets size={17} />
          </div>
          <div>
            <h2 className="harvest-title">Rainwater Harvesting</h2>
            <p className="harvest-subtitle">{areaName}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onExit}
          className="harvest-close-btn"
          aria-label="Close Rainwater Harvesting"
          title="Exit harvest"
        >
          <X size={16} />
        </button>
      </div>

      {/* Single Scrollable Body */}
      <div className="harvest-body">
        {/* Compact Block & Building Line */}
        <div className="harvest-info-bar">
          <span>
            {formatDecimal(blockMetrics.areaSqKm, 2)} km² · <strong>{result.zoningLabel}</strong>
            {hasMeasuredFootprints
              ? ` · ${formatInt(footprintInfo.buildingCount)} buildings`
              : ''}
          </span>
          <span
            className={`harvest-param-badge ${
              roofModeLabel === 'Auto' ? 'is-dynamic' : 'is-override'
            }`}
          >
            {roofModeLabel}
          </span>
        </div>

        {isLoadingFootprints && (
          <div className="harvest-notice-box" role="status">
            Loading map tiles for rooftop footprints…
          </div>
        )}

        {!isLoadingFootprints && !hasMeasuredFootprints && (
          <div className="harvest-notice-box is-warn" role="status">
            <Info size={14} aria-hidden="true" />
            <span>No building footprints in loaded tiles — using assumed coverage.</span>
          </div>
        )}

        {/* Three Divided Result Rows (REROUTE route-list visual pattern) */}
        <div
          className="harvest-results-list"
          role="region"
          aria-label="Rainwater harvesting estimates"
        >
          <div className="harvest-result-row">
            <div className="harvest-result-name">Total collectable rainwater</div>
            <div className="harvest-result-val is-blue">
              {isPrecipLoading ? '—' : formatDecimal(result.volumeKL, 2)}{' '}
              <span className="harvest-res-unit">kL</span>
            </div>
            <div className="harvest-result-sub">
              {isPrecipLoading
                ? 'Fetching live rainfall…'
                : `${formatInt(result.volumeLiters)} L modelled runoff`}
            </div>
          </div>

          <div className="harvest-result-row">
            <div className="harvest-result-name">Non-potable supply</div>
            <div className="harvest-result-val is-green">
              {isPrecipLoading ? '—' : `~${formatInt(result.nonPotableSupplyDays)} Days`}
            </div>
            <div className="harvest-result-sub">
              {formatInt(result.estimatedOccupants)} estimated occupants
            </div>
          </div>

          <div className="harvest-result-row">
            <div className="harvest-result-name">Recommended sump size</div>
            <div className="harvest-result-val is-amber">
              {isPrecipLoading ? '—' : `${formatInt(result.recommendedSumpLiters)} L buffer`}
            </div>
            <div className="harvest-result-sub">Single-event storage capacity</div>
          </div>
        </div>

        {/* Auto / Manual Reset Row for Rooftop Coverage */}
        {hasMeasuredFootprints && isManualOverride && (
          <div className="harvest-reset-row">
            <button
              type="button"
              onClick={onResetToBlockValues}
              className="harvest-reset-btn"
              title="Restore measured footprint total"
            >
              <RotateCcw size={12} aria-hidden="true" />
              <span>Reset to block values</span>
            </button>
          </div>
        )}

        {/* Rooftop Coverage Slider */}
        <div className="harvest-slider-card">
          <div className="harvest-slider-top">
            <span>Rooftop coverage</span>
            <span className="harvest-slider-val">
              {formatInt(result.roofAreaSqM)} m² ({formatDecimal(result.coveragePct, 1)}%)
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={maxRoofSlider}
            step={100}
            value={Math.min(maxRoofSlider, Math.round(roofAreaSqM))}
            onChange={(e) => onRoofAreaChange?.(Number(e.target.value))}
            aria-label="Rooftop Coverage in square meters"
            className="harvest-range"
          />
          {hasMeasuredFootprints && (
            <div className="harvest-measured-line">
              {formatInt(footprintInfo.buildingCount)} buildings ·{' '}
              {formatInt(footprintInfo.totalRoofAreaSqM)} m² footprint
            </div>
          )}
          <div className="harvest-ticks-row">
            {RWH_COVERAGE_PRESETS.map((p) => (
              <button
                key={p.pct}
                type="button"
                onClick={() => onRoofAreaChange?.(Math.round((blockAreaSqM * p.pct) / 100))}
                className="harvest-tick-btn"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Precipitation Event Slider (Live Open-Meteo Default + Reset to Live) */}
        <div className="harvest-slider-card">
          <div className="harvest-slider-top">
            <span className="harvest-precip-label-group">
              <span>Precipitation event</span>
              {!isPrecipLoading && (
                <span
                  className={`harvest-param-badge ${
                    precipBadgeLabel === 'Live' ? 'is-dynamic' : 'is-override'
                  }`}
                >
                  {precipBadgeLabel}
                </span>
              )}
              {!isPrecipLoading && hasLivePrecip && isPrecipManual && (
                <button
                  type="button"
                  onClick={onResetToLivePrecip}
                  className="harvest-reset-btn"
                  title="Restore live Open-Meteo rainfall"
                >
                  <RotateCcw size={12} aria-hidden="true" />
                  <span>Reset to live</span>
                </button>
              )}
            </span>
            <span className="harvest-slider-val">
              {isPrecipLoading ? 'Loading…' : `${formatDecimal(result.precipMm, 1)} mm`}
            </span>
          </div>

          {isPrecipLoading ? (
            <div className="harvest-precip-loading" role="status">
              <Loader2 size={14} className="spin-icon" aria-hidden="true" />
              <span>Fetching live rainfall…</span>
            </div>
          ) : (
            <>
              <input
                type="range"
                min={0}
                max={RWH_PRECIP_MAX_MM}
                step={1}
                value={Math.min(RWH_PRECIP_MAX_MM, Number(precipMm) || 0)}
                onChange={(e) => onPrecipChange?.(Number(e.target.value))}
                aria-label="Precipitation Event in millimeters"
                className="harvest-range"
              />
              {isPrecipUnavailable && (
                <div className="harvest-measured-line is-warn-text" role="status">
                  Live data unavailable (using {RWH_DEFAULT_PRECIP_MM} mm fallback)
                </div>
              )}
            </>
          )}

          <div className="harvest-ticks-row">
            {RWH_PRECIP_TICKS.map((t) => {
              const isSelected = !isPrecipLoading && Number(result.precipMm) === Number(t.mm);
              return (
                <button
                  key={t.mm}
                  type="button"
                  disabled={isPrecipLoading}
                  onClick={() => onPrecipChange?.(t.mm)}
                  className={`harvest-tick-btn ${isSelected ? 'active' : ''}`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Three Roof Material Radios (names only) */}
        <div className="harvest-mat-section">
          <div className="harvest-mat-heading">Roof material</div>
          <div className="harvest-mat-grid" role="radiogroup" aria-label="Roof surface material">
            {RWH_MATERIALS.map((m) => {
              const selected = result.material.id === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onMaterialChange?.(m.id)}
                  className={`harvest-mat-card ${selected ? 'selected' : ''}`}
                >
                  <div className="harvest-mat-name">{m.label}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Essential Footnote with Exact Live Rainfall Attribution */}
      <div className="harvest-footer">
        <span>
          Modelled estimates · Counts cover buildings in the loaded map tiles
          {hasLivePrecip
            ? ` · Live P: ${formatDecimal(livePrecipInfo.valueMm, 1)} mm (1h Open-Meteo${
                livePrecipInfo.fetchedAt ? `, ${formatFetchedTime(livePrecipInfo.fetchedAt)}` : ''
              })`
            : isPrecipUnavailable
              ? ` · Live rainfall unavailable (default ${RWH_DEFAULT_PRECIP_MM} mm)`
              : ''}
          .
        </span>
      </div>
    </aside>
  );
}
