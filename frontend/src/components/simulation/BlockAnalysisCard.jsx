import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Layers,
  Compass,
  FileSearch,
  AlertTriangle,
  MapPin,
  Clock,
  FastForward,
} from 'lucide-react';
import { BENGALURU_FLOOD_LOCATIONS } from '../../data/bengaluruFloodLocations';
import { BENGALURU_ROAD_EDGES } from '../../data/bengaluruRoadGraph';
import { getStormDrainsByHierarchy } from '../../data/bengaluruStormDrains';
import { isCityDemActive } from '../../utils/cityGridSimulation';
import {
  fetchLiveRainfallSnapshot,
  sampleElevationAtPoint,
} from '../../utils/insights/sharedHelpers';
import { fetchEssentialServices } from '../../utils/insights/essentialServices';
import { computeBlockCatchment } from '../../utils/insights/blockCatchment';
import {
  extractUniqueBlockBuildings,
  computeBlockRunContext,
  computeBlockHourImpact,
  computeBlockEvidence,
} from '../../utils/insights/blockAnalysis';
import {
  formatDepth2,
  classifyDepthTierMeta,
  getEmptyFloodState,
  buildBlockSummarySentence,
  getShortHotspotReason,
} from '../../utils/insights/blockSummary';
import { formatInt, formatDecimal } from '../../utils/formatNumber';

const TRUNK_DRAINS = [
  ...getStormDrainsByHierarchy('PRIMARY'),
  ...getStormDrainsByHierarchy('SECONDARY'),
];

function formatTime(ts) {
  if (!ts) return 'Unavailable';
  try {
    return new Date(ts).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return 'Unavailable';
  }
}

function formatAgeMinutes(ts) {
  if (!ts) return '';
  const mins = Math.max(0, Math.round((Date.now() - ts) / 60000));
  return mins === 0 ? 'just now' : `${mins}m ago`;
}

export default function BlockAnalysisCard({
  activeMode,
  series,
  currentHour = 0,
  liveRainfallMmHr,
  liveCloggingPercent,
  hourlyForecastUsed = false,
  mapRef,
  onAffectedRoadsChange,
  onCatchmentOverlayChange,
  onHotspotSelect,
  onJumpToHour,
  initialShowMore = false,
  initialOpenSection = 'impact',
  initialFacilitiesState = null,
  initialRainfallSnapshot = null,
  initialBuildingFeatures = null,
}) {
  const [isCardCollapsed, setIsCardCollapsed] = useState(false);
  const [showMore, setShowMore] = useState(initialShowMore);
  const [openSection, setOpenSection] = useState(initialOpenSection); // 'impact' | 'catchment' | 'evidence' | null

  const [showContributingArea, setShowContributingArea] = useState(false);
  const [selectedHotspotIdx, setSelectedHotspotIdx] = useState(null);

  const [rainfallSnapshot, setRainfallSnapshot] = useState(initialRainfallSnapshot);
  const [servicesState, setServicesState] = useState(
    initialFacilitiesState || {
      facilities: [],
      error: null,
      cachedAt: null,
      loadedForKey: null,
    }
  );

  const sectionHeaderRefs = useRef({});
  const blockKey = series?.bounds
    ? `${series.bounds.minLng.toFixed(4)},${series.bounds.minLat.toFixed(4)}`
    : null;

  // Lazy load live Open-Meteo lattice + block-scoped Overpass facilities after Run
  useEffect(() => {
    if (activeMode !== 'SIMULATE' || !series?.bounds) return undefined;
    let mounted = true;

    if (!rainfallSnapshot) {
      fetchLiveRainfallSnapshot().then((snap) => {
        if (mounted) setRainfallSnapshot(snap);
      });
    }

    if (servicesState.loadedForKey !== blockKey && !initialFacilitiesState) {
      fetchEssentialServices({ bounds: series.bounds }).then((res) => {
        if (mounted) {
          setServicesState({
            facilities: res.facilities || [],
            error: res.error || null,
            cachedAt: res.cachedAt || null,
            loadedForKey: blockKey,
          });
        }
      });
    }

    return () => {
      mounted = false;
    };
  }, [activeMode, series, blockKey, rainfallSnapshot, servicesState.loadedForKey, initialFacilitiesState]);

  // Reset per-block selection state when simulation series clears or switches blocks
  useEffect(() => {
    setSelectedHotspotIdx(null);
    setShowContributingArea(false);
    onHotspotSelect?.(null);
    onCatchmentOverlayChange?.(null);
  }, [series]);

  const blockBuildings = useMemo(() => {
    if (Array.isArray(initialBuildingFeatures)) return initialBuildingFeatures;
    if (!series?.bounds || !mapRef?.current) return [];
    return extractUniqueBlockBuildings(mapRef.current, series.bounds).features;
  }, [initialBuildingFeatures, series, mapRef]);

  const sampleElevation = useMemo(() => {
    const map = mapRef?.current;
    return (lng, lat) => sampleElevationAtPoint(lng, lat, { map });
  }, [mapRef, series]);

  // Run-level spatial computations execute ONCE per Run (zero re-runs across hour ticks)
  const runContext = useMemo(() => {
    if (!series) return null;
    return computeBlockRunContext({
      series,
      buildingFeatures: blockBuildings,
      roadEdges: BENGALURU_ROAD_EDGES,
      facilities: servicesState.facilities,
      facilitiesError: servicesState.error,
      facilitiesCachedAt: servicesState.cachedAt,
      sampleElevation,
      rainfallSnapshot,
      floodLocations: BENGALURU_FLOOD_LOCATIONS?.features || [],
      stormDrains: TRUNK_DRAINS,
    });
  }, [series, blockBuildings, servicesState, sampleElevation, rainfallSnapshot]);

  // Hour-level impact updates quickly on timeline scrub / playback
  const impact = useMemo(() => {
    if (!runContext) return null;
    return computeBlockHourImpact(runContext, currentHour);
  }, [runContext, currentHour]);

  const catchment = useMemo(() => {
    if (!series?.bounds) return null;
    const baseCells = series.hours?.[0]?.cells || [];
    return computeBlockCatchment({
      cells: baseCells,
      bounds: series.bounds,
      gridSize: series.gridSize || 16,
    });
  }, [series]);

  const evidence = useMemo(() => {
    if (!series) return null;
    return computeBlockEvidence({
      series,
      isRealDem: isCityDemActive(),
      rainfallSnapshot,
      hourlyForecastUsed,
      floodLocations: BENGALURU_FLOOD_LOCATIONS?.features || [],
      stormDrains: TRUNK_DRAINS,
    });
  }, [series, rainfallSnapshot, hourlyForecastUsed]);

  // Sync affected roads highlight onto map whenever hour/series updates
  useEffect(() => {
    if (activeMode === 'SIMULATE' && impact?.roads?.geoJSON) {
      onAffectedRoadsChange?.(impact.roads.geoJSON);
    } else {
      onAffectedRoadsChange?.(null);
    }
  }, [activeMode, impact, onAffectedRoadsChange]);

  // Sync catchment contributing-area overlay only when user checks "Show contributing area"
  useEffect(() => {
    if (activeMode === 'SIMULATE' && showContributingArea && catchment?.overlayGeoJSON) {
      onCatchmentOverlayChange?.(catchment.overlayGeoJSON);
    } else {
      onCatchmentOverlayChange?.(null);
    }
  }, [activeMode, showContributingArea, catchment, onCatchmentOverlayChange]);

  if (activeMode !== 'SIMULATE' || !series) return null;

  const isOutdated =
    Number(liveRainfallMmHr) !== Number(series.peakRainfallMmHr) ||
    Number(liveCloggingPercent) !== Number(series.cloggingPercent);

  const emptyState = getEmptyFloodState(impact);
  const nowTier = classifyDepthTierMeta(impact?.maxDepthHourM ?? 0);
  const summarySentence = buildBlockSummarySentence(impact);
  const canJumpToPeak =
    Boolean(impact) &&
    impact.peakDepth24hM >= 0.30 &&
    impact.peakHour24h !== currentHour;

  const topSink = catchment?.sinks?.[0] || null;
  const maxHaLabel = catchment
    ? `${(catchment.maxContributingAreaSqM / 10000).toFixed(1)} ha`
    : '0.0 ha';

  const handleToggleSection = (key) => {
    const next = openSection === key ? null : key;
    setOpenSection(next);
    if (next) {
      const targetEl = sectionHeaderRefs.current[next];
      if (targetEl && typeof targetEl.scrollIntoView === 'function') {
        requestAnimationFrame(() => {
          targetEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        });
      }
    }
  };

  const stopMapEvent = (e) => {
    e.stopPropagation();
  };

  return (
    <aside
      className={`block-analysis-card ${showMore ? 'is-level2' : 'is-level1'}`}
      aria-label="Block analysis"
      onWheel={stopMapEvent}
      onTouchMove={stopMapEvent}
      onMouseDown={stopMapEvent}
    >
      {/* Top Bar */}
      <div className="block-analysis-header">
        <div className="block-analysis-title-row">
          <Layers size={16} className="block-analysis-icon" aria-hidden="true" />
          <h2 className="block-analysis-title">Block analysis · Hour {currentHour}h</h2>
        </div>
        <button
          type="button"
          onClick={() => setIsCardCollapsed((prev) => !prev)}
          className="block-analysis-collapse-btn"
          aria-expanded={!isCardCollapsed}
          aria-label={isCardCollapsed ? 'Expand Block analysis' : 'Collapse Block analysis'}
        >
          {isCardCollapsed ? <ChevronRight size={16} /> : <ChevronDown size={16} />}
        </button>
      </div>

      {isOutdated && (
        <div className="block-analysis-outdated" role="status">
          <AlertTriangle size={14} aria-hidden="true" />
          <span>Parameters changed — press Run / Update 24h Simulation.</span>
        </div>
      )}

      {/* Single Scroll Area enclosing Level 1 Summary + Level 2 Accordion */}
      {!isCardCollapsed && (
        <div className="block-analysis-body">
          {impact && (
            <div className="ba-summary-header">
              {/* 4 Headline Stats in 2x2 Grid with Full Non-Truncated Labels */}
              <div className="ba-headline-grid">
                <div className="ba-headline-stat">
                  <span className="ba-headline-lbl">Flooded area</span>
                  <strong className="ba-headline-val">
                    {emptyState === 'NONE_24H' ? '0%' : `${formatDecimal(impact.floodedSharePct, 1)}%`}
                  </strong>
                </div>
                <div className="ba-headline-stat">
                  <span className="ba-headline-lbl">Max depth</span>
                  <strong className={`ba-headline-val ${nowTier.toneClass}`}>
                    {emptyState === 'NONE_24H' ? '0.00 m' : formatDepth2(impact.maxDepthHourM)}
                  </strong>
                </div>
                <div
                  className="ba-headline-stat"
                  title="Potentially exposed buildings inside loaded map tiles"
                >
                  <span className="ba-headline-lbl">Buildings exposed</span>
                  <strong className="ba-headline-val">
                    {emptyState === 'NONE_24H'
                      ? impact.buildings.totalInLoadedTiles > 0
                        ? '0'
                        : '—'
                      : impact.buildings.totalInLoadedTiles > 0
                        ? formatInt(impact.buildings.exposedTotal)
                        : '—'}
                  </strong>
                </div>
                <div className="ba-headline-stat">
                  <span className="ba-headline-lbl">Roads affected</span>
                  <strong className="ba-headline-val">
                    {emptyState === 'NONE_24H'
                      ? '0 km'
                      : `${formatDecimal(impact.roads.affectedLengthKm, 2)} km`}
                  </strong>
                </div>
              </div>

              <div className="ba-summary-row">
                <p className="ba-summary-sentence">{summarySentence}</p>
                {canJumpToPeak && (
                  <button
                    type="button"
                    className="ba-jump-peak-btn"
                    onClick={() => onJumpToHour?.(impact.peakHour24h)}
                    title={`Jump timeline to Peak Hour ${impact.peakHour24h}h`}
                  >
                    <FastForward size={12} aria-hidden="true" />
                    <span>Jump to peak · {impact.peakHour24h}h</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Level 2 Accordion (visible only after pressing "More"; full details without nested Details toggles) */}
          {showMore && (
            <div className="block-acc-list">
              {/* 1) IMPACT */}
              <div className="block-acc-item">
                <button
                  ref={(el) => {
                    sectionHeaderRefs.current.impact = el;
                  }}
                  id="ba-trigger-impact"
                  type="button"
                  className="block-acc-trigger"
                  aria-expanded={openSection === 'impact'}
                  aria-controls="ba-panel-impact"
                  onClick={() => handleToggleSection('impact')}
                >
                  <span className="block-acc-label">
                    <Layers size={15} aria-hidden="true" />
                    <span>Impact</span>
                  </span>
                  <span className="block-acc-right">
                    {openSection !== 'impact' && impact && (
                      <span className="block-acc-summary">
                        {impact.floodedSharePct}% flooded · peak {formatDepth2(impact.peakDepth24hM)}
                      </span>
                    )}
                    {openSection === 'impact' ? (
                      <ChevronDown size={16} />
                    ) : (
                      <ChevronRight size={16} />
                    )}
                  </span>
                </button>

                {openSection === 'impact' && impact && (
                  <div
                    id="ba-panel-impact"
                    role="region"
                    aria-labelledby="ba-trigger-impact"
                    className="block-acc-content"
                  >
                    {emptyState === 'NONE_24H' ? (
                      <div className="ba-empty-banner">
                        No flooding modelled in this block for the current inputs (peak{' '}
                        {formatDepth2(impact.peakDepth24hM)}).
                      </div>
                    ) : (
                      <>
                        {emptyState === 'DRY_NOW' ? (
                          <div className="ba-empty-banner ba-empty-dry-hour">
                            <span>
                              No flooding modelled at hour {impact.hourIndex}h. Peak reaches{' '}
                              {formatDepth2(impact.peakDepth24hM)} at {impact.peakHour24h}h.
                            </span>
                            <button
                              type="button"
                              className="ba-jump-peak-btn"
                              onClick={() => onJumpToHour?.(impact.peakHour24h)}
                            >
                              Jump to peak · {impact.peakHour24h}h
                            </button>
                          </div>
                        ) : (
                          /* Horizontal Stacked Severity Bar */
                          <div className="ba-sev-block">
                            <div
                              className="ba-sev-bar"
                              role="img"
                              aria-label="Flooded area share by severity tier"
                            >
                              {impact.tierDistribution.MODERATE.sharePct > 0 && (
                                <span
                                  className="ba-sev-seg is-mod"
                                  style={{
                                    width: `${impact.tierDistribution.MODERATE.sharePct}%`,
                                  }}
                                />
                              )}
                              {impact.tierDistribution.HIGH.sharePct > 0 && (
                                <span
                                  className="ba-sev-seg is-high"
                                  style={{ width: `${impact.tierDistribution.HIGH.sharePct}%` }}
                                />
                              )}
                              {impact.tierDistribution.CRITICAL.sharePct > 0 && (
                                <span
                                  className="ba-sev-seg is-crit"
                                  style={{
                                    width: `${impact.tierDistribution.CRITICAL.sharePct}%`,
                                  }}
                                />
                              )}
                            </div>
                            <div className="ba-sev-legend">
                              <span>
                                <i className="ba-dot is-mod" />
                                Mod {impact.tierDistribution.MODERATE.sharePct}%
                              </span>
                              <span>
                                <i className="ba-dot is-high" />
                                High {impact.tierDistribution.HIGH.sharePct}%
                              </span>
                              <span>
                                <i className="ba-dot is-crit" />
                                Crit {impact.tierDistribution.CRITICAL.sharePct}%
                              </span>
                            </div>
                          </div>
                        )}

                        {/* Top 3 One-Line Hotspots */}
                        {impact.hotspots.length > 0 && (
                          <div className="ba-row-block">
                            <div className="ba-row-title">Top hotspots (24h peak)</div>
                            <div className="ba-hotspot-list">
                              {impact.hotspots.map((hp, idx) => {
                                const isSelected = selectedHotspotIdx === idx;
                                const shortReason = getShortHotspotReason(hp);
                                return (
                                  <button
                                    key={`${hp.row}-${hp.col}`}
                                    type="button"
                                    aria-expanded={isSelected}
                                    onClick={() => {
                                      const nextIdx = isSelected ? null : idx;
                                      setSelectedHotspotIdx(nextIdx);
                                      onHotspotSelect?.(nextIdx === null ? null : hp);
                                    }}
                                    className={`ba-hotspot-btn ${isSelected ? 'selected' : ''}`}
                                  >
                                    <div className="ba-hotspot-line">
                                      <span className="ba-hotspot-lead">
                                        <MapPin size={13} aria-hidden="true" />
                                        <strong>#{idx + 1}</strong> · {formatDepth2(hp.peakDepthM)}{' '}
                                        · <span className="ba-hotspot-reason-pill">{shortReason}</span>
                                      </span>
                                      <span className="ba-hotspot-coords-muted">
                                        {hp.lat.toFixed(3)}°N, {hp.lng.toFixed(3)}°E
                                      </span>
                                    </div>

                                    {isSelected && (
                                      <div className="ba-hotspot-expanded">
                                        <div className="ba-caveat">
                                          Hour {impact.hourIndex}h: {formatDepth2(hp.hourDepthM)} ·
                                          24h peak: {formatDepth2(hp.peakDepthM)}
                                        </div>
                                        <ul className="ba-hotspot-reasons">
                                          {hp.mainFactors.slice(0, 3).map((r, rIdx) => (
                                            <li key={rIdx}>{r}</li>
                                          ))}
                                        </ul>
                                      </div>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Full Impact Breakdown directly inside Level 2 (no nested Details toggle) */}
                        <div className="ba-row-block">
                          <div className="ba-row-title">Buildings &amp; roads breakdown</div>
                          <div className="ba-small-text">
                            <strong>Buildings (loaded tiles):</strong>{' '}
                            {impact.buildings.exposedTotal} potentially exposed of{' '}
                            {impact.buildings.totalInLoadedTiles} (Mod{' '}
                            {impact.buildings.tiers.MODERATE} · High {impact.buildings.tiers.HIGH} ·
                            Crit {impact.buildings.tiers.CRITICAL}). Counts reflect loaded tiles only.
                          </div>
                          <div className="ba-small-text">
                            <strong>Arterial roads (&ge;0.30 m):</strong>{' '}
                            {impact.roads.affectedSegmentsCount} segments · est.{' '}
                            {impact.roads.affectedLengthKm} km (
                            {impact.roads.roadGraphEdgeCountInRepo} repo graph edges evaluated).
                          </div>
                        </div>

                        <div className="ba-row-block">
                          <div className="ba-row-title">Essential services in block</div>
                          <div className="ba-small-text">
                            {!initialFacilitiesState && servicesState.loadedForKey !== blockKey
                              ? 'Loading essential services…'
                              : impact.services.error
                                ? impact.services.error
                                : impact.services.items.length === 0
                                  ? 'None listed in cached OSM data inside block.'
                                  : `${impact.services.items.length} listed inside block.`}
                          </div>
                          {!impact.services.error && impact.services.items.length > 0 && (
                            <ul className="ba-list">
                              {impact.services.items.slice(0, 6).map((svc) => (
                                <li key={svc.id}>
                                  <span>
                                    {svc.name} ({svc.categoryLabel})
                                  </span>
                                  <span className="ba-mono">{formatDepth2(svc.depthM)}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                          <div className="ba-caveat">
                            Terrain &Delta;z ({impact.hotspots[0]?.surroundingRadiusM ?? 250} m ring)
                            is terrain context only, not proof of flooding.{' '}
                            {impact.services.attribution}
                            {impact.services.cachedAt
                              ? ` (cached ${formatTime(impact.services.cachedAt)})`
                              : ''}
                            .
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* 2) CATCHMENT */}
              <div className="block-acc-item">
                <button
                  ref={(el) => {
                    sectionHeaderRefs.current.catchment = el;
                  }}
                  id="ba-trigger-catchment"
                  type="button"
                  className="block-acc-trigger"
                  aria-expanded={openSection === 'catchment'}
                  aria-controls="ba-panel-catchment"
                  onClick={() => handleToggleSection('catchment')}
                >
                  <span className="block-acc-label">
                    <Compass size={15} aria-hidden="true" />
                    <span>Catchment</span>
                  </span>
                  <span className="block-acc-right">
                    {openSection !== 'catchment' && catchment && (
                      <span className="block-acc-summary">Max {maxHaLabel}</span>
                    )}
                    {openSection === 'catchment' ? (
                      <ChevronDown size={16} />
                    ) : (
                      <ChevronRight size={16} />
                    )}
                  </span>
                </button>

                {openSection === 'catchment' && catchment && (
                  <div
                    id="ba-panel-catchment"
                    role="region"
                    aria-labelledby="ba-trigger-catchment"
                    className="block-acc-content"
                  >
                    <div className="ba-grid">
                      <div className="ba-metric">
                        <div className="ba-metric-lbl">Largest contributing area</div>
                        <div className="ba-metric-val">{maxHaLabel}</div>
                      </div>
                      <div className="ba-metric">
                        <div className="ba-metric-lbl">Main low point</div>
                        <div className="ba-metric-val">
                          {topSink
                            ? `Cell (${topSink.row},${topSink.col}) · ${topSink.elevationM} m`
                            : 'No interior sink'}
                        </div>
                      </div>
                    </div>

                    <div className="ba-small-text">
                      Runoff drains down steepest 8-neighbour slopes into these local low points.
                    </div>

                    <label className="ba-checkbox-row">
                      <input
                        type="checkbox"
                        checked={showContributingArea}
                        onChange={(e) => setShowContributingArea(e.target.checked)}
                      />
                      <span>Show contributing area</span>
                    </label>

                    <div className="ba-row-block">
                      <div className="ba-row-title">Grid &amp; terrain sinks</div>
                      <div className="ba-small-text">
                        <strong>Cell resolution:</strong> {catchment.cellWidthM} ×{' '}
                        {catchment.cellHeightM} m ({formatInt(catchment.cellAreaSqM)} m²) · Max
                        accumulation: {formatInt(catchment.maxContributingAreaSqM)} m² (
                        {formatInt(catchment.maxAccumCells)} cells)
                      </div>
                      {catchment.sinks.length > 0 && (
                        <ul className="ba-list">
                          {catchment.sinks.map((s) => (
                            <li key={`${s.row}-${s.col}`}>
                              <span>
                                Cell ({s.row},{s.col}) · {s.elevationM} m
                              </span>
                              <span className="ba-mono">{s.contributingAreaHa} ha</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="ba-caveat">{catchment.caveat}</div>
                  </div>
                )}
              </div>

              {/* 3) EVIDENCE */}
              <div className="block-acc-item">
                <button
                  ref={(el) => {
                    sectionHeaderRefs.current.evidence = el;
                  }}
                  id="ba-trigger-evidence"
                  type="button"
                  className="block-acc-trigger"
                  aria-expanded={openSection === 'evidence'}
                  aria-controls="ba-panel-evidence"
                  onClick={() => handleToggleSection('evidence')}
                >
                  <span className="block-acc-label">
                    <FileSearch size={15} aria-hidden="true" />
                    <span>Evidence · Data used</span>
                  </span>
                  <span className="block-acc-right">
                    {openSection !== 'evidence' && evidence && (
                      <span className="block-acc-summary">
                        {evidence.inputs.rainfallMmHr} mm/hr · {evidence.crossCheck.matchedCount}/
                        {evidence.crossCheck.totalCount} BBMP
                      </span>
                    )}
                    {openSection === 'evidence' ? (
                      <ChevronDown size={16} />
                    ) : (
                      <ChevronRight size={16} />
                    )}
                  </span>
                </button>

                {openSection === 'evidence' && evidence && (
                  <div
                    id="ba-panel-evidence"
                    role="region"
                    aria-labelledby="ba-trigger-evidence"
                    className="block-acc-content"
                  >
                    <div className="ba-row-block">
                      <div className="ba-row-title">Inputs used</div>
                      <div className="ba-small-text">
                        {evidence.inputs.rainfallMmHr} mm/hr rainfall slider ·{' '}
                        {evidence.inputs.cloggingPercent}% clogging
                      </div>
                      <div className="ba-caveat">{evidence.inputs.rainfallSourceDescription}</div>
                      <div className="ba-caveat">{evidence.inputs.liveLatticeNote}</div>
                    </div>

                    <div className="ba-row-block">
                      <div className="ba-row-title">BBMP cross-check</div>
                      <div className="ba-small-text">{evidence.crossCheck.statement}</div>
                      <div className="ba-caveat">{evidence.crossCheck.label}</div>
                    </div>

                    <div className="ba-row-block">
                      <div className="ba-row-title">Sources &amp; recorded data</div>
                      <div className="ba-small-text">
                        {evidence.terrain.source} · {evidence.terrain.gridSize} (
                        {evidence.terrain.cellSizeLabel}) · Elev {evidence.terrain.minElevM}–
                        {evidence.terrain.maxElevM} m
                      </div>
                      <div className="ba-small-text">
                        Open-Meteo
                        {evidence.inputs.liveFetchedAt
                          ? ` (${formatTime(evidence.inputs.liveFetchedAt)}, ${formatAgeMinutes(
                              evidence.inputs.liveFetchedAt
                            )})`
                          : ''}{' '}
                        · Trunk SWD in block: {evidence.recordedData.drainsCount} (
                        {evidence.recordedData.drainsTotalLengthKm} km)
                      </div>
                      {evidence.recordedData.bbmpPreview.length > 0 && (
                        <ul className="ba-list">
                          {evidence.recordedData.bbmpPreview.map((loc, idx) => (
                            <li key={idx}>
                              <span>{loc.name}</span>
                              <span className="ba-mono">{formatDepth2(loc.peakDepthM)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {evidence.recordedData.bbmpExtraCount > 0 && (
                        <div className="ba-caveat">
                          +{evidence.recordedData.bbmpExtraCount} more in block
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* More / Less Level Toggle + Compact Footer */}
      {!isCardCollapsed && (
        <div className="ba-more-bar">
          <button
            type="button"
            onClick={() => setShowMore((prev) => !prev)}
            className="ba-more-btn"
            aria-expanded={showMore}
          >
            <span>{showMore ? 'Less' : 'More'}</span>
            {showMore ? (
              <ChevronUp size={16} aria-hidden="true" />
            ) : (
              <ChevronDown size={16} aria-hidden="true" />
            )}
          </button>
        </div>
      )}

      <div className="block-analysis-footer">
        <Clock size={12} aria-hidden="true" />
        <span>Modelled estimates only · Active hour: {currentHour}h</span>
      </div>
    </aside>
  );
}
