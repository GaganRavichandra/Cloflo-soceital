/**
 * Samples REAL elevation for the whole Bengaluru grid from the map's own Mapbox Terrain-DEM v1
 * source (the same DEM that drives the 3D terrain), using map.queryTerrainElevation.
 *
 * One-time pass: the camera is briefly set to a top-down city overview so DEM tiles for the whole
 * monitored area are loaded, a lattice is sampled, and the previous camera is restored.
 * Returns a bilinear sampler (lng, lat) => meters, or null if the DEM could not be sampled
 * (callers then fall back to the synthetic terrain and say so in the UI).
 */
const BOUNDS = { minLng: 77.46, maxLng: 77.74, minLat: 12.85, maxLat: 13.11 };
const NX = 224;
const NY = 208;

function waitForIdle(map, timeoutMs) {
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      map.off('idle', finish);
      resolve();
    };
    map.once('idle', finish);
    setTimeout(finish, timeoutMs);
  });
}

export async function sampleDemFromMap(map) {
  if (!map || typeof map.queryTerrainElevation !== 'function' || !map.getTerrain?.()) return null;

  const prev = {
    center: map.getCenter(),
    zoom: map.getZoom(),
    pitch: map.getPitch(),
    bearing: map.getBearing(),
  };

  try {
    map.jumpTo({ center: [77.6, 12.98], zoom: 10.6, pitch: 0, bearing: 0 });
    await waitForIdle(map, 9000);

    const grid = new Float32Array(NX * NY);
    let valid = 0;
    let sum = 0;
    for (let j = 0; j < NY; j++) {
      const lat = BOUNDS.minLat + ((BOUNDS.maxLat - BOUNDS.minLat) * j) / (NY - 1);
      for (let i = 0; i < NX; i++) {
        const lng = BOUNDS.minLng + ((BOUNDS.maxLng - BOUNDS.minLng) * i) / (NX - 1);
        const e = map.queryTerrainElevation([lng, lat], { exaggerated: false });
        if (typeof e === 'number' && Number.isFinite(e)) {
          grid[j * NX + i] = e;
          valid++;
          sum += e;
        } else {
          grid[j * NX + i] = NaN;
        }
      }
    }

    // Require near-complete coverage; otherwise do not pretend we have real terrain.
    if (valid < NX * NY * 0.9) return null;
    const mean = sum / valid;
    for (let k = 0; k < grid.length; k++) if (Number.isNaN(grid[k])) grid[k] = mean;

    return (lng, lat) => {
      const fx = ((lng - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng)) * (NX - 1);
      const fy = ((lat - BOUNDS.minLat) / (BOUNDS.maxLat - BOUNDS.minLat)) * (NY - 1);
      if (fx < 0 || fy < 0 || fx > NX - 1 || fy > NY - 1) return null;
      const ix = Math.min(NX - 2, Math.floor(fx));
      const iy = Math.min(NY - 2, Math.floor(fy));
      const ax = fx - ix;
      const ay = fy - iy;
      const e00 = grid[iy * NX + ix];
      const e10 = grid[iy * NX + ix + 1];
      const e01 = grid[(iy + 1) * NX + ix];
      const e11 = grid[(iy + 1) * NX + ix + 1];
      return e00 * (1 - ax) * (1 - ay) + e10 * ax * (1 - ay) + e01 * (1 - ax) * ay + e11 * ax * ay;
    };
  } catch {
    return null;
  } finally {
    map.jumpTo(prev);
  }
}
