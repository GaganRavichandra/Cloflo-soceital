import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  createRedMapPinElement,
  placeSearchMarkerOnMap,
  clearSearchMarker,
  resolveDirectionsEndpoints,
  isWithinBengaluruBounds,
  formatLocateAccuracyText,
  buildLocateNoticeMessage,
  stopLocateMeWatch,
  startLocateMeSession,
} from '../components/Map3D';
import {
  LOCATE_TIMEOUT_MS,
  LOCATE_REFINE_WINDOW_MS,
  LOCATE_TARGET_ACCURACY_M,
  LOCATE_APPROXIMATE_THRESHOLD_M,
} from '../config/apis';

function createMockDoc() {
  const makeNode = (tag) => ({
    tagName: tag,
    className: '',
    textContent: '',
    attrs: {},
    children: [],
    setAttribute(k, v) {
      this.attrs[k] = String(v);
    },
    getAttribute(k) {
      return this.attrs[k];
    },
    appendChild(child) {
      this.children.push(child);
      return child;
    },
  });

  return {
    createElement: (tag) => makeNode(tag),
    createElementNS: (_ns, tag) => makeNode(tag),
  };
}

function createPopupTextBuilder(doc) {
  return (addressText, lng, lat, accuracyM = null) => {
    const wrap = doc.createElement('div');
    wrap.className = 'locate-popup-body';
    const title = doc.createElement('div');
    title.className = 'locate-popup-title';
    title.textContent = addressText || 'Your Current Location';
    const coords = doc.createElement('div');
    coords.className = 'locate-popup-coords';
    coords.textContent = `${lat.toFixed(5)}°N, ${lng.toFixed(5)}°E`;
    wrap.appendChild(title);
    wrap.appendChild(coords);
    const accText = formatLocateAccuracyText(accuracyM);
    if (accText) {
      const acc = doc.createElement('div');
      acc.className = 'locate-popup-accuracy';
      acc.textContent = accText;
      wrap.appendChild(acc);
    }
    return wrap;
  };
}

function createMockMapboxHarness({ inBoundsCheck = () => true } = {}) {
  const markerInstances = [];
  const flyToCalls = [];

  class MockMarker {
    constructor(opts = {}) {
      this.opts = opts;
      this.lngLat = null;
      this.popup = null;
      this.removed = false;
      markerInstances.push(this);
    }
    setLngLat(coords) {
      this.lngLat = { lng: coords[0], lat: coords[1] };
      return this;
    }
    getLngLat() {
      return this.lngLat;
    }
    setPopup(popup) {
      this.popup = popup;
      return this;
    }
    getPopup() {
      return this.popup;
    }
    togglePopup() {
      if (this.popup) this.popup._open = !this.popup._open;
      return this;
    }
    addTo() {
      return this;
    }
    remove() {
      this.removed = true;
    }
  }

  class MockPopup {
    constructor(opts = {}) {
      this.opts = opts;
      this.domContent = null;
      this._open = false;
    }
    setDOMContent(node) {
      this.domContent = node;
      return this;
    }
    isOpen() {
      return this._open;
    }
  }

  const mockMap = {
    getZoom: () => 14,
    getBounds: () => ({
      contains: ([lng, lat]) => inBoundsCheck(lng, lat),
    }),
    flyTo: (opts) => {
      flyToCalls.push(opts);
    },
  };

  return { markerInstances, flyToCalls, MockMarker, MockPopup, mockMap };
}

function flushMicrotasks() {
  return Promise.resolve().then(() => Promise.resolve());
}

describe('Locate Me Exact Position, Marker Alignment & Refinement', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('places a single geo-anchored bottom marker at exact [lng, lat] using asymmetric coords and clean SVG root', () => {
    const doc = createMockDoc();
    const { markerInstances, flyToCalls, MockMarker, MockPopup, mockMap } = createMockMapboxHarness();
    const markerRef = { current: null };
    const popupRef = { current: null };
    const coordsRef = { current: null };
    const activeWatchRef = { current: { watchId: null, timerId: null, sessionId: 0 } };
    let locating = false;
    let notice = null;

    const getCurrentPosition = vi.fn((success, _err, opts) => {
      expect(opts).toEqual({
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: LOCATE_TIMEOUT_MS,
      });
      // Asymmetric pair: lat ~12.97, lng ~77.59
      success({
        coords: {
          latitude: 12.97183,
          longitude: 77.59412,
          accuracy: 18,
        },
      });
    });

    startLocateMeSession({
      geolocation: { getCurrentPosition, watchPosition: vi.fn(), clearWatch: vi.fn() },
      isSecureContext: true,
      map: mockMap,
      markerRef,
      popupRef,
      coordsRef,
      activeWatchRef,
      MarkerClass: MockMarker,
      PopupClass: MockPopup,
      reverseGeocodeFn: vi.fn().mockResolvedValue({ display_name: 'Cubbon Park, Bengaluru' }),
      buildPopupNode: createPopupTextBuilder(doc),
      setIsLocating: (v) => {
        locating = v;
      },
      setLocateNotice: (n) => {
        notice = n;
      },
      doc,
    });

    expect(markerInstances).toHaveLength(1);
    const marker = markerInstances[0];
    expect(marker.opts.anchor).toBe('bottom');
    expect(marker.opts.pitchAlignment).toBe('viewport');
    expect(marker.opts.rotationAlignment).toBe('viewport');
    expect(marker.getLngLat()).toEqual({ lng: 77.59412, lat: 12.97183 });
    expect(coordsRef.current.coordinates).toEqual([77.59412, 12.97183]);
    expect(flyToCalls).toHaveLength(1);
    expect(flyToCalls[0].center).toEqual([77.59412, 12.97183]);
    expect(locating).toBe(false);
    expect(notice).toBeNull();

    // Verify clean root element & flush SVG tip geometry
    const pinEl = createRedMapPinElement('Your location', doc);
    expect(pinEl.className).toBe('user-location-pin-root');
    expect(pinEl.children[0].getAttribute('class')).toBe('user-location-pin-svg');
    expect(pinEl.children[0].getAttribute('viewBox')).toBe('0 0 30 40');
    expect(pinEl.children[0].children[0].getAttribute('d')).toContain('15 39.3');

    // Verify CSS does not set position: relative on pin root or SVG
    const cssSrc = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8');
    const pinCssBlock = cssSrc.slice(
      cssSrc.indexOf('.user-location-pin-root'),
      cssSrc.indexOf('.mapboxgl-popup-content')
    );
    expect(pinCssBlock).not.toContain('position: relative');
    expect(pinCssBlock).toContain('margin: 0;');
    expect(pinCssBlock).toContain('padding: 0;');
  });

  it('never moves pin when LocationIQ returns different coordinates or fails', async () => {
    const doc = createMockDoc();
    const { markerInstances, MockMarker, MockPopup, mockMap } = createMockMapboxHarness();
    const markerRef = { current: null };
    const popupRef = { current: null };
    const coordsRef = { current: null };
    const activeWatchRef = { current: { watchId: null, timerId: null, sessionId: 0 } };
    let notice = null;

    // 1. LocationIQ responds with a street centroid far from raw GPS
    startLocateMeSession({
      geolocation: {
        getCurrentPosition: (ok) =>
          ok({ coords: { latitude: 12.93451, longitude: 77.62652, accuracy: 20 } }),
        clearWatch: vi.fn(),
      },
      isSecureContext: true,
      map: mockMap,
      markerRef,
      popupRef,
      coordsRef,
      activeWatchRef,
      MarkerClass: MockMarker,
      PopupClass: MockPopup,
      reverseGeocodeFn: vi.fn().mockResolvedValue({
        display_name: 'Koramangala 4th Block, Bengaluru',
        lat: '12.99999',
        lon: '77.88888',
      }),
      buildPopupNode: createPopupTextBuilder(doc),
      setIsLocating: vi.fn(),
      setLocateNotice: (n) => {
        notice = n;
      },
      doc,
    });

    await flushMicrotasks();
    expect(markerInstances).toHaveLength(1);
    expect(markerInstances[0].getLngLat()).toEqual({ lng: 77.62652, lat: 12.93451 });
    expect(coordsRef.current.coordinates).toEqual([77.62652, 12.93451]);
    expect(coordsRef.current.name).toBe('Koramangala 4th Block');
    expect(notice).toBeNull();

    // 2. LocationIQ failure leaves pin at exact raw coordinates with fallback label & notice
    startLocateMeSession({
      geolocation: {
        getCurrentPosition: (ok) =>
          ok({ coords: { latitude: 12.93452, longitude: 77.62653, accuracy: 25 } }),
        clearWatch: vi.fn(),
      },
      isSecureContext: true,
      map: mockMap,
      markerRef,
      popupRef,
      coordsRef,
      activeWatchRef,
      MarkerClass: MockMarker,
      PopupClass: MockPopup,
      reverseGeocodeFn: vi.fn().mockRejectedValue(new Error('LocationIQ down')),
      buildPopupNode: createPopupTextBuilder(doc),
      setIsLocating: vi.fn(),
      setLocateNotice: (n) => {
        notice = n;
      },
      doc,
    });

    await flushMicrotasks();
    expect(markerInstances).toHaveLength(1);
    expect(markerInstances[0].getLngLat()).toEqual({ lng: 77.62653, lat: 12.93452 });
    expect(popupRef.current.domContent.children[0].textContent).toBe(
      'Pinned Location (Address lookup unavailable)'
    );
    expect(notice).toContain('LocationIQ address lookup failed');
  });

  it('creates no fallback pin on denied/unavailable/timeout/insecure context and preserves any existing marker', () => {
    const doc = createMockDoc();
    const { markerInstances, MockMarker, MockPopup, mockMap } = createMockMapboxHarness();
    const existingMarker = new MockMarker({ anchor: 'bottom' }).setLngLat([77.6, 12.95]);
    const markerRef = { current: existingMarker };
    const popupRef = { current: null };
    const coordsRef = { current: { name: 'Earlier Pin', coordinates: [77.6, 12.95] } };
    const activeWatchRef = { current: { watchId: null, timerId: null, sessionId: 0 } };
    let notice = null;
    let locating = true;

    const runErrorCase = ({ code, isSecureContext = true, geolocation = null }) => {
      startLocateMeSession({
        geolocation:
          geolocation ?? {
            getCurrentPosition: (_ok, err) => err({ code }),
            clearWatch: vi.fn(),
          },
        isSecureContext,
        map: mockMap,
        markerRef,
        popupRef,
        coordsRef,
        activeWatchRef,
        MarkerClass: MockMarker,
        PopupClass: MockPopup,
        reverseGeocodeFn: vi.fn(),
        buildPopupNode: createPopupTextBuilder(doc),
        setIsLocating: (v) => {
          locating = v;
        },
        setLocateNotice: (n) => {
          notice = n;
        },
        doc,
      });
    };

    // Permission denied
    runErrorCase({ code: 1 });
    expect(notice).toContain('permission denied');
    expect(locating).toBe(false);
    expect(markerInstances).toHaveLength(1);
    expect(existingMarker.getLngLat()).toEqual({ lng: 77.6, lat: 12.95 });

    // Timeout
    runErrorCase({ code: 3 });
    expect(notice).toContain('timed out');
    expect(existingMarker.getLngLat()).toEqual({ lng: 77.6, lat: 12.95 });

    // Position unavailable
    runErrorCase({ code: 2 });
    expect(notice).toContain('unavailable');
    expect(existingMarker.getLngLat()).toEqual({ lng: 77.6, lat: 12.95 });

    // Insecure HTTP context
    runErrorCase({ isSecureContext: false, geolocation: { getCurrentPosition: vi.fn() } });
    expect(notice).toContain('HTTPS or localhost');
    expect(markerInstances).toHaveLength(1);

    // No prior marker + missing navigator.geolocation
    const emptyMarkerRef = { current: null };
    startLocateMeSession({
      geolocation: null,
      isSecureContext: true,
      map: mockMap,
      markerRef: emptyMarkerRef,
      popupRef,
      coordsRef: { current: null },
      activeWatchRef,
      MarkerClass: MockMarker,
      PopupClass: MockPopup,
      reverseGeocodeFn: vi.fn(),
      buildPopupNode: createPopupTextBuilder(doc),
      setIsLocating: (v) => {
        locating = v;
      },
      setLocateNotice: (n) => {
        notice = n;
      },
      doc,
    });
    expect(emptyMarkerRef.current).toBeNull();
    expect(notice).toContain('unavailable');
  });

  it('refines via watchPosition: updates single marker, recentres only if out of viewport, stops on target accuracy, window expiry, second press, or unmount', () => {
    vi.useFakeTimers();
    const doc = createMockDoc();
    let inViewport = true;
    const { markerInstances, flyToCalls, MockMarker, MockPopup, mockMap } = createMockMapboxHarness({
      inBoundsCheck: () => inViewport,
    });
    const markerRef = { current: null };
    const popupRef = { current: null };
    const coordsRef = { current: null };
    const activeWatchRef = { current: { watchId: null, timerId: null, sessionId: 0 } };
    let locating = false;
    let watchCb = null;

    const clearWatch = vi.fn();
    const watchPosition = vi.fn((cb, _err, opts) => {
      expect(opts).toEqual({
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: LOCATE_TIMEOUT_MS,
      });
      watchCb = cb;
      return 42;
    });

    startLocateMeSession({
      geolocation: {
        getCurrentPosition: (ok) =>
          ok({ coords: { latitude: 12.96, longitude: 77.58, accuracy: 240 } }),
        watchPosition,
        clearWatch,
      },
      isSecureContext: true,
      map: mockMap,
      markerRef,
      popupRef,
      coordsRef,
      activeWatchRef,
      MarkerClass: MockMarker,
      PopupClass: MockPopup,
      reverseGeocodeFn: vi.fn().mockResolvedValue({ display_name: 'Sample Road, Bengaluru' }),
      buildPopupNode: createPopupTextBuilder(doc),
      setIsLocating: (v) => {
        locating = v;
      },
      setLocateNotice: vi.fn(),
      doc,
    });

    // First fix places marker & flies camera; stays loading while refining
    expect(markerInstances).toHaveLength(1);
    expect(flyToCalls).toHaveLength(1);
    expect(locating).toBe(true);
    expect(watchPosition).toHaveBeenCalledTimes(1);

    // Worse accuracy reading ignored
    watchCb({ coords: { latitude: 12.99, longitude: 77.7, accuracy: 300 } });
    expect(markerInstances[0].getLngLat()).toEqual({ lng: 77.58, lat: 12.96 });

    // Better fix INSIDE current viewport moves same marker without recentering camera
    inViewport = true;
    watchCb({ coords: { latitude: 12.9605, longitude: 77.5805, accuracy: 120 } });
    expect(markerInstances).toHaveLength(1);
    expect(markerInstances[0].getLngLat()).toEqual({ lng: 77.5805, lat: 12.9605 });
    expect(flyToCalls).toHaveLength(1);

    // Better fix OUTSIDE current viewport moves same marker AND recentres camera
    inViewport = false;
    watchCb({ coords: { latitude: 12.9612, longitude: 77.5812, accuracy: 80 } });
    expect(markerInstances).toHaveLength(1);
    expect(markerInstances[0].getLngLat()).toEqual({ lng: 77.5812, lat: 12.9612 });
    expect(flyToCalls).toHaveLength(2);
    expect(flyToCalls[1].center).toEqual([77.5812, 12.9612]);

    // Target accuracy reached -> clears watch & stops loading
    watchCb({
      coords: { latitude: 12.96125, longitude: 77.58125, accuracy: LOCATE_TARGET_ACCURACY_M },
    });
    expect(clearWatch).toHaveBeenCalledWith(42);
    expect(locating).toBe(false);

    // Second press during active coarse watch clears old watch and reuses same marker
    clearWatch.mockClear();
    const watchPosition2 = vi.fn((_cb) => 99);
    const geo2 = {
      getCurrentPosition: (ok) =>
        ok({ coords: { latitude: 12.962, longitude: 77.582, accuracy: 200 } }),
      watchPosition: watchPosition2,
      clearWatch,
    };

    startLocateMeSession({
      geolocation: geo2,
      isSecureContext: true,
      map: mockMap,
      markerRef,
      popupRef,
      coordsRef,
      activeWatchRef,
      MarkerClass: MockMarker,
      PopupClass: MockPopup,
      reverseGeocodeFn: vi.fn().mockResolvedValue({ display_name: 'MG Road' }),
      buildPopupNode: createPopupTextBuilder(doc),
      setIsLocating: (v) => {
        locating = v;
      },
      setLocateNotice: vi.fn(),
      doc,
    });
    expect(markerInstances).toHaveLength(1);
    expect(activeWatchRef.current.watchId).toBe(99);

    // Re-pressing immediately cancels watchId 99
    startLocateMeSession({
      geolocation: {
        getCurrentPosition: (ok) =>
          ok({ coords: { latitude: 12.963, longitude: 77.583, accuracy: 180 } }),
        watchPosition: () => 105,
        clearWatch,
      },
      isSecureContext: true,
      map: mockMap,
      markerRef,
      popupRef,
      coordsRef,
      activeWatchRef,
      MarkerClass: MockMarker,
      PopupClass: MockPopup,
      reverseGeocodeFn: vi.fn().mockResolvedValue({ display_name: 'Brigade Road' }),
      buildPopupNode: createPopupTextBuilder(doc),
      setIsLocating: (v) => {
        locating = v;
      },
      setLocateNotice: vi.fn(),
      doc,
    });
    expect(clearWatch).toHaveBeenCalledWith(99);
    expect(markerInstances).toHaveLength(1);

    // Window expiry stops watch 105 cleanly
    vi.advanceTimersByTime(LOCATE_REFINE_WINDOW_MS);
    expect(clearWatch).toHaveBeenCalledWith(105);
    expect(locating).toBe(false);

    // Unmount cleanup stops any active watcher
    activeWatchRef.current.watchId = 202;
    stopLocateMeWatch(activeWatchRef, geo2);
    expect(clearWatch).toHaveBeenCalledWith(202);
    expect(activeWatchRef.current.watchId).toBeNull();
  });

  it('places outside-Bengaluru coordinates verbatim without clamping and shows bounds notice + accuracy note only above threshold', () => {
    const doc = createMockDoc();
    const { markerInstances, MockMarker, MockPopup, mockMap } = createMockMapboxHarness();
    const markerRef = { current: null };
    const popupRef = { current: null };
    const coordsRef = { current: null };
    const activeWatchRef = { current: { watchId: null, timerId: null, sessionId: 0 } };
    let notice = null;

    // Outside Bengaluru bounds (e.g., 78.10 E, 13.50 N) + fine accuracy <= 500 m
    startLocateMeSession({
      geolocation: {
        getCurrentPosition: (ok) =>
          ok({ coords: { latitude: 13.5, longitude: 78.1, accuracy: 45 } }),
        clearWatch: vi.fn(),
      },
      isSecureContext: true,
      map: mockMap,
      markerRef,
      popupRef,
      coordsRef,
      activeWatchRef,
      MarkerClass: MockMarker,
      PopupClass: MockPopup,
      reverseGeocodeFn: vi.fn().mockResolvedValue({ display_name: 'Kolar Highway' }),
      buildPopupNode: createPopupTextBuilder(doc),
      setIsLocating: vi.fn(),
      setLocateNotice: (n) => {
        notice = n;
      },
      doc,
    });

    expect(isWithinBengaluruBounds(78.1, 13.5)).toBe(false);
    expect(markerInstances[0].getLngLat()).toEqual({ lng: 78.1, lat: 13.5 });
    expect(coordsRef.current.coordinates).toEqual([78.1, 13.5]);
    expect(notice).toContain('outside the Bengaluru supported area');
    expect(notice).not.toContain('Location is approximate');

    // Popup shows accuracy text
    expect(popupRef.current.domContent.children[2].textContent).toBe('Accuracy about 45 m');

    // Threshold check: <= 500 m vs > 500 m
    expect(
      buildLocateNoticeMessage({
        isOutsideBengaluru: false,
        accuracyM: LOCATE_APPROXIMATE_THRESHOLD_M,
      })
    ).toBeNull();

    const coarseNotice = buildLocateNoticeMessage({
      isOutsideBengaluru: false,
      accuracyM: LOCATE_APPROXIMATE_THRESHOLD_M + 150,
    });
    expect(coarseNotice).toContain('Location is approximate');
    expect(coarseNotice).toContain('Wi-Fi or IP');
  });

  it('keeps Search pin and Locate Me pin independent and feeds raw Locate Me coords to REROUTE origin', () => {
    const doc = createMockDoc();
    const { markerInstances, MockMarker, MockPopup, mockMap } = createMockMapboxHarness();
    const locateMarkerRef = { current: null };
    const searchMarkerRef = { current: null };
    const popupRef = { current: null };
    const coordsRef = { current: null };
    const activeWatchRef = { current: { watchId: null, timerId: null, sessionId: 0 } };

    startLocateMeSession({
      geolocation: {
        getCurrentPosition: (ok) =>
          ok({ coords: { latitude: 12.97183, longitude: 77.59412, accuracy: 20 } }),
        clearWatch: vi.fn(),
      },
      isSecureContext: true,
      map: mockMap,
      markerRef: locateMarkerRef,
      popupRef,
      coordsRef,
      activeWatchRef,
      MarkerClass: MockMarker,
      PopupClass: MockPopup,
      reverseGeocodeFn: vi.fn().mockResolvedValue({ display_name: 'Vidhana Soudha' }),
      buildPopupNode: createPopupTextBuilder(doc),
      setIsLocating: vi.fn(),
      setLocateNotice: vi.fn(),
      doc,
    });

    placeSearchMarkerOnMap({
      map: mockMap,
      markerRef: searchMarkerRef,
      place: { name: 'Indiranagar', coordinates: [77.6408, 12.9784] },
      MarkerClass: MockMarker,
      doc,
    });

    expect(markerInstances).toHaveLength(2);
    expect(locateMarkerRef.current).not.toBe(searchMarkerRef.current);
    expect(locateMarkerRef.current.getLngLat()).toEqual({ lng: 77.59412, lat: 12.97183 });
    expect(searchMarkerRef.current.getLngLat()).toEqual({ lng: 77.6408, lat: 12.9784 });

    // Clearing Search marker leaves Locate Me marker intact
    clearSearchMarker(searchMarkerRef);
    expect(locateMarkerRef.current.removed).toBe(false);
    expect(locateMarkerRef.current.getLngLat()).toEqual({ lng: 77.59412, lat: 12.97183 });

    // REROUTE Directions uses exact raw Locate Me coordinates
    const endpoints = resolveDirectionsEndpoints({
      place: { name: 'Whitefield', coordinates: [77.731, 12.985] },
      userLocationCoords: coordsRef.current,
      markerLngLat: locateMarkerRef.current.getLngLat(),
    });
    expect(endpoints.origin.coordinates).toEqual([77.59412, 12.97183]);
    expect(endpoints.destination.coordinates).toEqual([77.731, 12.985]);
  });
});
