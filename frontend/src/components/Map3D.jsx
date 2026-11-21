import React, { useEffect, useRef, useState, useCallback } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import {
  MAPBOX_CONFIG,
  CAMERA_VIEWS,
  hasValidMapboxToken,
} from '../config/apis';

// Procedural 3D building footprint data around central Bengaluru [77.5946, 12.9716]
// Used only when VITE_MAPBOX_TOKEN is not yet configured so 3D view & camera transitions work out-of-the-box.
const FALLBACK_BUILDINGS = Array.from({ length: 68 }, (_, idx) => {
  const row = Math.floor(idx / 8) - 4;
  const col = (idx % 8) - 4;
  const jitterX = ((idx * 37) % 19) - 9;
  const jitterY = ((idx * 53) % 19) - 9;
  const width = 26 + ((idx * 17) % 24);
  const depth = 24 + ((idx * 23) % 22);
  const height = 28 + ((idx * 41) % 115);
  const isLandmark = idx === 27 || idx === 36 || idx === 19;
  return {
    id: idx,
    x: col * 72 + jitterX,
    y: row * 72 + jitterY,
    w: width,
    d: depth,
    h: isLandmark ? height + 55 : height,
    isLandmark,
  };
});

export default function Map3D() {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const fallbackCanvasRef = useRef(null);

  // 'angled3D' (pitch: 55, bearing: -15) | 'topDown3D' (pitch: 0, bearing: 0)
  const [viewMode, setViewMode] = useState('angled3D');
  const [useFallback, setUseFallback] = useState(() => !hasValidMapboxToken());

  // Initialize Mapbox GL JS v3 with 3D Terrain DEM & 3D Building Extrusions
  useEffect(() => {
    if (!mapContainerRef.current || !hasValidMapboxToken()) {
      setUseFallback(true);
      return;
    }

    mapboxgl.accessToken = MAPBOX_CONFIG.token;
    let mapInstance = null;

    try {
      const initialView = CAMERA_VIEWS.angled3D;

      mapInstance = new mapboxgl.Map({
        container: mapContainerRef.current,
        style: MAPBOX_CONFIG.style,
        center: initialView.center,
        zoom: initialView.zoom,
        pitch: initialView.pitch,
        bearing: initialView.bearing,
        antialias: true,
        attributionControl: false,
      });

      mapRef.current = mapInstance;

      mapInstance.on('error', (event) => {
        const status = event?.error?.status || event?.status;
        const msg = (event?.error?.message || '').toLowerCase();
        if (status === 401 || msg.includes('access token') || msg.includes('unauthorized')) {
          setUseFallback(true);
        }
      });

      mapInstance.on('style.load', () => {
        // 1. Enable 3D Terrain DEM (mapbox://mapbox.mapbox-terrain-dem-v1 / mapbox://mapbox-terrain-dem-v1)
        if (!mapInstance.getSource('mapbox-dem')) {
          mapInstance.addSource('mapbox-dem', {
            type: 'raster-dem',
            url: MAPBOX_CONFIG.terrainDemUrl,
            tileSize: 512,
            maxzoom: 14,
          });
        }

        mapInstance.setTerrain({
          source: 'mapbox-dem',
          exaggeration: MAPBOX_CONFIG.terrainExaggeration,
        });

        // 2. Add 3D Building Extrusions beneath symbol labels
        const layers = mapInstance.getStyle()?.layers || [];
        const labelLayerId = layers.find(
          (layer) => layer.type === 'symbol' && layer.layout && layer.layout['text-field']
        )?.id;

        if (mapInstance.getSource('composite') && !mapInstance.getLayer('3d-buildings')) {
          mapInstance.addLayer(
            {
              id: '3d-buildings',
              source: 'composite',
              'source-layer': 'building',
              filter: ['==', 'extrude', 'true'],
              type: 'fill-extrusion',
              minzoom: 13,
              paint: {
                'fill-extrusion-color': [
                  'interpolate',
                  ['linear'],
                  ['get', 'height'],
                  0,
                  '#242426',
                  40,
                  '#2C2C2E',
                  120,
                  '#3A3A3C',
                ],
                'fill-extrusion-height': [
                  'interpolate',
                  ['linear'],
                  ['zoom'],
                  13,
                  0,
                  14.2,
                  ['get', 'height'],
                ],
                'fill-extrusion-base': [
                  'interpolate',
                  ['linear'],
                  ['zoom'],
                  13,
                  0,
                  14.2,
                  ['get', 'min_height'],
                ],
                'fill-extrusion-opacity': 0.88,
              },
            },
            labelLayerId
          );
        }
      });
    } catch {
      setUseFallback(true);
    }

    return () => {
      if (mapInstance) {
        mapInstance.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Interactive 3D Dark-Mode Fallback Renderer when VITE_MAPBOX_TOKEN is missing
  useEffect(() => {
    if (!useFallback || !fallbackCanvasRef.current) return;

    const canvas = fallbackCanvasRef.current;
    const ctx = canvas.getContext('2d');
    let animFrameId = null;

    const targetPitch = viewMode === 'angled3D' ? 55 : 0;
    const targetBearing = viewMode === 'angled3D' ? -15 : 0;

    if (typeof canvas._currentPitch !== 'number') {
      canvas._currentPitch = targetPitch;
      canvas._currentBearing = targetBearing;
    }

    const renderScene = () => {
      const width = (canvas.width = window.innerWidth * window.devicePixelRatio);
      const height = (canvas.height = window.innerHeight * window.devicePixelRatio);
      ctx.save();
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

      const vw = window.innerWidth;
      const vh = window.innerHeight;

      // Smooth interpolation for camera pitch & bearing
      canvas._currentPitch += (targetPitch - canvas._currentPitch) * 0.12;
      canvas._currentBearing += (targetBearing - canvas._currentBearing) * 0.12;

      const pitchRad = (canvas._currentPitch * Math.PI) / 180;
      const bearingRad = (canvas._currentBearing * Math.PI) / 180;

      // Dark-mode background
      ctx.fillStyle = '#141416';
      ctx.fillRect(0, 0, vw, vh);

      const cx = vw / 2;
      const cy = vh / 2 + (canvas._currentPitch / 55) * 40;

      const project3D = (x, y, z) => {
        const rx = x * Math.cos(bearingRad) - y * Math.sin(bearingRad);
        const ry = x * Math.sin(bearingRad) + y * Math.cos(bearingRad);
        const screenX = cx + rx;
        const screenY = cy + ry * Math.cos(pitchRad) - z * Math.sin(pitchRad);
        return [screenX, screenY, ry];
      };

      // Draw subtle 3D terrain elevation grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = 1;
      const gridRange = 560;
      const step = 56;

      for (let gx = -gridRange; gx <= gridRange; gx += step) {
        ctx.beginPath();
        for (let gy = -gridRange; gy <= gridRange; gy += step) {
          const terrainZ = Math.sin(gx * 0.008) * Math.cos(gy * 0.008) * 14;
          const [sx, sy] = project3D(gx, gy, terrainZ);
          if (gy === -gridRange) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }

      for (let gy = -gridRange; gy <= gridRange; gy += step) {
        ctx.beginPath();
        for (let gx = -gridRange; gx <= gridRange; gx += step) {
          const terrainZ = Math.sin(gx * 0.008) * Math.cos(gy * 0.008) * 14;
          const [sx, sy] = project3D(gx, gy, terrainZ);
          if (gx === -gridRange) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }

      // Primary arterial corridors (Bengaluru dark vector aesthetic)
      ctx.strokeStyle = 'rgba(10, 132, 255, 0.22)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      const [r1x, r1y] = project3D(-520, -40, 2);
      const [r2x, r2y] = project3D(520, 45, 2);
      ctx.moveTo(r1x, r1y);
      ctx.lineTo(r2x, r2y);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const [r3x, r3y] = project3D(-35, -520, 2);
      const [r4x, r4y] = project3D(35, 520, 2);
      ctx.moveTo(r3x, r3y);
      ctx.lineTo(r4x, r4y);
      ctx.stroke();

      // Sort 3D extruded buildings back-to-front by rotated depth
      const sorted = [...FALLBACK_BUILDINGS]
        .map((b) => {
          const depthKey = b.x * Math.sin(bearingRad) + b.y * Math.cos(bearingRad);
          return { ...b, depthKey };
        })
        .sort((a, b) => a.depthKey - b.depthKey);

      for (const b of sorted) {
        const hw = b.w / 2;
        const hd = b.d / 2;
        const baseZ = Math.sin(b.x * 0.008) * Math.cos(b.y * 0.008) * 14;
        const topZ = baseZ + b.h;

        const baseCorners = [
          project3D(b.x - hw, b.y - hd, baseZ),
          project3D(b.x + hw, b.y - hd, baseZ),
          project3D(b.x + hw, b.y + hd, baseZ),
          project3D(b.x - hw, b.y + hd, baseZ),
        ];

        const topCorners = [
          project3D(b.x - hw, b.y - hd, topZ),
          project3D(b.x + hw, b.y - hd, topZ),
          project3D(b.x + hw, b.y + hd, topZ),
          project3D(b.x - hw, b.y + hd, topZ),
        ];

        // Side faces
        ctx.fillStyle = b.isLandmark ? 'rgba(10, 132, 255, 0.28)' : '#232326';
        ctx.strokeStyle = b.isLandmark
          ? 'rgba(10, 132, 255, 0.55)'
          : 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1;

        for (let i = 0; i < 4; i++) {
          const next = (i + 1) % 4;
          ctx.beginPath();
          ctx.moveTo(baseCorners[i][0], baseCorners[i][1]);
          ctx.lineTo(baseCorners[next][0], baseCorners[next][1]);
          ctx.lineTo(topCorners[next][0], topCorners[next][1]);
          ctx.lineTo(topCorners[i][0], topCorners[i][1]);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Roof polygon
        ctx.fillStyle = b.isLandmark ? '#1B365D' : '#2C2C2E';
        ctx.beginPath();
        ctx.moveTo(topCorners[0][0], topCorners[0][1]);
        for (let i = 1; i < 4; i++) {
          ctx.lineTo(topCorners[i][0], topCorners[i][1]);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();

      if (
        Math.abs(targetPitch - canvas._currentPitch) > 0.15 ||
        Math.abs(targetBearing - canvas._currentBearing) > 0.15
      ) {
        animFrameId = requestAnimationFrame(renderScene);
      }
    };

    animFrameId = requestAnimationFrame(renderScene);
    window.addEventListener('resize', renderScene);

    return () => {
      if (animFrameId) cancelAnimationFrame(animFrameId);
      window.removeEventListener('resize', renderScene);
    };
  }, [useFallback, viewMode]);

  // Toggle between Angled 3D View and Top-Down 3D View
  const handleToggleView = useCallback(() => {
    const nextMode = viewMode === 'angled3D' ? 'topDown3D' : 'angled3D';
    const targetCamera = CAMERA_VIEWS[nextMode];
    setViewMode(nextMode);

    if (mapRef.current && !useFallback) {
      const currentCenter = mapRef.current.getCenter();
      mapRef.current.easeTo({
        center: [currentCenter.lng, currentCenter.lat],
        zoom: targetCamera.zoom,
        pitch: targetCamera.pitch,
        bearing: targetCamera.bearing,
        duration: targetCamera.duration,
        essential: true,
      });
    }
  }, [viewMode, useFallback]);

  const isAngled3D = viewMode === 'angled3D';

  return (
    <div className="map-viewport">
      {/* Mapbox GL JS 3D container */}
      <div
        ref={mapContainerRef}
        className="map-canvas"
        style={{ display: useFallback ? 'none' : 'block' }}
      />

      {/* Interactive 3D fallback canvas if VITE_MAPBOX_TOKEN is not set */}
      {useFallback && (
        <>
          <canvas ref={fallbackCanvasRef} className="map-canvas" />
          <div className="fallback-notice" role="status">
            <span className="fallback-dot" />
            <span>
              3D Preview Mode (Bengaluru <code>77.5946, 12.9716</code>) — Set{' '}
              <code>VITE_MAPBOX_TOKEN</code> in <code>frontend/.env</code> for live Mapbox
              dark-v11 tiles
            </span>
          </div>
        </>
      )}

      {/* Single Top-Left 3D Camera View Toggle Button (top: 16px, left: 16px) */}
      <button
        type="button"
        onClick={handleToggleView}
        className={`view-toggle-btn ${isAngled3D ? 'is-3d' : 'is-top'}`}
        aria-label={
          isAngled3D
            ? 'Current view: Angled 3D View. Click to switch to Top-Down View.'
            : 'Current view: Top-Down View. Click to switch to Angled 3D View.'
        }
        title="Toggle between Angled 3D View (pitch 55°) and Top-Down 3D View (pitch 0°)"
      >
        <span className="view-toggle-badge">{isAngled3D ? '3D' : '2D'}</span>
        <span className="view-toggle-text">
          {isAngled3D ? '3D View · 55°' : 'Top View · 0°'}
        </span>
      </button>
    </div>
  );
}
