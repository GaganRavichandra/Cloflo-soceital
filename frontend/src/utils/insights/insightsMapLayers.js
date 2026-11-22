export const EMPTY_FC = { type: 'FeatureCollection', features: [] };

export const INTEGRATED_ANALYSIS_SOURCES = [
  'sim-catchment-source',
  'sim-affected-roads-source',
  'sim-hotspot-point-source',
  'harvest-footprints-source',
  'reroute-services-source',
];

/**
 * Registers isolated GeoJSON sources and Mapbox layers embedded directly in
 * SIMULATE and REROUTE workflows (never shown in IDLE mode).
 */
export function registerIntegratedAnalysisLayers(map, labelLayerId) {
  if (!map) return;

  const ensureSource = (id, extra = {}) => {
    if (!map.getSource(id)) {
      map.addSource(id, { type: 'geojson', data: EMPTY_FC, ...extra });
    }
  };

  // Place SIMULATE contributing-area shading underneath block-water-fill if present
  const waterBeforeId = map.getLayer('block-water-fill')
    ? 'block-water-fill'
    : map.getLayer('block-water-layer')
      ? 'block-water-layer'
      : labelLayerId;

  // 1. Block-scale terrain contributing area overlay (SIMULATE -> Catchment toggle)
  ensureSource('sim-catchment-source');
  if (!map.getLayer('sim-catchment-fill')) {
    map.addLayer(
      {
        id: 'sim-catchment-fill',
        type: 'fill',
        source: 'sim-catchment-source',
        paint: {
          'fill-color': ['coalesce', ['get', 'color'], '#34D399'],
          'fill-opacity': ['coalesce', ['get', 'opacity'], 0.34],
        },
      },
      waterBeforeId
    );
  }

  // 2. Flood-affected road segments inside selected block (SIMULATE -> Impact)
  ensureSource('sim-affected-roads-source');
  if (!map.getLayer('sim-affected-roads-line')) {
    map.addLayer(
      {
        id: 'sim-affected-roads-line',
        type: 'line',
        source: 'sim-affected-roads-source',
        layout: {
          'line-cap': 'round',
          'line-join': 'round',
          'line-elevation-reference': 'ground',
          'line-z-offset': 1.2,
        },
        paint: {
          'line-color': ['coalesce', ['get', 'color'], '#F97316'],
          'line-width': 4,
          'line-opacity': 0.95,
          'line-occlusion-opacity': 0.85,
        },
      },
      labelLayerId
    );
  }

  // 3. Selected block hotspot highlight ring (SIMULATE -> Location risk hotspots)
  ensureSource('sim-hotspot-point-source');
  if (!map.getLayer('sim-hotspot-ring')) {
    map.addLayer({
      id: 'sim-hotspot-ring',
      type: 'circle',
      source: 'sim-hotspot-point-source',
      paint: {
        'circle-radius': 13,
        'circle-color': 'rgba(245, 158, 11, 0.24)',
        'circle-stroke-color': '#FBBF24',
        'circle-stroke-width': 2.2,
      },
    });
  }
  if (!map.getLayer('sim-hotspot-core')) {
    map.addLayer({
      id: 'sim-hotspot-core',
      type: 'circle',
      source: 'sim-hotspot-point-source',
      paint: {
        'circle-radius': 4.5,
        'circle-color': '#FFFFFF',
        'circle-stroke-color': '#F59E0B',
        'circle-stroke-width': 2,
      },
    });
  }

  // 3b. Counted rooftop footprints overlay (HARVEST mode only)
  ensureSource('harvest-footprints-source');
  if (!map.getLayer('harvest-footprints-fill')) {
    map.addLayer(
      {
        id: 'harvest-footprints-fill',
        type: 'fill',
        source: 'harvest-footprints-source',
        paint: {
          'fill-color': '#38BDF8',
          'fill-opacity': 0.28,
        },
      },
      labelLayerId
    );
  }
  if (!map.getLayer('harvest-footprints-outline')) {
    map.addLayer(
      {
        id: 'harvest-footprints-outline',
        type: 'line',
        source: 'harvest-footprints-source',
        paint: {
          'line-color': '#7DD3FC',
          'line-width': 1,
          'line-opacity': 0.85,
        },
      },
      labelLayerId
    );
  }

  // 4. Clustered OpenStreetMap essential services (REROUTE -> Essential services chip)
  ensureSource('reroute-services-source', {
    cluster: true,
    clusterMaxZoom: 13,
    clusterRadius: 42,
  });
  if (!map.getLayer('reroute-services-clusters')) {
    map.addLayer({
      id: 'reroute-services-clusters',
      type: 'circle',
      source: 'reroute-services-source',
      filter: ['has', 'point_count'],
      paint: {
        'circle-color': '#0A84FF',
        'circle-radius': ['step', ['get', 'point_count'], 15, 25, 20, 100, 26],
        'circle-stroke-color': '#FFFFFF',
        'circle-stroke-width': 1.5,
        'circle-opacity': 0.9,
      },
    });
  }
  if (!map.getLayer('reroute-services-cluster-count')) {
    map.addLayer({
      id: 'reroute-services-cluster-count',
      type: 'symbol',
      source: 'reroute-services-source',
      filter: ['has', 'point_count'],
      layout: {
        'text-field': ['get', 'point_count_abbreviated'],
        'text-font': ['DIN Offc Pro Medium', 'Arial Unicode MS Bold'],
        'text-size': 11,
      },
      paint: {
        'text-color': '#FFFFFF',
      },
    });
  }
  if (!map.getLayer('reroute-services-points')) {
    map.addLayer({
      id: 'reroute-services-points',
      type: 'circle',
      source: 'reroute-services-source',
      filter: ['!', ['has', 'point_count']],
      paint: {
        'circle-radius': 7,
        'circle-color': ['coalesce', ['get', 'color'], '#38BDF8'],
        'circle-stroke-color': '#0F172A',
        'circle-stroke-width': 2,
      },
    });
  }
}

export function setAnalysisSourceData(map, sourceId, featureCollection) {
  if (!map) return;
  const src = map.getSource(sourceId);
  if (src && typeof src.setData === 'function') {
    src.setData(featureCollection || EMPTY_FC);
  }
}

export function clearIntegratedAnalysisLayers(map) {
  if (!map) return;
  for (const id of INTEGRATED_ANALYSIS_SOURCES) {
    setAnalysisSourceData(map, id, EMPTY_FC);
  }
}
