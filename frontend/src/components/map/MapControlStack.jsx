import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Layers,
  RotateCw,
  LocateFixed,
  Loader2,
  Plus,
  Minus,
  X,
  SlidersHorizontal,
  Compass,
} from 'lucide-react';
import { CONTROL_STACK_ZOOM_IDLE_MS } from '../../config/apis';

export function shouldShowControlStackActiveIndicator({ isAngled3D, isPan360 }) {
  return Boolean(isAngled3D || isPan360);
}

export function clearZoomAutoCollapse(timerRef) {
  if (timerRef?.current) {
    clearTimeout(timerRef.current);
    timerRef.current = null;
  }
}

export function scheduleZoomAutoCollapse({
  timerRef,
  onCollapse,
  delayMs = CONTROL_STACK_ZOOM_IDLE_MS,
}) {
  clearZoomAutoCollapse(timerRef);
  timerRef.current = setTimeout(() => {
    timerRef.current = null;
    onCollapse?.();
  }, delayMs);
}

export function handleControlStackKeyDown(event, { isExpanded, onCollapse, toggleBtnRef }) {
  if (!isExpanded || event.key !== 'Escape') return false;
  event.preventDefault?.();
  onCollapse?.();
  toggleBtnRef?.current?.focus?.();
  return true;
}

export function handleControlStackOutsideClick(event, containerEl, onCollapse) {
  if (!containerEl || !containerEl.contains(event.target)) {
    onCollapse?.();
    return true;
  }
  return false;
}

export function createCollapsedControlActions({
  isRightPanelOpen,
  onToggleView,
  onTogglePan360,
  onLocateMe,
  onZoomIn,
  onZoomOut,
  onCollapseNow,
  onScheduleZoomCollapse,
}) {
  const wrapAction = (fn) => () => {
    fn?.();
    if (isRightPanelOpen) {
      onCollapseNow?.();
    }
  };
  const wrapZoom = (fn) => () => {
    fn?.();
    if (isRightPanelOpen) {
      onScheduleZoomCollapse?.();
    }
  };

  return {
    handleViewClick: wrapAction(onToggleView),
    handlePan360Click: wrapAction(onTogglePan360),
    handleLocateMeClick: wrapAction(onLocateMe),
    handleZoomInClick: wrapZoom(onZoomIn),
    handleZoomOutClick: wrapZoom(onZoomOut),
  };
}

export function renderControlStackButtons({
  isAngled3D = true,
  isPan360 = false,
  isLocating = false,
  isHorizontal = false,
  onViewClick,
  onPan360Click,
  onLocateMeClick,
  onZoomInClick,
  onZoomOutClick,
}) {
  const viewTooltip = isAngled3D ? 'Switch to 2D Top View' : 'Switch to 3D View';
  const panTooltip = isPan360 ? 'Pan 360 active (click to toggle)' : 'Pan 360 (free pan & rotate)';
  const locateTooltip = isLocating ? 'Locating…' : 'Locate me';

  return (
    <>
      <button
        type="button"
        onClick={onViewClick}
        aria-pressed={isAngled3D}
        aria-label="View"
        title={viewTooltip}
        data-tooltip={viewTooltip}
        className={`map-ctrl-btn map-ctrl-tooltip ${isAngled3D ? 'active' : ''}`}
      >
        <Layers size={17} aria-hidden="true" />
        <span className={`map-ctrl-badge ${isAngled3D ? 'on' : 'off'}`}>
          {isAngled3D ? '3D' : '2D'}
        </span>
      </button>

      <button
        type="button"
        onClick={onPan360Click}
        aria-pressed={isPan360}
        aria-label="Pan 360"
        title={panTooltip}
        data-tooltip={panTooltip}
        className={`map-ctrl-btn map-ctrl-tooltip ${isPan360 ? 'active' : ''}`}
      >
        <RotateCw size={17} aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={onLocateMeClick}
        aria-busy={isLocating}
        aria-label="Locate me"
        title={locateTooltip}
        data-tooltip={locateTooltip}
        className={`map-ctrl-btn map-ctrl-tooltip ${isLocating ? 'is-loading' : ''}`}
      >
        {isLocating ? (
          <Loader2 size={17} className="spin-icon" aria-hidden="true" />
        ) : (
          <LocateFixed size={17} aria-hidden="true" />
        )}
      </button>

      <div
        className={`map-zoom-pair ${isHorizontal ? 'is-horizontal' : ''}`}
        role="group"
        aria-label="Zoom controls"
      >
        <button
          type="button"
          onClick={onZoomInClick}
          aria-label="Zoom in"
          title="Zoom in"
          data-tooltip="Zoom in"
          className="map-ctrl-btn map-zoom-btn map-ctrl-tooltip"
        >
          <Plus size={17} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onZoomOutClick}
          aria-label="Zoom out"
          title="Zoom out"
          data-tooltip="Zoom out"
          className="map-ctrl-btn map-zoom-btn map-ctrl-tooltip"
        >
          <Minus size={17} aria-hidden="true" />
        </button>
      </div>
    </>
  );
}

export default function MapControlStack({
  isAngled3D = true,
  isPan360 = false,
  isLocating = false,
  locateNotice = null,
  isRightPanelOpen = false,
  initialExpanded = false,
  isNavigating = false,
  navFollowUser = true,
  navHeadingUp = true,
  navBearing = 0,
  onRecenterNav,
  onToggleNavHeading,
  onToggleView,
  onTogglePan360,
  onLocateMe,
  onDismissLocateNotice,
  onZoomIn,
  onZoomOut,
}) {
  const [isExpanded, setIsExpanded] = useState(Boolean(initialExpanded));
  const containerRef = useRef(null);
  const toggleBtnRef = useRef(null);
  const zoomCollapseTimerRef = useRef(null);

  const collapseNow = useCallback(() => {
    clearZoomAutoCollapse(zoomCollapseTimerRef);
    setIsExpanded(false);
  }, []);

  const scheduleZoomCollapse = useCallback(() => {
    scheduleZoomAutoCollapse({
      timerRef: zoomCollapseTimerRef,
      onCollapse: () => setIsExpanded(false),
    });
  }, []);

  useEffect(() => {
    if (!isRightPanelOpen) {
      collapseNow();
    }
  }, [isRightPanelOpen, collapseNow]);

  useEffect(() => () => clearZoomAutoCollapse(zoomCollapseTimerRef), []);

  useEffect(() => {
    if (!isRightPanelOpen || !isExpanded) return undefined;

    const onKeyDown = (event) => {
      handleControlStackKeyDown(event, {
        isExpanded,
        onCollapse: collapseNow,
        toggleBtnRef,
      });
    };

    const onPointerDown = (event) => {
      handleControlStackOutsideClick(event, containerRef.current, collapseNow);
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [isRightPanelOpen, isExpanded, collapseNow]);

  const {
    handleViewClick,
    handlePan360Click,
    handleLocateMeClick,
    handleZoomInClick,
    handleZoomOutClick,
  } = createCollapsedControlActions({
    isRightPanelOpen,
    onToggleView,
    onTogglePan360,
    onLocateMe,
    onZoomIn,
    onZoomOut,
    onCollapseNow: collapseNow,
    onScheduleZoomCollapse: scheduleZoomCollapse,
  });

  const showActiveIndicator = shouldShowControlStackActiveIndicator({
    isAngled3D,
    isPan360,
  });

  return (
    <div ref={containerRef} className="bottom-right-controls-anchor">
      {(isPan360 || locateNotice) && (
        <div className="bottom-right-notices">
          {isPan360 && (
            <div className="pan360-hint" role="status">
              <RotateCw size={12} aria-hidden="true" />
              <span>Drag to pan, right-click drag (or Ctrl + drag) to rotate</span>
            </div>
          )}
          {locateNotice && (
            <div className="locate-notice" role="status">
              <span>{locateNotice}</span>
              <button
                type="button"
                onClick={onDismissLocateNotice}
                className="locate-notice-close"
                aria-label="Dismiss location notice"
              >
                <X size={12} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      {isRightPanelOpen ? (
        <div className="bottom-right-collapsed-row" role="group" aria-label="Map controls">
          {isExpanded && (
            <div className="map-ctrl-horizontal-bar">
              {renderControlStackButtons({
                isAngled3D,
                isPan360,
                isLocating,
                isHorizontal: true,
                onViewClick: handleViewClick,
                onPan360Click: handlePan360Click,
                onLocateMeClick: handleLocateMeClick,
                onZoomInClick: handleZoomInClick,
                onZoomOutClick: handleZoomOutClick,
              })}
            </div>
          )}

          {isNavigating && (
            !navFollowUser ? (
              <button
                type="button"
                onClick={onRecenterNav}
                aria-label="Recenter on route"
                title="Recenter on route"
                className="map-ctrl-btn map-ctrl-tooltip active"
                style={{ width: 'auto', padding: '0 12px', borderRadius: '999px', gap: '5px', fontSize: '11px', fontWeight: 600 }}
              >
                <LocateFixed size={15} aria-hidden="true" />
                <span>Recenter</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onToggleNavHeading}
                aria-pressed={navHeadingUp}
                aria-label={navHeadingUp ? 'Switch to north-up map' : 'Turn map with direction of travel'}
                title={navHeadingUp ? 'Heading-up active (tap for north-up)' : 'North-up active (tap to follow direction)'}
                data-tooltip={navHeadingUp ? 'Heading-up (tap for north-up)' : 'North-up (tap to follow)'}
                className={`map-ctrl-btn map-ctrl-tooltip ${navHeadingUp ? 'active' : ''}`}
                style={{ borderRadius: '50%' }}
              >
                <Compass
                  size={17}
                  style={{
                    transform: `rotate(${-((navBearing || 0) % 360)}deg)`,
                    transition: 'transform 0.35s ease',
                  }}
                  aria-hidden="true"
                />
              </button>
            )
          )}

          <button
            ref={toggleBtnRef}
            type="button"
            onClick={() => {
              clearZoomAutoCollapse(zoomCollapseTimerRef);
              setIsExpanded((prev) => !prev);
            }}
            aria-label="Map controls"
            aria-expanded={isExpanded}
            aria-busy={isLocating}
            title={isExpanded ? 'Close map controls' : 'Map controls'}
            data-tooltip={isExpanded ? 'Close map controls' : 'Map controls'}
            className={`map-ctrl-btn map-ctrl-toggle-btn map-ctrl-tooltip ${
              isExpanded ? 'is-expanded' : ''
            } ${isLocating ? 'is-loading' : ''}`}
          >
            {isLocating ? (
              <Loader2 size={17} className="spin-icon" aria-hidden="true" />
            ) : isExpanded ? (
              <X size={17} aria-hidden="true" />
            ) : (
              <SlidersHorizontal size={17} aria-hidden="true" />
            )}
            {!isExpanded && showActiveIndicator && (
              <span className="map-ctrl-active-dot" aria-hidden="true" />
            )}
          </button>
        </div>
      ) : (
        <div className="bottom-right-stack" role="group" aria-label="Map controls">
          {renderControlStackButtons({
            isAngled3D,
            isPan360,
            isLocating,
            isHorizontal: false,
            onViewClick: handleViewClick,
            onPan360Click: handlePan360Click,
            onLocateMeClick: handleLocateMeClick,
            onZoomInClick: handleZoomInClick,
            onZoomOutClick: handleZoomOutClick,
          })}
        </div>
      )}
    </div>
  );
}
